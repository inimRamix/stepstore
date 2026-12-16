from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.models.order import OrderStatus


class OrderItemInput(BaseModel):
    cart_item_id: UUID
    quantity: int = Field(..., ge=1, le=100)


class OrderCreate(BaseModel):
    items: list[OrderItemInput] = Field(..., min_length=1)
    contact_name: str = Field(..., min_length=1, max_length=255)
    contact_phone: str = Field(..., min_length=1, max_length=50)


class OrderItemRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    product_id: UUID | None
    product_name: str
    size: str
    quantity: int
    price_at_order: Decimal


class OrderRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    status: OrderStatus
    total: Decimal
    contact_name: str
    contact_phone: str
    comment: str | None
    created_at: datetime
    items: list[OrderItemRead] = Field(default_factory=list)


class OrderListResponse(BaseModel):
    items: list[OrderRead]
    total: int
    page: int
    page_size: int


class OrderStatusUpdate(BaseModel):
    status: OrderStatus
