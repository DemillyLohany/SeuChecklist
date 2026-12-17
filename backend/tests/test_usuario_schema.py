import pytest
from pydantic import ValidationError

from schemas.usuario_schema import (
    UsuarioCria,
    UsuarioUpdate,
    validar_foto,
)


def test_cadastro_remove_espacos_do_nome():
    usuario = UsuarioCria(
        nome="  Maria  ",
        email="maria@example.com",
        senha="senha123",
    )

    assert usuario.nome == "Maria"


@pytest.mark.parametrize(
    "nome",
    ["", "  ", "ab"],
)
def test_cadastro_rejeita_nome_curto(nome):
    with pytest.raises(ValidationError):
        UsuarioCria(
            nome=nome,
            email="maria@example.com",
            senha="senha123",
        )


def test_cadastro_rejeita_email_invalido():
    with pytest.raises(ValidationError):
        UsuarioCria(
            nome="Maria",
            email="email-invalido",
            senha="senha123",
        )


def test_cadastro_rejeita_senha_curta():
    with pytest.raises(ValidationError):
        UsuarioCria(
            nome="Maria",
            email="maria@example.com",
            senha="123",
        )


def test_foto_ausente_e_aceita():
    assert validar_foto(None) is None


def test_foto_rejeita_prefixo_invalido():
    with pytest.raises(ValueError):
        validar_foto("imagem-invalida")


def test_foto_rejeita_base64_invalido():
    with pytest.raises(ValueError):
        validar_foto(
            "data:image/png;base64,@@@"
        )


def test_atualizacao_distingue_foto_omitida_de_foto_nula():
    omitida = UsuarioUpdate()
    removida = UsuarioUpdate(foto=None)

    assert "foto" not in omitida.model_fields_set
    assert "foto" in removida.model_fields_set