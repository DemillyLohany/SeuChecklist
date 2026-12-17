from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app import app
from autenticacao.security import obter_usuario_atual
from database import get_session
from services.tarefa_service import (
    PeriodoInvalido,
    TarefaNaoEncontradaError,
    TarefaService,
    UsuarioInvalidoError,
)
from services.usuario_service import (
    EmailJaCadastradoError,
    UsuarioService,
)


@pytest.fixture
def cliente():
    """
    Substitui autenticação e sessão para testar somente
    o tratamento de exceções das rotas.

    Não acessa o banco real.
    """
    substituicoes_anteriores = app.dependency_overrides.copy()

    app.dependency_overrides[obter_usuario_atual] = (
        lambda: SimpleNamespace(id=1)
    )

    app.dependency_overrides[get_session] = lambda: None

    try:
        with TestClient(app) as cliente_teste:
            yield cliente_teste
    finally:
        app.dependency_overrides.clear()
        app.dependency_overrides.update(
            substituicoes_anteriores
        )


@pytest.mark.parametrize(
    "metodo,caminho,metodo_service,excecao,corpo,status",
    [
        (
            "POST",
            "/tarefas",
            "criar",
            UsuarioInvalidoError,
            {"titulo": "Tarefa de teste"},
            400,
        ),
        (
            "GET",
            "/tarefas",
            "listar",
            UsuarioInvalidoError,
            None,
            400,
        ),
        (
            "GET",
            "/tarefas/concluidas_por_dia",
            "concluidas_por_dia",
            PeriodoInvalido,
            None,
            400,
        ),
        (
            "GET",
            "/tarefas/dashboard",
            "gerar_dashboard",
            UsuarioInvalidoError,
            None,
            400,
        ),
        (
            "GET",
            "/tarefas/999",
            "buscar_do_usuario",
            TarefaNaoEncontradaError,
            None,
            404,
        ),
        (
            "PUT",
            "/tarefas/999",
            "atualizar",
            TarefaNaoEncontradaError,
            {"titulo": "Alterada"},
            404,
        ),
        (
            "DELETE",
            "/tarefas/999",
            "excluir",
            TarefaNaoEncontradaError,
            None,
            404,
        ),
    ],
)
def test_rota_converte_excecao_em_resposta_http(
    cliente,
    monkeypatch,
    metodo,
    caminho,
    metodo_service,
    excecao,
    corpo,
    status,
):
    def falhar(*args, **kwargs):
        raise excecao("Erro de teste")

    monkeypatch.setattr(
        TarefaService,
        metodo_service,
        falhar,
    )

    resposta = cliente.request(
        metodo,
        caminho,
        json=corpo,
    )

    assert resposta.status_code == status
    assert resposta.json()["detail"] == "Erro de teste"


def test_atualizacao_de_perfil_rejeita_email_duplicado(
    cliente,
    monkeypatch,
):
    def falhar(*args, **kwargs):
        raise EmailJaCadastradoError(
            "E-mail já cadastrado"
        )

    monkeypatch.setattr(
        UsuarioService,
        "atualizar",
        falhar,
    )

    resposta = cliente.put(
        "/usuarios/",
        json={
            "email": "existente@example.com",
        },
    )

    assert resposta.status_code == 400
    assert resposta.json()["detail"] == "E-mail já cadastrado"