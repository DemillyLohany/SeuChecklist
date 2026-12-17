from sqlalchemy.pool import StaticPool
from sqlmodel import Session, create_engine

import database


def test_get_session_usa_engine_substituida(monkeypatch):
    """
    Verifica a criação da sessão com um banco temporário
    em memória, sem abrir o banco real do projeto.
    """
    engine_teste = create_engine(
        "sqlite://",
        connect_args={
            "check_same_thread": False,
        },
        poolclass=StaticPool,
    )

    monkeypatch.setattr(
        database,
        "engine",
        engine_teste,
    )

    gerador = database.get_session()

    try:
        sessao = next(gerador)

        assert isinstance(sessao, Session)
        assert sessao.get_bind() is engine_teste
    finally:
        gerador.close()
        engine_teste.dispose()