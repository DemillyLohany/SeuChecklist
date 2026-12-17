from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from typing import cast

import pytest
from fastapi import HTTPException
from jose import jwt
from sqlmodel import Session

import autenticacao.security as seguranca


CHAVE_DE_TESTE = "chave-usada-apenas-nos-testes"


@pytest.fixture
def chave_temporaria(monkeypatch):
    """
    Substitui a chave carregada pelo módulo somente durante o teste.

    Não modifica o arquivo .env do projeto.
    """
    monkeypatch.setattr(
        seguranca,
        "SECRET_KEY",
        CHAVE_DE_TESTE,
    )


def token_com_conteudo(conteudo):
    return jwt.encode(
        conteudo,
        CHAVE_DE_TESTE,
        algorithm=seguranca.ALGORITHM,
    )


def sessao_de_teste():
    """
    A sessão não será usada porque o repositório é substituído
    nos testes que chegam à etapa de busca do usuário.
    """
    return cast(Session, object())


def test_chave_secreta_ausente_e_rejeitada(monkeypatch):
    monkeypatch.delenv("SECRET_KEY", raising=False)

    with pytest.raises(RuntimeError):
        seguranca.obter_chave_secreta()


def test_chave_secreta_em_branco_e_rejeitada(monkeypatch):
    monkeypatch.setenv("SECRET_KEY", "   ")

    with pytest.raises(RuntimeError):
        seguranca.obter_chave_secreta()


def test_obter_chave_configurada(monkeypatch):
    monkeypatch.setenv(
        "SECRET_KEY",
        CHAVE_DE_TESTE,
    )

    assert (
        seguranca.obter_chave_secreta()
        == CHAVE_DE_TESTE
    )


def test_criar_token_preserva_assunto_e_adiciona_expiracao(
    chave_temporaria,
):
    dados_originais = {
        "sub": "maria@example.com",
    }

    token = seguranca.criar_token_acesso(
        dados_originais
    )

    conteudo = jwt.decode(
        token,
        CHAVE_DE_TESTE,
        algorithms=[seguranca.ALGORITHM],
    )

    assert conteudo["sub"] == "maria@example.com"
    assert "exp" in conteudo

    # A função não deve modificar o dicionário recebido.
    assert dados_originais == {
        "sub": "maria@example.com",
    }


def test_token_invalido_retorna_401(chave_temporaria):
    with pytest.raises(HTTPException) as erro:
        seguranca.obter_usuario_atual(
            sessao_de_teste(),
            "token-invalido",
        )

    assert erro.value.status_code == 401


def test_token_sem_email_retorna_401(chave_temporaria):
    token = token_com_conteudo({
        "exp": datetime.now(timezone.utc)
        + timedelta(minutes=5),
    })

    with pytest.raises(HTTPException) as erro:
        seguranca.obter_usuario_atual(
            sessao_de_teste(),
            token,
        )

    assert erro.value.status_code == 401


def test_token_expirado_retorna_401(chave_temporaria):
    token = token_com_conteudo({
        "sub": "maria@example.com",
        "exp": datetime.now(timezone.utc)
        - timedelta(minutes=5),
    })

    with pytest.raises(HTTPException) as erro:
        seguranca.obter_usuario_atual(
            sessao_de_teste(),
            token,
        )

    assert erro.value.status_code == 401


def test_token_valido_retorna_usuario(
    chave_temporaria,
    monkeypatch,
):
    usuario = SimpleNamespace(
        id=1,
        email="maria@example.com",
    )

    class RepositorioFalso:
        def buscar_por_email(self, email):
            if email == usuario.email:
                return usuario

            return None

    monkeypatch.setattr(
        seguranca,
        "UsuarioRepository",
        lambda sessao: RepositorioFalso(),
    )

    token = seguranca.criar_token_acesso({
        "sub": usuario.email,
    })

    resultado = seguranca.obter_usuario_atual(
        sessao_de_teste(),
        token,
    )

    assert resultado is usuario


def test_usuario_removido_retorna_401(
    chave_temporaria,
    monkeypatch,
):
    class RepositorioFalso:
        def buscar_por_email(self, email):
            return None

    monkeypatch.setattr(
        seguranca,
        "UsuarioRepository",
        lambda sessao: RepositorioFalso(),
    )

    token = seguranca.criar_token_acesso({
        "sub": "removido@example.com",
    })

    with pytest.raises(HTTPException) as erro:
        seguranca.obter_usuario_atual(
            sessao_de_teste(),
            token,
        )

    assert erro.value.status_code == 401