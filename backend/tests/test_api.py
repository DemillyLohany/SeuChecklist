import pytest
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import Session, SQLModel, create_engine

from app import app
from database import get_session


@pytest.fixture
def cliente():
    """
    Cria um banco temporário em memória e substitui a dependência
    de sessão da API durante o teste.

    O banco real do projeto não é utilizado.
    """
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    SQLModel.metadata.create_all(engine)

    def obter_sessao_teste():
        with Session(engine) as session:
            yield session

    substituicao_anterior = app.dependency_overrides.get(
        get_session
    )

    app.dependency_overrides[get_session] = (
        obter_sessao_teste
    )

    try:
        with TestClient(app) as cliente_teste:
            yield cliente_teste
    finally:
        if substituicao_anterior is None:
            app.dependency_overrides.pop(
                get_session,
                None,
            )
        else:
            app.dependency_overrides[get_session] = (
                substituicao_anterior
            )

        engine.dispose()


def cadastrar(
    cliente,
    nome="Maria",
    email="maria@example.com",
    senha="senha123",
):
    return cliente.post(
        "/usuarios",
        json={
            "nome": nome,
            "email": email,
            "senha": senha,
        },
    )


def fazer_login(
    cliente,
    email="maria@example.com",
    senha="senha123",
):
    resposta = cliente.post(
        "/login",
        data={
            "username": email,
            "password": senha,
        },
    )

    assert resposta.status_code == 200

    token = resposta.json()["access_token"]

    return {
        "Authorization": f"Bearer {token}",
    }


def test_api_responde_na_raiz(cliente):
    resposta = cliente.get("/")

    assert resposta.status_code == 200
    assert resposta.json() == {
        "status": "API online",
    }


def test_cadastro_nao_retorna_hash_da_senha(cliente):
    resposta = cadastrar(cliente)

    assert resposta.status_code == 200

    dados = resposta.json()

    assert dados["nome"] == "Maria"
    assert dados["email"] == "maria@example.com"
    assert "senha_hash" not in dados
    assert "senha" not in dados


def test_cadastro_rejeita_email_duplicado(cliente):
    assert cadastrar(cliente).status_code == 200

    resposta = cadastrar(cliente)

    assert resposta.status_code == 400


def test_cadastro_rejeita_dados_invalidos(cliente):
    resposta = cadastrar(
        cliente,
        nome="Ma",
        email="email-invalido",
        senha="123",
    )

    assert resposta.status_code == 422


def test_login_rejeita_senha_incorreta(cliente):
    cadastrar(cliente)

    resposta = cliente.post(
        "/login",
        data={
            "username": "maria@example.com",
            "password": "senha-errada",
        },
    )

    assert resposta.status_code == 401


def test_perfil_exige_autenticacao(cliente):
    resposta = cliente.get("/usuarios/me")

    assert resposta.status_code == 401


def test_perfil_autenticado_nao_expoe_senha(cliente):
    cadastrar(cliente)

    headers = fazer_login(cliente)

    resposta = cliente.get(
        "/usuarios/me",
        headers=headers,
    )

    assert resposta.status_code == 200

    dados = resposta.json()

    assert dados["email"] == "maria@example.com"
    assert "senha_hash" not in dados


def test_usuario_pode_atualizar_o_perfil(cliente):
    cadastrar(cliente)

    headers = fazer_login(cliente)

    resposta = cliente.put(
        "/usuarios/",
        headers=headers,
        json={
            "nome": "Maria Silva",
        },
    )

    assert resposta.status_code == 200
    assert resposta.json()["nome"] == "Maria Silva"

    perfil = cliente.get(
        "/usuarios/me",
        headers=headers,
    )

    assert perfil.status_code == 200
    assert perfil.json()["nome"] == "Maria Silva"


def test_usuario_pode_excluir_a_conta(cliente):
    cadastrar(cliente)

    headers = fazer_login(cliente)

    resposta = cliente.delete(
        "/usuarios",
        headers=headers,
    )

    assert resposta.status_code == 200

    perfil = cliente.get(
        "/usuarios/me",
        headers=headers,
    )

    assert perfil.status_code == 401


def test_tarefas_exigem_autenticacao(cliente):
    resposta = cliente.get("/tarefas")

    assert resposta.status_code == 401


def test_fluxo_de_criar_listar_atualizar_e_excluir_tarefa(
    cliente,
):
    cadastrar(cliente)

    headers = fazer_login(cliente)

    criada = cliente.post(
        "/tarefas",
        headers=headers,
        json={
            "titulo": "Estudar",
            "descricao": "Revisar o conteúdo",
        },
    )

    assert criada.status_code == 200

    tarefa = criada.json()
    tarefa_id = tarefa["id"]

    assert tarefa["titulo"] == "Estudar"

    listagem = cliente.get(
        "/tarefas",
        headers=headers,
    )

    assert listagem.status_code == 200

    assert any(
        item["id"] == tarefa_id
        for item in listagem.json()
    )

    atualizada = cliente.put(
        f"/tarefas/{tarefa_id}",
        headers=headers,
        json={
            "titulo": "Estudar para a prova",
            "status": "Concluída",
        },
    )

    assert atualizada.status_code == 200
    assert (
        atualizada.json()["titulo"]
        == "Estudar para a prova"
    )
    assert atualizada.json()["status"] == "Concluída"

    dashboard = cliente.get(
        "/tarefas/dashboard",
        headers=headers,
    )

    assert dashboard.status_code == 200
    assert dashboard.json()["total"] == 1
    assert dashboard.json()["concluidas"] == 1

    removida = cliente.delete(
        f"/tarefas/{tarefa_id}",
        headers=headers,
    )

    assert removida.status_code == 200

    busca = cliente.get(
        f"/tarefas/{tarefa_id}",
        headers=headers,
    )

    assert busca.status_code == 404


def test_usuario_nao_acessa_tarefa_de_outra_conta(cliente):
    cadastrar(cliente)

    headers_maria = fazer_login(cliente)

    tarefa = cliente.post(
        "/tarefas",
        headers=headers_maria,
        json={
            "titulo": "Tarefa privada",
        },
    )

    assert tarefa.status_code == 200

    tarefa_id = tarefa.json()["id"]

    cadastrar(
        cliente,
        nome="Joana",
        email="joana@example.com",
        senha="senha456",
    )

    headers_joana = fazer_login(
        cliente,
        email="joana@example.com",
        senha="senha456",
    )

    busca = cliente.get(
        f"/tarefas/{tarefa_id}",
        headers=headers_joana,
    )

    assert busca.status_code == 403

    alteracao = cliente.put(
        f"/tarefas/{tarefa_id}",
        headers=headers_joana,
        json={
            "titulo": "Alteração não autorizada",
        },
    )

    assert alteracao.status_code == 403

    exclusao = cliente.delete(
        f"/tarefas/{tarefa_id}",
        headers=headers_joana,
    )

    assert exclusao.status_code == 403

    #a tarefa deve continuar acessível à proprietária.
    original = cliente.get(
        f"/tarefas/{tarefa_id}",
        headers=headers_maria,
    )

    assert original.status_code == 200
    assert original.json()["titulo"] == "Tarefa privada"


def test_grafico_rejeita_periodo_invertido(cliente):
    cadastrar(cliente)

    headers = fazer_login(cliente)

    resposta = cliente.get(
        "/tarefas/concluidas_por_dia",
        headers=headers,
        params={
            "inicio": "2026-01-02",
            "fim": "2026-01-01",
        },
    )

    assert resposta.status_code == 400