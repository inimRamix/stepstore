"""update_order_status_enum

Revision ID: 8be6bac4c47f
Revises: 17a83345fdea
Create Date: 2026-12-15 15:06:44.438740

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '8be6bac4c47f'
down_revision: Union[str, Sequence[str], None] = '17a83345fdea'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE order_status RENAME VALUE 'paid' TO 'assembling'")
    op.execute("ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'delivered'")


def downgrade() -> None:
    op.execute("ALTER TYPE order_status RENAME VALUE 'assembling' TO 'paid'")
