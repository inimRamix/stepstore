from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class CartItemAdd(BaseModel):
    product_id: UUID
    size: str = Field(..., min_length=1, max_length=10)
    quantity: int = Field(..., ge=1, le=100)


class CartItemUpdate(BaseModel):
    quantity: int = Field(..., ge=1, le=100)


class CartItemRead(BaseModel):
    id: UUID
    product_id: UUID
    product_name: str
    size: str
    quantity: int
    price: Decimal
    subtotal: Decimal


class CartRead(BaseModel):
    items: list[CartItemRead]
    total: Decimal
