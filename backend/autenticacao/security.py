import os
from datetime import datetime, timedelta, timezone
from typing import Annotated

import bcrypt
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlmodel import Session

from database import get_session
from models.usuario_model import Usuarios
from repositories.usuario_repository import UsuarioRepository


SessionDep = Annotated[Session, Depends(get_session)]


def obter_chave_secreta() -> str:
    # Chave secreta do projeto para o token.
    # Ela deve ser definida no .env ou nas variáveis de ambiente.
    chave = os.getenv("SECRET_KEY")

    if not chave or not chave.strip():
        raise RuntimeError(
            "A variável SECRET_KEY não foi configurada. "
            "Defina uma chave no arquivo .env ou no ambiente."
        )

    return chave


# Valida a chave ao iniciar e garante que ela seja uma string.
SECRET_KEY: str = obter_chave_secreta()

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30


def gerar_hash_senha(password: str) -> str:
    # Transforma a string em bytes, gera o salt e o hash.
    pwd_bytes = password.encode("utf-8")
    salt = bcrypt.gensalt()
    hash_bytes = bcrypt.hashpw(pwd_bytes, salt)

    return hash_bytes.decode("utf-8")  # Salva no banco como string.


# O FastAPI buscará o token no cabeçalho Authorization: Bearer <token>.
oauth2_sistema = OAuth2PasswordBearer(tokenUrl="/login")


def obter_usuario_atual(
    session: Annotated[Session, Depends(get_session)],
    token: Annotated[str, Depends(oauth2_sistema)],
) -> Usuarios:
    try:
        dados_token = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )

        email = dados_token.get("sub")

        if not isinstance(email, str) or not email:
            raise HTTPException(
                status_code=401,
                detail="Token inválido",
                headers={"WWW-Authenticate": "Bearer"},
            )

    except JWTError as erro:
        raise HTTPException(
            status_code=401,
            detail="Token inválido ou expirado",
            headers={"WWW-Authenticate": "Bearer"},
        ) from erro

    # Busca o usuário correspondente ao e-mail presente no token.
    usuario = UsuarioRepository(session).buscar_por_email(email)

    if usuario is None:
        raise HTTPException(
            status_code=401,
            detail="Usuário não encontrado ou removido",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return usuario


# Função para criar o token de acesso utilizado pelo usuário.
def criar_token_acesso(dados: dict) -> str:
    para_codificar = dados.copy()

    expiracao = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    para_codificar.update({"exp": expiracao})

    return jwt.encode(
        para_codificar,
        SECRET_KEY,
        algorithm=ALGORITHM,
    )