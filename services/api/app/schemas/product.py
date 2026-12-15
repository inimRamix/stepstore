from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ProductSizeIn(BaseModel):
    size: str = Field(..., min_length=1, max_length=10)
    stock: int = Field(..., ge=0)


class ProductSizeRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    size: str
    stock: int


class ProductCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: str | None = None
    brand_id: UUID
    category_id: UUID
    price: Decimal = Field(..., gt=0)
    sizes: list[ProductSizeIn] = Field(default_factory=list)


class ProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    brand_id: UUID | None = None
    category_id: UUID | None = None
    price: Decimal | None = Field(default=None, gt=0)
    sizes: list[ProductSizeIn] | None = None
    is_active: bool | None = None


class ProductRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    description: str | None
    brand_id: UUID
    category_id: UUID
    price: Decimal
    image_key: str | None
    thumbnail_key: str | None
    is_active: bool
    sizes: list[ProductSizeRead] = Field(default_factory=list)


class ProductListResponse(BaseModel):
    items: list[ProductRead]
    total: int
    page: int
    page_size: int


class ProductImageRead(BaseModel):
    image_key: str
    thumbnail_key: str
