from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from models.tarefa_model import (
    PrioridadeTarefa,
    StatusTarefa,
    Tarefas,
)
from models.usuario_model import Usuarios
from repositories.tarefa_repository import TarefaRepository
from repositories.usuario_repository import UsuarioRepository
from schemas.tarefa_schema import TarefasCria, TarefasUpdate
from services.tarefa_service import (
    TarefaNaoEncontradaError,
    TarefaSemPermissaoError,
    TarefaService,
    UsuarioInvalidoError,
)


@pytest.fixture
def sessao():
    """
    Cria um banco SQLite temporário em memória para cada teste.

    O banco real do projeto não é utilizado.
    """
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    SQLModel.metadata.create_all(engine)

    try:
        with Session(engine) as session:
            yield session
    finally:
        engine.dispose()


def criar_usuario(
    session,
    nome="Maria",
    email="maria@example.com",
):
    return UsuarioRepository(session).criar(
        Usuarios(
            nome=nome,
            email=email,
            senha_hash="hash-de-teste",
        )
    )


def test_repositorio_usuario_cria_busca_atualiza_e_exclui(
    sessao,
):
    repositorio = UsuarioRepository(sessao)
    usuario = criar_usuario(sessao)

    encontrado = repositorio.buscar_por_email(
        "maria@example.com"
    )

    assert encontrado is not None
    assert encontrado.id == usuario.id

    assert (
        repositorio.buscar_por_email("ausente@example.com")
        is None
    )

    usuario.nome = "Maria Silva"

    atualizado = repositorio.salvar(usuario)

    assert atualizado.nome == "Maria Silva"

    repositorio.excluir(usuario)

    assert (
        repositorio.buscar_por_email("maria@example.com")
        is None
    )


def test_repositorio_tarefa_filtra_por_usuario_e_exclui(
    sessao,
):
    usuario = criar_usuario(sessao)

    outro = criar_usuario(
        sessao,
        nome="Joana",
        email="joana@example.com",
    )

    assert usuario.id is not None
    assert outro.id is not None

    repositorio = TarefaRepository(sessao)

    primeira = repositorio.criar(
        Tarefas(
            usuario_id=usuario.id,
            titulo="Minha tarefa",
        )
    )

    repositorio.criar(
        Tarefas(
            usuario_id=outro.id,
            titulo="Outra tarefa",
        )
    )

    assert primeira.id is not None

    tarefas = repositorio.listar_por_usuario(usuario.id)

    assert [item.id for item in tarefas] == [primeira.id]

    encontrada = repositorio.buscar_por_id(primeira.id)

    assert encontrada is not None
    assert encontrada.titulo == "Minha tarefa"

    primeira.titulo = "Atualizada"

    atualizada = repositorio.salvar(primeira)

    assert atualizada.titulo == "Atualizada"

    identificador = primeira.id

    repositorio.excluir(primeira)

    assert repositorio.buscar_por_id(identificador) is None


def test_conclusoes_filtram_usuario_status_e_intervalo(
    sessao,
):
    usuario = criar_usuario(sessao)

    outro = criar_usuario(
        sessao,
        nome="Joana",
        email="joana@example.com",
    )

    assert usuario.id is not None
    assert outro.id is not None

    repositorio = TarefaRepository(sessao)

    inicio = datetime(
        2026,
        1,
        1,
        tzinfo=timezone.utc,
    )

    fim = inicio + timedelta(days=2)

    repositorio.criar(
        Tarefas(
            usuario_id=usuario.id,
            titulo="Incluída",
            status=StatusTarefa.concluida,
            data_entrega_real=inicio + timedelta(hours=1),
        )
    )

    #limite final é exclusivo.
    repositorio.criar(
        Tarefas(
            usuario_id=usuario.id,
            titulo="No limite final",
            status=StatusTarefa.concluida,
            data_entrega_real=fim,
        )
    )

    repositorio.criar(
        Tarefas(
            usuario_id=usuario.id,
            titulo="Pendente",
            status=StatusTarefa.pendente,
            data_entrega_real=inicio,
        )
    )

    repositorio.criar(
        Tarefas(
            usuario_id=usuario.id,
            titulo="Sem data de conclusão",
            status=StatusTarefa.concluida,
        )
    )

    repositorio.criar(
        Tarefas(
            usuario_id=outro.id,
            titulo="De outro usuário",
            status=StatusTarefa.concluida,
            data_entrega_real=inicio,
        )
    )

    datas = repositorio.listar_datas_conclusao(
        usuario.id,
        inicio,
        fim,
    )

    assert len(datas) == 1
    assert datas[0].date() == inicio.date()


def test_service_cria_conclui_reabre_e_exclui_tarefa(
    sessao,
):
    usuario = criar_usuario(sessao)

    assert usuario.id is not None

    service = TarefaService(TarefaRepository(sessao))

    item = service.criar(
        TarefasCria(titulo="Estudar"),
        usuario.id,
    )

    identificador = item.id

    assert identificador is not None
    assert item.status == StatusTarefa.pendente

    concluida = service.atualizar(
        identificador,
        TarefasUpdate(status=StatusTarefa.concluida),
        usuario.id,
    )

    assert concluida.data_entrega_real is not None

    reaberta = service.atualizar(
        identificador,
        TarefasUpdate(status=StatusTarefa.em_andamento),
        usuario.id,
    )

    assert reaberta.data_entrega_real is None

    service.excluir(identificador, usuario.id)

    with pytest.raises(TarefaNaoEncontradaError):
        service.buscar_do_usuario(
            identificador,
            usuario.id,
        )


def test_service_ignora_campos_obrigatorios_nulos(sessao):
    usuario = criar_usuario(sessao)

    assert usuario.id is not None

    service = TarefaService(TarefaRepository(sessao))

    item = service.criar(
        TarefasCria(titulo="Original"),
        usuario.id,
    )

    assert item.id is not None

    atualizado = service.atualizar(
        item.id,
        TarefasUpdate(
            titulo=None,
            status=None,
            prioridade=None,
        ),
        usuario.id,
    )

    assert atualizado.titulo == "Original"
    assert atualizado.status == StatusTarefa.pendente

    assert (
        atualizado.prioridade
        == PrioridadeTarefa.media.value
    )


def test_service_altera_prioridade(sessao):
    usuario = criar_usuario(sessao)

    assert usuario.id is not None

    service = TarefaService(TarefaRepository(sessao))

    item = service.criar(
        TarefasCria(titulo="Estudar"),
        usuario.id,
    )

    assert item.id is not None

    atualizado = service.atualizar(
        item.id,
        TarefasUpdate(
            prioridade=PrioridadeTarefa.alta,
        ),
        usuario.id,
    )

    assert (
        atualizado.prioridade
        == PrioridadeTarefa.alta.value
    )


def test_service_protege_tarefa_de_outro_usuario(sessao):
    usuario = criar_usuario(sessao)

    outro = criar_usuario(
        sessao,
        nome="Joana",
        email="joana@example.com",
    )

    assert usuario.id is not None
    assert outro.id is not None

    service = TarefaService(TarefaRepository(sessao))

    item = service.criar(
        TarefasCria(titulo="Privada"),
        usuario.id,
    )

    assert item.id is not None

    with pytest.raises(TarefaSemPermissaoError):
        service.atualizar(
            item.id,
            TarefasUpdate(titulo="Invadida"),
            outro.id,
        )

    with pytest.raises(TarefaSemPermissaoError):
        service.excluir(
            item.id,
            outro.id,
        )

    preservada = service.buscar_do_usuario(
        item.id,
        usuario.id,
    )

    assert preservada.titulo == "Privada"


def test_service_nao_cria_tarefa_sem_usuario(sessao):
    service = TarefaService(TarefaRepository(sessao))

    with pytest.raises(UsuarioInvalidoError):
        service.criar(
            TarefasCria(titulo="Estudar"),
            None,
        )