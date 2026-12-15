import io

from PIL import Image

THUMBNAIL_MAX_SIZE = (400, 400)

ALLOWED_FORMATS = {
    "JPEG": "jpg",
    "PNG": "png",
    "WEBP": "webp",
    "GIF": "gif",
}


def detect_image_format(data: bytes) -> str:
    """Возвращает расширение ('jpg', 'png', ...) или бросает ValueError."""
    try:
        with Image.open(io.BytesIO(data)) as img:
            fmt = img.format
            img.verify()
    except Exception as exc:
        raise ValueError("Файл не является корректным изображением") from exc

    if fmt not in ALLOWED_FORMATS:
        raise ValueError(f"Неподдерживаемый формат: {fmt}")

    return ALLOWED_FORMATS[fmt]


def make_thumbnail(
    data: bytes, max_size: tuple[int, int] = THUMBNAIL_MAX_SIZE
) -> bytes:
    """Создаёт JPEG-превью с сохранением пропорций."""
    with Image.open(io.BytesIO(data)) as img:
        if img.mode in ("RGBA", "LA", "P"):
            background = Image.new("RGB", img.size, (255, 255, 255))
            img_rgba = img.convert("RGBA")
            background.paste(img_rgba, mask=img_rgba.split()[-1])
            img = background
        else:
            img = img.convert("RGB")

        img.thumbnail(max_size, Image.Resampling.LANCZOS)

        buffer = io.BytesIO()
        img.save(buffer, format="JPEG", quality=85, optimize=True)
        return buffer.getvalue()
