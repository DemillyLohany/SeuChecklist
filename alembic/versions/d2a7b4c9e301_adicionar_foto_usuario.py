"""Adicionar foto ao usuário.

Revision ID: d2a7b4c9e301
Revises: c1f2f008a151
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d2a7b4c9e301"
down_revision: Union[str, None] = "c1f2f008a151"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "usuarios",
        sa.Column("foto", sa.Text(), nullable=True),
    )


def downgrade() -> None:
    with op.batch_alter_table("usuarios") as tabela:
        tabela.drop_column("foto")