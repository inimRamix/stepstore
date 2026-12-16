"""Скрипт заполнения базы тестовыми товарами.

Запуск:
    docker compose exec api python scripts/seed_products.py
"""

import asyncio
import urllib.request

from sqlalchemy import select

from app.db.database import dispose_engine, get_session
from app.models.brand import Brand
from app.models.category import Category
from app.models.product import Product, ProductSize
from app.services.image_processing import make_thumbnail
from app.services.storage import storage
from app.utils.slugify import slugify

CATEGORIES = ["Кроссовки", "Ботинки", "Туфли", "Кеды", "Сандалии"]
BRANDS = ["Nike", "Adidas", "Puma", "Timberland", "Ralf Ringer", "New Balance"]

PRODUCTS = [
    {
        "name": "Nike Air Max 270",
        "description": "Лёгкие кроссовки с амортизацией Air. Идеальны для города.",
        "brand": "Nike",
        "category": "Кроссовки",
        "price": 12990,
        "sizes": [("41", 5), ("42", 3), ("43", 2), ("44", 4)],
        "image": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800",
    },
    {
        "name": "Adidas Ultraboost 22",
        "description": "Беговые кроссовки с возвратом энергии.",
        "brand": "Adidas",
        "category": "Кроссовки",
        "price": 15990,
        "sizes": [("40", 2), ("41", 4), ("42", 6), ("43", 3)],
        "image": "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800",
    },
    {
        "name": "Nike Air Force 1 White",
        "description": "Классика, которая всегда в моде.",
        "brand": "Nike",
        "category": "Кроссовки",
        "price": 9990,
        "sizes": [("39", 2), ("40", 3), ("41", 5), ("42", 4), ("43", 2)],
        "image": "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800",
    },
    {
        "name": "Ralf Ringer Classic",
        "description": "Классические кожаные туфли для деловых встреч.",
        "brand": "Ralf Ringer",
        "category": "Туфли",
        "price": 8990,
        "sizes": [("41", 3), ("42", 4), ("43", 2), ("44", 1)],
        "image": "https://images.unsplash.com/photo-1614252369475-531eba835eb1?w=800",
    },
    {
        "name": "Timberland 6-Inch Premium",
        "description": "Легендарные ботинки из нубука с водонепроницаемой пропиткой.",
        "brand": "Timberland",
        "category": "Ботинки",
        "price": 18990,
        "sizes": [("42", 2), ("43", 3), ("44", 2)],
        "image": "https://images.unsplash.com/photo-1608256246200-53e635b5b65f?w=800",
    },
    {
        "name": "Puma RS-X",
        "description": "Массивные кроссовки в стиле ретро-футуризм.",
        "brand": "Puma",
        "category": "Кроссовки",
        "price": 11990,
        "sizes": [("40", 1), ("41", 2), ("42", 4), ("43", 3)],
        "image": "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=800",
    },
    {
        "name": "New Balance 574",
        "description": "Универсальные кроссовки на каждый день.",
        "brand": "New Balance",
        "category": "Кроссовки",
        "price": 13990,
        "sizes": [("41", 3), ("42", 5), ("43", 4), ("44", 2)],
        "image": "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=800",
    },
    {
        "name": "Converse Chuck Taylor All Star",
        "description": "Кеды с вековой историей. Хлопковый верх, резиновая подошва.",
        "brand": "New Balance",
        "category": "Кеды",
        "price": 5990,
        "sizes": [("36", 2), ("37", 3), ("38", 5), ("39", 4), ("40", 2)],
        "image": "https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=800",
    },
    {
        "name": "Adidas Stan Smith",
        "description": "Минималистичные кеды из гладкой кожи.",
        "brand": "Adidas",
        "category": "Кеды",
        "price": 8490,
        "sizes": [("38", 1), ("39", 2), ("40", 3), ("41", 1), ("42", 0)],
        "image": "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800",
    },
    {
        "name": "Puma Turin",
        "description": "Лёгкие сандалии для активного отдыха.",
        "brand": "Puma",
        "category": "Сандалии",
        "price": 3990,
        "sizes": [("41", 2), ("42", 3), ("43", 1)],
        "image": "https://images.unsplash.com/photo-1603487742131-4160ec999306?w=800",
    },
]


async def seed() -> None:
    async for session in get_session():
        # 1. Категории
        categories: dict[str, Category] = {}
        for name in CATEGORIES:
            slug = slugify(name)
            existing = await session.execute(
                select(Category).where(Category.slug == slug).limit(1)
            )
            cat = existing.scalar_one_or_none()
            if cat is None:
                cat = Category(name=name, slug=slug)
                session.add(cat)
                await session.flush()
            categories[name] = cat

        # 2. Бренды
        brands: dict[str, Brand] = {}
        for name in BRANDS:
            slug = slugify(name)
            existing = await session.execute(
                select(Brand).where(Brand.slug == slug).limit(1)
            )
            brand = existing.scalar_one_or_none()
            if brand is None:
                brand = Brand(name=name, slug=slug)
                session.add(brand)
                await session.flush()
            brands[name] = brand

        # 3. Товары
        created = 0
        for p in PRODUCTS:
            existing = await session.execute(
                select(Product).where(Product.name == p["name"]).limit(1)
            )
            if existing.scalar_one_or_none():
                print(f"  пропуск: {p['name']} уже есть")
                continue

            product = Product(
                name=p["name"],
                description=p["description"],
                brand_id=brands[p["brand"]].id,
                category_id=categories[p["category"]].id,
                price=p["price"],
            )
            session.add(product)
            await session.flush()

            for size, stock in p["sizes"]:
                session.add(
                    ProductSize(
                        product_id=product.id, size=size, stock=stock
                    )
                )

            # Скачиваем изображение
            try:
                req = urllib.request.Request(
                    p["image"],
                    headers={"User-Agent": "Mozilla/5.0"},
                )
                image_data = urllib.request.urlopen(req, timeout=20).read()

                image_key = f"products/{product.id}/original.jpg"
                thumbnail_key = f"products/{product.id}/thumbnail.jpg"

                thumbnail_data = make_thumbnail(image_data)

                await storage.save(image_key, image_data)
                await storage.save(thumbnail_key, thumbnail_data)

                product.image_key = image_key
                product.thumbnail_key = thumbnail_key
                created += 1
                print(f"  создан: {p['name']} (с картинкой)")
            except Exception as exc:
                created += 1
                print(f"  создан: {p['name']} (без картинки: {exc})")

        await session.commit()
        print(f"\nГотово. Создано товаров: {created}")

    await dispose_engine()


if __name__ == "__main__":
    asyncio.run(seed())
