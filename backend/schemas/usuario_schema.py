import base64
import binascii
import io
import warnings
from typing import Optional

from PIL import Image, UnidentifiedImageError
from pydantic import EmailStr, field_validator
from sqlmodel import Field, SQLModel


TAMANHO_MAXIMO_FOTO = 1024 * 1024
DIMENSAO_MAXIMA_FOTO = 4096


def validar_foto(valor: Optional[str]) -> Optional[str]:
    if valor is None:
        return None

    prefixos = {
        "data:image/jpeg;base64,": "JPEG",
        "data:image/png;base64,": "PNG",
    }

    prefixo_encontrado = next(
        (prefixo for prefixo in prefixos if valor.startswith(prefixo)),
        None,
    )

    if prefixo_encontrado is None:
        raise ValueError("A foto deve ser uma imagem JPEG ou PNG.")

    conteudo_base64 = valor[len(prefixo_encontrado):]

    # Verifica o tamanho antes de decodificar.
    tamanho_base64_maximo = 4 * ((TAMANHO_MAXIMO_FOTO + 2) // 3)

    if len(conteudo_base64) > tamanho_base64_maximo:
        raise ValueError("A foto deve ter no máximo 1 MiB.")

    try:
        conteudo = base64.b64decode(
            conteudo_base64,
            validate=True,
        )
    except (binascii.Error, ValueError) as erro:
        raise ValueError("A foto enviada é inválida.") from erro

    if not conteudo or len(conteudo) > TAMANHO_MAXIMO_FOTO:
        raise ValueError("A foto deve ter no máximo 1 MiB.")

    try:
        with warnings.catch_warnings():
            warnings.simplefilter(
                "error",
                Image.DecompressionBombWarning,
            )

            with Image.open(io.BytesIO(conteudo)) as imagem:
                formato_esperado = prefixos[prefixo_encontrado]

                if imagem.format != formato_esperado:
                    raise ValueError(
                        "O formato da foto não corresponde ao arquivo."
                    )

                largura, altura = imagem.size

                if (
                    largura <= 0
                    or altura <= 0
                    or largura > DIMENSAO_MAXIMA_FOTO
                    or altura > DIMENSAO_MAXIMA_FOTO
                ):
                    raise ValueError(
                        "A foto deve ter no máximo 4096 × 4096 pixels."
                    )

                imagem.verify()

    except (
        UnidentifiedImageError,
        OSError,
        Image.DecompressionBombError,
        Image.DecompressionBombWarning,
    ) as erro:
        raise ValueError("A foto enviada é inválida.") from erro

    return valor


class UsuarioCria(SQLModel):
    nome: str = Field(min_length=3, max_length=50)
    email: EmailStr
    senha: str = Field(min_length=8)

    @field_validator("nome", mode="before")
    @classmethod
    def limpar_nome(cls, valor):
        if isinstance(valor, str):
            return valor.strip()

        return valor


class UsuarioLogin(SQLModel):
    email: EmailStr
    senha: str


class UsuarioUpdate(SQLModel):
    nome: Optional[str] = Field(
        default=None,
        min_length=3,
        max_length=50,
    )
    email: Optional[EmailStr] = None
    senha: Optional[str] = Field(
        default=None,
        min_length=8,
    )
    foto: Optional[str] = None

    @field_validator("nome", mode="before")
    @classmethod
    def limpar_nome(cls, valor):
        if isinstance(valor, str):
            return valor.strip()

        return valor

    @field_validator("foto")
    @classmethod
    def verificar_foto(cls, valor):
        return validar_foto(valor)