from fastapi import APIRouter

from app.core.config import settings
from .admin import router as admin_router
from .auth import router as auth_router
from .brands import router as brands_router
from .cart import router as cart_router
from .categories import router as categories_router
from .orders import router as orders_router
from .products import router as products_router
from .users import router as users_router

router = APIRouter(prefix=settings.api.v1.prefix)
router.include_router(admin_router)
router.include_router(auth_router)
router.include_router(users_router)
router.include_router(categories_router)
router.include_router(brands_router)
router.include_router(products_router)
router.include_router(cart_router)
router.include_router(orders_router)
