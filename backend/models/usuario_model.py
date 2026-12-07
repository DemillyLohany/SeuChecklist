from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import Column, Text
from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from .tarefa_model import Tarefas


class Usuarios(SQLModel, table=True):
    __tablename__: str = "usuarios"

    id: Optional[int] = Field(default=None, primary_key=True)
    nome: str
    email: str = Field(sa_column_kwargs={"unique": True})
    senha_hash: str = Field(max_length=72)

    # Imagem em formato data URL. Não armazena caminhos de arquivos locais.
    foto: Optional[str] = Field(
        default=None,
        sa_column=Column(Text, nullable=True),
    )

    tarefas: List["Tarefas"] = Relationship(
        back_populates="usuario"
    )