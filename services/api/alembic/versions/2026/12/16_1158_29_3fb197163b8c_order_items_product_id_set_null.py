"""order_items product_id set null

Revision ID: 3fb197163b8c
Revises: 8be6bac4c47f
Create Date: 2026-12-16 11:58:29.502903

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '3fb197163b8c'
down_revision: Union[str, Sequence[str], None] = '8be6bac4c47f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_constraint(
        "fk_order_items_product_id_products",
        "order_items",
        type_="foreignkey",
    )
    op.alter_column("order_items", "product_id", nullable=True)
    op.create_foreign_key(
        "fk_order_items_product_id_products",
        "order_items",
        "products",
        ["product_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint(
        "fk_order_items_product_id_products",
        "order_items",
        type_="foreignkey",
    )
    op.alter_column("order_items", "product_id", nullable=False)
    op.create_foreign_key(
        "fk_order_items_product_id_products",
        "order_items",
        "products",
        ["product_id"],
        ["id"],
        ondelete="RESTRICT",
    )
