from datetime import date, datetime, timedelta, timezone
from types import SimpleNamespace
from typing import cast

import pytest

from models.tarefa_model import PrioridadeTarefa, StatusTarefa
from repositories.tarefa_repository import TarefaRepository
from services.tarefa_service import (
    PeriodoInvalido,
    TarefaNaoEncontradaError,
    TarefaSemPermissaoError,
    TarefaService,
    UsuarioInvalidoError,
)


class RepositorioEmMemoria:
    """
    Substituto usado nos testes das regras de negócio.

    Implementa os métodos do repositório necessários aos cenários
    abaixo, sem acessar o banco de dados real.
    """

    def __init__(self, tarefas=None, datas=None):
        self.tarefas = list(tarefas or [])
        self.datas = list(datas or [])

    def listar_por_usuario(self, usuario_id):
        return [
            tarefa
            for tarefa in self.tarefas
            if tarefa.usuario_id == usuario_id
        ]

    def listar_datas_conclusao(self, usuario_id, desde, ate):
        return [
            data
            for dono, data in self.datas
            if dono == usuario_id and desde <= data < ate
        ]

    def buscar_por_id(self, tarefa_id):
        return next(
            (
                tarefa
                for tarefa in self.tarefas
                if tarefa.id == tarefa_id
            ),
            None,
        )

    def salvar(self, tarefa):
        return tarefa


def criar_service(
    repositorio: RepositorioEmMemoria,
) -> TarefaService:
    """
    Cria o serviço usando o substituto do repositório.

    O cast informa ao verificador de tipos que o objeto será usado
    como repositório nos cenários cobertos por estes testes.
    """
    repositorio_para_teste = cast(
        TarefaRepository,
        repositorio,
    )

    return TarefaService(repositorio_para_teste)


def tarefa(
    id,
    usuario_id,
    status,
    data_entrega=None,
    prioridade=None,
):
    """Cria uma tarefa simples para os cenários de teste."""
    return SimpleNamespace(
        id=id,
        usuario_id=usuario_id,
        status=status,
        data_entrega=data_entrega,
        prioridade=prioridade or PrioridadeTarefa.media.value,
    )


def test_dashboard_sem_tarefas():
    service = criar_service(RepositorioEmMemoria())

    resultado = service.gerar_dashboard(1)

    assert resultado["total"] == 0
    assert resultado["concluidas"] == 0
    assert resultado["pendentes"] == 0
    assert resultado["em_andamento"] == 0
    assert resultado["taxa_conclusao"] == 0


def test_dashboard_conta_status_e_taxa():
    tarefas = [
        tarefa(1, 1, StatusTarefa.concluida),
        tarefa(2, 1, StatusTarefa.pendente),
        tarefa(3, 1, StatusTarefa.em_andamento),
        tarefa(4, 2, StatusTarefa.concluida),
    ]

    service = criar_service(
        RepositorioEmMemoria(tarefas)
    )

    resultado = service.gerar_dashboard(1)

    assert resultado["total"] == 3
    assert resultado["concluidas"] == 1
    assert resultado["pendentes"] == 1
    assert resultado["em_andamento"] == 1
    assert resultado["taxa_conclusao"] == 33.33


def test_listar_exige_usuario():
    service = criar_service(RepositorioEmMemoria())

    with pytest.raises(UsuarioInvalidoError):
        service.listar(None)


def test_buscar_rejeita_tarefa_de_outro_usuario():
    repositorio = RepositorioEmMemoria([
        tarefa(1, 2, StatusTarefa.pendente),
    ])

    service = criar_service(repositorio)

    with pytest.raises(TarefaSemPermissaoError):
        service.buscar_do_usuario(1, 1)


def test_buscar_inexistente():
    service = criar_service(RepositorioEmMemoria())

    with pytest.raises(TarefaNaoEncontradaError):
        service.buscar_do_usuario(99, 1)


def test_periodo_invertido():
    service = criar_service(RepositorioEmMemoria())

    with pytest.raises(PeriodoInvalido):
        service.concluidas_por_dia(
            1,
            date(2026, 1, 2),
            date(2026, 1, 1),
        )


def test_periodo_acima_de_30_dias():
    service = criar_service(RepositorioEmMemoria())

    with pytest.raises(PeriodoInvalido):
        service.concluidas_por_dia(
            1,
            date(2026, 1, 1),
            date(2026, 1, 31),
        )


def test_contagem_por_dia_filtra_usuario():
    data_utc = datetime(
        2026,
        1,
        2,
        15,
        0,
        tzinfo=timezone.utc,
    )

    repositorio = RepositorioEmMemoria(
        datas=[
            (1, data_utc),
            (1, data_utc),
            (2, data_utc),
        ]
    )

    service = criar_service(repositorio)

    resultado = service.concluidas_por_dia(
        1,
        date(2026, 1, 1),
        date(2026, 1, 3),
    )

    assert [
        item.total_concluidas
        for item in resultado
    ] == [0, 2, 0]


def test_tarefa_atrasada_recebe_prioridade_alta():
    fuso_horario = timezone(timedelta(hours=-3))

    ontem = (
        datetime.now(fuso_horario).date()
        - timedelta(days=1)
    )

    item = tarefa(
        1,
        1,
        StatusTarefa.pendente,
        ontem,
    )

    service = criar_service(
        RepositorioEmMemoria([item])
    )

    resultado = service.listar(1)

    assert (
        resultado[0].prioridade
        == PrioridadeTarefa.alta.value
    )


def test_tarefa_concluida_nao_e_marcada_como_atrasada():
    item = tarefa(
        1,
        1,
        StatusTarefa.concluida,
        date(2000, 1, 1),
    )

    service = criar_service(
        RepositorioEmMemoria([item])
    )

    resultado = service.gerar_dashboard(1)

    assert resultado["atrasadas"] == 0
    assert item.prioridade == PrioridadeTarefa.media.value