import logging
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from app.core.config import settings
from app.db.database import get_session
from app.models.user import AdminActivationToken, User, UserRole

logger = logging.getLogger(__name__)


def _build_activation_url(token: str) -> str:
    return f"{settings.app_base_url}/admin/activate?token={token}"


async def run_seed():
    async for session in get_session():
        result = await session.execute(
            select(User).where(User.role == UserRole.ADMIN).limit(1)
        )
        if result.scalar_one_or_none():
            logger.info("Администратор уже существует.")
            return

        now = datetime.now(timezone.utc)

        existing = await session.execute(
            select(AdminActivationToken)
            .where(
                AdminActivationToken.used.is_(False),
                AdminActivationToken.expires_at > now,
            )
            .order_by(AdminActivationToken.created_at.desc())
            .limit(1)
        )
        token_entry = existing.scalar_one_or_none()

        if token_entry:
            logger.info(
                "Используем существующий токен активации: %s",
                _build_activation_url(token_entry.token),
            )
            return

        token = secrets.token_urlsafe(32)
        expires_at = now + timedelta(
            minutes=settings.admin_token_expire_minutes
        )
        session.add(AdminActivationToken(token=token, expires_at=expires_at))
        await session.commit()

        logger.info(
            "Создан токен активации администратора: %s",
            _build_activation_url(token),
        )
