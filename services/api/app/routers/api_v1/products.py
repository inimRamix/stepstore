import uuid
from decimal import Decimal
from typing import Annotated

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Query,
    UploadFile,
    status,
)
from fastapi.responses import Response
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.services.image_processing import detect_image_format, make_thumbnail
from app.services.storage import storage
from app.db.database import get_session
from app.dependencies import get_current_user_optional, require_admin
from app.models.brand import Brand
from app.models.category import Category
from app.models.product import Product, ProductSize
from app.models.user import User, UserRole
from app.schemas.product import (
    ProductCreate,
    ProductImageRead,
    ProductListResponse,
    ProductRead,
    ProductUpdate,
)

router = APIRouter(prefix=settings.api.v1.products, tags=["Products"])


@router.get("", response_model=ProductListResponse)
async def list_products(
    session: Annotated[AsyncSession, Depends(get_session)],
    current_user: Annotated[User | None, Depends(get_current_user_optional)],
    q: Annotated[str | None, Query(max_length=255)] = None,
    brand_id: Annotated[uuid.UUID | None, Query()] = None,
    category_id: Annotated[uuid.UUID | None, Query()] = None,
    size: Annotated[str | None, Query(max_length=10)] = None,
    min_price: Annotated[Decimal | None, Query(ge=0)] = None,
    max_price: Annotated[Decimal | None, Query(ge=0)] = None,
    in_stock: Annotated[bool, Query()] = False,
    include_inactive: Annotated[bool, Query()] = False,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
):
    is_admin = current_user is not None and current_user.role == UserRole.ADMIN
    if include_inactive and not is_admin:
        include_inactive = False

    base = select(Product)
    if not include_inactive:
        base = base.where(Product.is_active.is_(True))
    if q:
        base = base.where(Product.name.ilike(f"%{q}%"))
    if brand_id:
        base = base.where(Product.brand_id == brand_id)
    if category_id:
        base = base.where(Product.category_id == category_id)
    if min_price is not None:
        base = base.where(Product.price >= min_price)
    if max_price is not None:
        base = base.where(Product.price <= max_price)
    if size:
        base = base.where(
            Product.sizes.any(ProductSize.size == size)
        )
    if in_stock:
        base = base.where(
            Product.sizes.any(ProductSize.stock > 0)
        )

    total = (
        await session.execute(select(func.count()).select_from(base.subquery()))
    ).scalar_one()

    stmt = (
        base.options(selectinload(Product.sizes))
        .order_by(Product.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = (await session.execute(stmt)).scalars().all()

    return ProductListResponse(
        items=list(items), total=total, page=page, page_size=page_size
    )


@router.get("/{product_id}", response_model=ProductRead)
async def get_product(
    product_id: uuid.UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
):
    stmt = (
        select(Product)
        .where(Product.id == product_id, Product.is_active.is_(True))
        .options(selectinload(Product.sizes))
    )
    product = (await session.execute(stmt)).scalar_one_or_none()
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Товар не найден"
        )
    return product


@router.post("", response_model=ProductRead, status_code=status.HTTP_201_CREATED)
async def create_product(
    data: ProductCreate,
    admin: Annotated[User, Depends(require_admin)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    brand = await session.get(Brand, data.brand_id)
    if brand is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Бренд не найден"
        )
    category = await session.get(Category, data.category_id)
    if category is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Категория не найдена"
        )

    seen_sizes: set[str] = set()
    for s in data.sizes:
        if s.size in seen_sizes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Размер {s.size} указан дважды",
            )
        seen_sizes.add(s.size)

    product = Product(
        name=data.name,
        description=data.description,
        brand_id=data.brand_id,
        category_id=data.category_id,
        price=data.price,
    )
    session.add(product)
    await session.flush()

    for s in data.sizes:
        session.add(
            ProductSize(product_id=product.id, size=s.size, stock=s.stock)
        )
    await session.commit()

    stmt = (
        select(Product)
        .where(Product.id == product.id)
        .options(selectinload(Product.sizes))
    )
    product = (await session.execute(stmt)).scalar_one()
    return product


@router.patch("/{product_id}", response_model=ProductRead)
async def update_product(
    product_id: uuid.UUID,
    data: ProductUpdate,
    admin: Annotated[User, Depends(require_admin)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    stmt = (
        select(Product)
        .where(Product.id == product_id)
        .options(selectinload(Product.sizes))
    )
    product = (await session.execute(stmt)).scalar_one_or_none()
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Товар не найден"
        )

    if data.name is not None:
        product.name = data.name
    if data.description is not None:
        product.description = data.description
    if data.brand_id is not None:
        brand = await session.get(Brand, data.brand_id)
        if brand is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Бренд не найден"
            )
        product.brand_id = data.brand_id
    if data.category_id is not None:
        category = await session.get(Category, data.category_id)
        if category is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Категория не найдена"
            )
        product.category_id = data.category_id
    if data.price is not None:
        product.price = data.price
    if data.is_active is not None:
        product.is_active = data.is_active

    if data.sizes is not None:
        for existing_size in list(product.sizes):
            await session.delete(existing_size)
        await session.flush()

        seen_sizes: set[str] = set()
        for s in data.sizes:
            if s.size in seen_sizes:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Размер {s.size} указан дважды",
                )
            seen_sizes.add(s.size)
            session.add(
                ProductSize(product_id=product.id, size=s.size, stock=s.stock)
            )

    await session.commit()

    stmt = (
        select(Product)
        .where(Product.id == product_id)
        .options(selectinload(Product.sizes))
    )
    product = (await session.execute(stmt)).scalar_one()
    return product


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_product(
    product_id: uuid.UUID,
    admin: Annotated[User, Depends(require_admin)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    product = await session.get(Product, product_id)
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Товар не найден"
        )

    if product.image_key:
        await storage.delete(product.image_key)
    if product.thumbnail_key:
        await storage.delete(product.thumbnail_key)

    try:
        await session.delete(product)
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Товар используется в заказах и не может быть удалён. "
                "Снимите его с продажи через статус."
            ),
        )


def _media_type_from_key(key: str) -> str:
    ext = key.rsplit(".", 1)[-1].lower()
    return {
        "jpg": "image/jpeg",
        "jpeg": "image/jpeg",
        "png": "image/png",
        "webp": "image/webp",
        "gif": "image/gif",
    }.get(ext, "application/octet-stream")


@router.post(
    "/{product_id}/image",
    response_model=ProductImageRead,
    status_code=status.HTTP_201_CREATED,
)
async def upload_product_image(
    product_id: uuid.UUID,
    admin: Annotated[User, Depends(require_admin)],
    session: Annotated[AsyncSession, Depends(get_session)],
    file: UploadFile = File(...),
):
    product = await session.get(Product, product_id)
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Товар не найден",
        )

    data = await file.read()
    if len(data) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Пустой файл",
        )
    if len(data) > settings.max_image_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=(
                f"Файл больше "
                f"{settings.max_image_size_bytes // (1024 * 1024)} МБ"
            ),
        )

    try:
        ext = detect_image_format(data)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=str(exc),
        )

    thumbnail = make_thumbnail(data)

    if product.image_key:
        await storage.delete(product.image_key)
    if product.thumbnail_key:
        await storage.delete(product.thumbnail_key)

    image_key = f"products/{product_id}/original.{ext}"
    thumbnail_key = f"products/{product_id}/thumbnail.jpg"

    await storage.save(image_key, data)
    await storage.save(thumbnail_key, thumbnail)

    product.image_key = image_key
    product.thumbnail_key = thumbnail_key
    await session.commit()

    return ProductImageRead(
        image_key=image_key, thumbnail_key=thumbnail_key
    )


@router.get("/{product_id}/image")
async def get_product_image(
    product_id: uuid.UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
):
    product = await session.get(Product, product_id)
    if product is None or product.image_key is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Изображение не найдено",
        )
    try:
        data = await storage.read(product.image_key)
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Файл не найден",
        )
    return Response(
        content=data,
        media_type=_media_type_from_key(product.image_key),
    )


@router.get("/{product_id}/thumbnail")
async def get_product_thumbnail(
    product_id: uuid.UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
):
    product = await session.get(Product, product_id)
    if product is None or product.thumbnail_key is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Превью не найдено",
        )
    try:
        data = await storage.read(product.thumbnail_key)
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Файл не найден",
        )
    return Response(content=data, media_type="image/jpeg")
