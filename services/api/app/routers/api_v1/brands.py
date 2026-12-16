import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.database import get_session
from app.dependencies import require_admin
from app.models.brand import Brand
from app.models.user import User
from app.schemas.brand import BrandCreate, BrandRead
from app.utils.slugify import slugify

router = APIRouter(prefix=settings.api.v1.brands, tags=["Brands"])


@router.get("", response_model=list[BrandRead])
async def list_brands(
    session: Annotated[AsyncSession, Depends(get_session)],
):
    result = await session.execute(select(Brand).order_by(Brand.name))
    return list(result.scalars().all())


@router.post("", response_model=BrandRead, status_code=status.HTTP_201_CREATED)
async def create_brand(
    data: BrandCreate,
    admin: Annotated[User, Depends(require_admin)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    slug = slugify(data.name)
    if not slug:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Некорректное название бренда",
        )

    existing = await session.execute(
        select(Brand).where(Brand.slug == slug).limit(1)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Бренд с таким названием уже существует",
        )

    brand = Brand(name=data.name, slug=slug)
    session.add(brand)
    await session.commit()
    await session.refresh(brand)
    return brand


@router.delete("/{brand_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_brand(
    brand_id: uuid.UUID,
    admin: Annotated[User, Depends(require_admin)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    brand = await session.get(Brand, brand_id)
    if brand is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Бренд не найден"
        )
    try:
        await session.delete(brand)
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Бренд используется в товарах и не может быть удалён.",
        )
