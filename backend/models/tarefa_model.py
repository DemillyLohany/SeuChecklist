from datetime import date, datetime, timezone
from enum import Enum
from typing import TYPE_CHECKING, Optional

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from .usuario_model import Usuarios  # Isso só roda para o editor de código.


class StatusTarefa(str, Enum):
    # Para definir uma validação rigorosa para os valores do status.
    pendente = "Pendente"
    em_andamento = "Em Andamento"
    concluida = "Concluída"


class PrioridadeTarefa(str, Enum):
    baixa = "Baixa"
    media = "Média"
    alta = "Alta"


class Tarefas(SQLModel, table=True):
    __tablename__: str = "tarefas"

    id: Optional[int] = Field(default=None, primary_key=True)
    usuario_id: int = Field(foreign_key="usuarios.id")

    titulo: str
    descricao: Optional[str] = None

    # A prioridade é armazenada como texto para manter os valores
    # usados pelo frontend: Baixa, Média e Alta.
    prioridade: str = Field(default=PrioridadeTarefa.media.value)

    status: StatusTarefa = Field(default=StatusTarefa.pendente)
    criado_em: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    data_entrega: Optional[date] = None
    data_entrega_real: Optional[datetime] = None

    usuario: Optional["Usuarios"] = Relationship(
        back_populates="tarefas"
    )