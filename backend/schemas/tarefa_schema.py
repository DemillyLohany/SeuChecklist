from datetime import date
from typing import Optional

from sqlmodel import SQLModel

from models.tarefa_model import PrioridadeTarefa, StatusTarefa


class TarefasCria(SQLModel):
    titulo: str
    descricao: Optional[str] = None
    prioridade: PrioridadeTarefa = PrioridadeTarefa.media
    data_entrega: Optional[date] = None


class TarefasUpdate(SQLModel):
    titulo: Optional[str] = None
    descricao: Optional[str] = None
    prioridade: Optional[PrioridadeTarefa] = None
    status: Optional[StatusTarefa] = None
    data_entrega: Optional[date] = None


class ConcluidasPorDia(SQLModel):
    dia: date
    total_concluidas: int