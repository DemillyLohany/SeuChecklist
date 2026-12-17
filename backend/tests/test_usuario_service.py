from typing import cast

import bcrypt
import pytest

#dois modelos são importados para registrar os relacionamentos
# usados pelo SQLModel.
from models.tarefa_model import Tarefas  # noqa: F401
from models.usuario_model import Usuarios
from repositories.usuario_repository import UsuarioRepository
from schemas.usuario_schema import UsuarioCria, UsuarioUpdate
from services.usuario_service import (
    CredenciaisInvalidasError,
    EmailJaCadastradoError,
    UsuarioService,
)


class RepositorioUsuariosEmMemoria:
    """
    Substituto do repositório de usuários para os testes.

    Guarda os usuários apenas em memória e não acessa o banco real.
    """

    def __init__(self, usuarios=None):
        self.usuarios = list(usuarios or [])
        self.proximo_id = (
            max(
                (usuario.id or 0 for usuario in self.usuarios),
                default=0,
            )
            + 1
        )

    def buscar_por_email(self, email):
        return next(
            (
                usuario
                for usuario in self.usuarios
                if usuario.email == email
            ),
            None,
        )

    def criar(self, usuario):
        usuario.id = self.proximo_id
        self.proximo_id += 1
        self.usuarios.append(usuario)
        return usuario

    def salvar(self, usuario):
        return usuario

    def excluir(self, usuario):
        self.usuarios.remove(usuario)


def criar_service(
    repositorio: RepositorioUsuariosEmMemoria,
) -> UsuarioService:
    """
    Usa o repositório em memória como substituto nos testes.

    O cast atende ao verificador de tipos; ele não transforma o
    substituto em um repositório real de banco de dados.
    """
    repositorio_para_teste = cast(
        UsuarioRepository,
        repositorio,
    )

    return UsuarioService(repositorio_para_teste)


def dados_cadastro(
    nome="Maria",
    email="maria@example.com",
    senha="senha123",
):
    return UsuarioCria(
        nome=nome,
        email=email,
        senha=senha,
    )


def cadastrar_usuario(service):
    return service.cadastrar(dados_cadastro())


def test_cadastrar_usuario_com_senha_protegida():
    repositorio = RepositorioUsuariosEmMemoria()
    service = criar_service(repositorio)

    usuario = cadastrar_usuario(service)

    assert usuario.id == 1
    assert usuario.nome == "Maria"
    assert usuario.email == "maria@example.com"

    # A senha não deve ser armazenada como texto puro.
    assert usuario.senha_hash != "senha123"
    assert bcrypt.checkpw(
        b"senha123",
        usuario.senha_hash.encode("utf-8"),
    )

    assert repositorio.buscar_por_email(
        "maria@example.com"
    ) is usuario


def test_cadastro_rejeita_email_duplicado():
    repositorio = RepositorioUsuariosEmMemoria()
    service = criar_service(repositorio)

    cadastrar_usuario(service)

    with pytest.raises(EmailJaCadastradoError):
        service.cadastrar(dados_cadastro())


def test_autenticar_usuario_com_senha_correta():
    repositorio = RepositorioUsuariosEmMemoria()
    service = criar_service(repositorio)

    usuario = cadastrar_usuario(service)

    autenticado = service.autenticar(
        "maria@example.com",
        "senha123",
    )

    assert autenticado is usuario


def test_autenticar_rejeita_senha_incorreta():
    repositorio = RepositorioUsuariosEmMemoria()
    service = criar_service(repositorio)

    cadastrar_usuario(service)

    with pytest.raises(CredenciaisInvalidasError):
        service.autenticar(
            "maria@example.com",
            "senha-errada",
        )


def test_autenticar_rejeita_email_inexistente():
    repositorio = RepositorioUsuariosEmMemoria()
    service = criar_service(repositorio)

    with pytest.raises(CredenciaisInvalidasError):
        service.autenticar(
            "nao-existe@example.com",
            "senha123",
        )


def test_atualizar_nome_email_e_senha():
    repositorio = RepositorioUsuariosEmMemoria()
    service = criar_service(repositorio)

    usuario = cadastrar_usuario(service)
    hash_anterior = usuario.senha_hash

    dados = UsuarioUpdate(
        nome="Maria Silva",
        email="novo@example.com",
        senha="nova-senha123",
    )

    atualizado = service.atualizar(usuario, dados)

    assert atualizado.nome == "Maria Silva"
    assert atualizado.email == "novo@example.com"
    assert atualizado.senha_hash != hash_anterior

    assert bcrypt.checkpw(
        b"nova-senha123",
        atualizado.senha_hash.encode("utf-8"),
    )


def test_atualizacao_rejeita_email_de_outro_usuario():
    repositorio = RepositorioUsuariosEmMemoria()
    service = criar_service(repositorio)

    maria = cadastrar_usuario(service)

    service.cadastrar(
        dados_cadastro(
            nome="Joana",
            email="joana@example.com",
            senha="senha456",
        )
    )

    with pytest.raises(EmailJaCadastradoError):
        service.atualizar(
            maria,
            UsuarioUpdate(email="joana@example.com"),
        )

    assert maria.email == "maria@example.com"


def test_atualizacao_com_mesmo_email_mantem_usuario():
    repositorio = RepositorioUsuariosEmMemoria()
    service = criar_service(repositorio)

    usuario = cadastrar_usuario(service)

    atualizado = service.atualizar(
        usuario,
        UsuarioUpdate(email="maria@example.com"),
    )

    assert atualizado.email == "maria@example.com"


def test_foto_existente_e_preservada_quando_omitida():
    repositorio = RepositorioUsuariosEmMemoria()
    service = criar_service(repositorio)

    usuario = cadastrar_usuario(service)

    #valor usado somente no objeto de teste.
    usuario.foto = "foto-existente"

    atualizado = service.atualizar(
        usuario,
        UsuarioUpdate(nome="Maria Silva"),
    )

    assert atualizado.foto == "foto-existente"


def test_foto_pode_ser_removida_com_valor_nulo():
    repositorio = RepositorioUsuariosEmMemoria()
    service = criar_service(repositorio)

    usuario = cadastrar_usuario(service)
    usuario.foto = "foto-existente"

    atualizado = service.atualizar(
        usuario,
        UsuarioUpdate(foto=None),
    )

    assert atualizado.foto is None


def test_excluir_usuario():
    repositorio = RepositorioUsuariosEmMemoria()
    service = criar_service(repositorio)

    usuario = cadastrar_usuario(service)

    service.excluir(usuario)

    assert repositorio.buscar_por_email(
        "maria@example.com"
    ) is None