import base64
import io

import pytest
from PIL import Image

from schemas.usuario_schema import (
    TAMANHO_MAXIMO_FOTO,
    UsuarioUpdate,
    validar_foto,
)


def imagem_em_data_url(
    formato="PNG",
    largura=2,
    altura=2,
):
    """
    Gera uma imagem temporária em memória para os testes.
    """
    arquivo = io.BytesIO()

    imagem = Image.new(
        "RGB",
        (largura, altura),
        color="purple",
    )

    imagem.save(
        arquivo,
        format=formato,
    )

    conteudo = base64.b64encode(
        arquivo.getvalue()
    ).decode("ascii")

    tipo = "jpeg" if formato == "JPEG" else "png"

    return f"data:image/{tipo};base64,{conteudo}"


def test_aceita_imagem_png_valida():
    foto = imagem_em_data_url("PNG")

    assert validar_foto(foto) == foto


def test_aceita_imagem_jpeg_valida():
    foto = imagem_em_data_url("JPEG")

    assert validar_foto(foto) == foto


def test_update_aceita_foto_valida():
    foto = imagem_em_data_url("PNG")

    dados = UsuarioUpdate(foto=foto)

    assert dados.foto == foto
    assert "foto" in dados.model_fields_set


def test_rejeita_foto_vazia():
    with pytest.raises(ValueError):
        validar_foto("data:image/png;base64,")


def test_rejeita_conteudo_que_nao_e_imagem():
    conteudo = base64.b64encode(
        b"isto nao e uma imagem"
    ).decode("ascii")

    with pytest.raises(ValueError):
        validar_foto(
            f"data:image/png;base64,{conteudo}"
        )


def test_rejeita_formato_diferente_do_prefixo():
    foto_png = imagem_em_data_url("PNG")

    foto_com_prefixo_jpeg = foto_png.replace(
        "data:image/png;base64,",
        "data:image/jpeg;base64,",
        1,
    )

    with pytest.raises(ValueError):
        validar_foto(foto_com_prefixo_jpeg)


def test_rejeita_dimensao_acima_do_limite():
    foto = imagem_em_data_url(
        formato="PNG",
        largura=4097,
        altura=1,
    )

    with pytest.raises(ValueError):
        validar_foto(foto)


def test_rejeita_conteudo_base64_acima_do_limite():
    #excede o limite antes de tentar decodificar a imagem.
    tamanho_base64_maximo = (
        4 * ((TAMANHO_MAXIMO_FOTO + 2) // 3)
    )

    conteudo = "A" * (tamanho_base64_maximo + 4)

    with pytest.raises(ValueError):
        validar_foto(
            f"data:image/png;base64,{conteudo}"
        )