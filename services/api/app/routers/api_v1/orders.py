import uuid
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.db.database import get_session
from app.dependencies import get_current_user, require_admin
from app.models.cart import CartItem
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product, ProductSize
from app.models.user import User, UserRole
from app.schemas.order import (
    OrderCreate,
    OrderListResponse,
    OrderRead,
    OrderStatusUpdate,
)

router = APIRouter(prefix=settings.api.v1.orders, tags=["Orders"])


@router.post("", response_model=OrderRead, status_code=status.HTTP_201_CREATED)
async def create_order(
    data: OrderCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    cart_items = (
        await session.execute(
            select(CartItem)
            .where(CartItem.user_id == current_user.id)
            .options(selectinload(CartItem.product))
        )
    ).scalars().all()
    cart_by_id = {item.id: item for item in cart_items}

    requested: list[tuple[CartItem, int]] = []
    for req in data.items:
        cart_item = cart_by_id.get(req.cart_item_id)
        if cart_item is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Позиция корзины {req.cart_item_id} не найдена",
            )
        if req.quantity > cart_item.quantity:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"В корзине только {cart_item.quantity} шт. "
                    f"товара «{cart_item.product.name}»"
                ),
            )
        requested.append((cart_item, req.quantity))

    to_consume: list[tuple[ProductSize, int]] = []
    seen_cart_ids: set[uuid.UUID] = set()
    for cart_item, qty in requested:
        if cart_item.id in seen_cart_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Позиция корзины указана дважды",
            )
        seen_cart_ids.add(cart_item.id)

        if cart_item.product is None or not cart_item.product.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Товар «{cart_item.product.name}» больше не продаётся",
            )

        size_row = await session.execute(
            select(ProductSize)
            .where(
                ProductSize.product_id == cart_item.product_id,
                ProductSize.size == cart_item.size,
            )
            .limit(1)
            .with_for_update()
        )
        size_entry = size_row.scalar_one_or_none()
        if size_entry is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Размер {cart_item.size} для «{cart_item.product.name}» "
                    f"больше недоступен"
                ),
            )
        if size_entry.stock < qty:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Недостаточно «{cart_item.product.name}» размера "
                    f"{cart_item.size}. В наличии: {size_entry.stock}"
                ),
            )
        to_consume.append((size_entry, qty))

    total = Decimal("0")
    for cart_item, qty in requested:
        total += cart_item.product.price * qty

    order = Order(
        user_id=current_user.id,
        status=OrderStatus.NEW,
        total=total,
        contact_name=data.contact_name,
        contact_phone=data.contact_phone,
    )
    session.add(order)
    await session.flush()

    for cart_item, qty in requested:
        session.add(
            OrderItem(
                order_id=order.id,
                product_id=cart_item.product_id,
                product_name=cart_item.product.name,
                size=cart_item.size,
                quantity=qty,
                price_at_order=cart_item.product.price,
            )
        )

    for size_entry, qty in to_consume:
        size_entry.stock -= qty

    for cart_item, qty in requested:
        if qty == cart_item.quantity:
            await session.delete(cart_item)
        else:
            cart_item.quantity -= qty

    await session.commit()

    stmt = (
        select(Order)
        .where(Order.id == order.id)
        .options(selectinload(Order.items))
    )
    order = (await session.execute(stmt)).scalar_one()
    return order


@router.get("", response_model=OrderListResponse)
async def list_orders(
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
):
    base = select(Order)
    if current_user.role != UserRole.ADMIN:
        base = base.where(Order.user_id == current_user.id)

    total = (
        await session.execute(select(func.count()).select_from(base.subquery()))
    ).scalar_one()

    stmt = (
        base.options(selectinload(Order.items))
        .order_by(Order.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    items = (await session.execute(stmt)).scalars().all()

    return OrderListResponse(
        items=list(items), total=total, page=page, page_size=page_size
    )


@router.get("/{order_id}", response_model=OrderRead)
async def get_order(
    order_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    stmt = (
        select(Order)
        .where(Order.id == order_id)
        .options(selectinload(Order.items))
    )
    order = (await session.execute(stmt)).scalar_one_or_none()
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Заказ не найден"
        )
    if (
        current_user.role != UserRole.ADMIN
        and order.user_id != current_user.id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Нет доступа к этому заказу",
        )
    return order


@router.patch("/{order_id}/status", response_model=OrderRead)
async def update_order_status(
    order_id: uuid.UUID,
    data: OrderStatusUpdate,
    admin: Annotated[User, Depends(require_admin)],
    session: Annotated[AsyncSession, Depends(get_session)],
):
    stmt = (
        select(Order)
        .where(Order.id == order_id)
        .options(selectinload(Order.items))
    )
    order = (await session.execute(stmt)).scalar_one_or_none()
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Заказ не найден"
        )
    order.status = data.status
    await session.commit()
    await session.refresh(order)
    return order
