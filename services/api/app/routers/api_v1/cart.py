import uuid
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.db.database import get_session
from app.dependencies import get_current_user
from app.models.cart import CartItem
from app.models.product import Product, ProductSize
from app.models.user import User
from app.schemas.cart import (
    CartItemAdd,
    CartItemRead,
    CartItemUpdate,
    CartRead,
)

router = APIRouter(prefix=settings.api.v1.cart, tags=["Cart"])


async def _load_cart(session: AsyncSession, user_id: uuid.UUID) -> CartRead:
    stmt = (
        select(CartItem)
        .where(CartItem.user_id == user_id)
        .options(selectinload(CartItem.product))
        .order_by(CartItem.id)
    )
    items = (await session.execute(stmt)).scalars().all()

    result_items: list[CartItemRead] = []
    total = Decimal("0")
    for item in items:
        price = item.product.price
        subtotal = price * item.quantity
        total += subtotal
        result_items.append(
            CartItemRead(
                id=item.id,
                product_id=item.product_id,
                product_name=item.product.name,
                size=item.size,
                quantity=item.quantity,
                price=price,
                subtotal=subtotal,
            )
        )
    return CartRead(items=result_items, total=total)


@router.get("", response_model=CartRead)
async def get_cart(
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    return await _load_cart(session, current_user.id)


@router.post(
    "/items",
    response_model=CartRead,
    status_code=status.HTTP_201_CREATED,
)
async def add_cart_item(
    data: CartItemAdd,
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    product = await session.get(Product, data.product_id)
    if product is None or not product.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Товар не найден",
        )

    size_row = await session.execute(
        select(ProductSize)
        .where(
            ProductSize.product_id == data.product_id,
            ProductSize.size == data.size,
        )
        .limit(1)
    )
    size_entry = size_row.scalar_one_or_none()
    if size_entry is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Размер {data.size} недоступен для этого товара",
        )
    if size_entry.stock < data.quantity:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Недостаточно товара размера {data.size}. "
                f"В наличии: {size_entry.stock}"
            ),
        )

    existing_row = await session.execute(
        select(CartItem)
        .where(
            CartItem.user_id == current_user.id,
            CartItem.product_id == data.product_id,
            CartItem.size == data.size,
        )
        .limit(1)
    )
    existing = existing_row.scalar_one_or_none()

    if existing:
        new_quantity = existing.quantity + data.quantity
        if new_quantity > size_entry.stock:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"В корзине уже {existing.quantity} шт. "
                    f"В наличии: {size_entry.stock}"
                ),
            )
        existing.quantity = new_quantity
    else:
        session.add(
            CartItem(
                user_id=current_user.id,
                product_id=data.product_id,
                size=data.size,
                quantity=data.quantity,
            )
        )

    await session.commit()
    return await _load_cart(session, current_user.id)


@router.patch("/items/{item_id}", response_model=CartRead)
async def update_cart_item(
    item_id: uuid.UUID,
    data: CartItemUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    item = await session.get(CartItem, item_id)
    if item is None or item.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Позиция корзины не найдена",
        )

    size_row = await session.execute(
        select(ProductSize)
        .where(
            ProductSize.product_id == item.product_id,
            ProductSize.size == item.size,
        )
        .limit(1)
    )
    size_entry = size_row.scalar_one_or_none()
    if size_entry is None or size_entry.stock < data.quantity:
        available = size_entry.stock if size_entry else 0
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"В наличии только {available} шт.",
        )

    item.quantity = data.quantity
    await session.commit()
    return await _load_cart(session, current_user.id)


@router.delete("/items/{item_id}", response_model=CartRead)
async def delete_cart_item(
    item_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    item = await session.get(CartItem, item_id)
    if item is None or item.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Позиция корзины не найдена",
        )
    await session.delete(item)
    await session.commit()
    return await _load_cart(session, current_user.id)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
async def clear_cart(
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    stmt = select(CartItem).where(CartItem.user_id == current_user.id)
    items = (await session.execute(stmt)).scalars().all()
    for item in items:
        await session.delete(item)
    await session.commit()
