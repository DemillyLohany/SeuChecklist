"""Adicionar descrição e prioridade às tarefas.

Revision ID: e3b8c5d0f412
Revises: d2a7b4c9e301
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e3b8c5d0f412"
down_revision: Union[str, None] = "d2a7b4c9e301"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "tarefas",
        sa.Column("descricao", sa.String(), nullable=True),
    )

    # As tarefas antigas não possuíam prioridade armazenada.
    # Elas recebem Média como valor inicial.
    op.add_column(
        "tarefas",
        sa.Column(
            "prioridade",
            sa.String(),
            nullable=False,
            server_default="Média",
        ),
    )


def downgrade() -> None:
    with op.batch_alter_table("tarefas") as tabela:
        tabela.drop_column("prioridade")
        tabela.drop_column("descricao")