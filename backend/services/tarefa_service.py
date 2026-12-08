from collections import Counter
from datetime import date, datetime, time, timedelta, timezone

from models.tarefa_model import (
    PrioridadeTarefa,
    StatusTarefa,
    Tarefas,
)
from repositories.tarefa_repository import TarefaRepository
from schemas.tarefa_schema import (
    ConcluidasPorDia,
    TarefasCria,
    TarefasUpdate,
)


FUSO_HORARIO = timezone(timedelta(hours=-3))
MAX_DIAS_GRAFICO = 30


class UsuarioInvalidoError(Exception):
    pass


class TarefaNaoEncontradaError(Exception):
    pass


class TarefaSemPermissaoError(Exception):
    pass


class PeriodoInvalido(Exception):
    pass


class TarefaService:
    """Concentra as regras de negócio e os casos de uso de tarefas."""

    @staticmethod
    def _local_para_utc(data: datetime) -> datetime:
        data_local = data.replace(tzinfo=FUSO_HORARIO)
        return data_local.astimezone(timezone.utc)

    @staticmethod
    def _utc_para_dia_local(data: datetime) -> date:
        if data.tzinfo is None:
            data = data.replace(tzinfo=timezone.utc)

        return data.astimezone(FUSO_HORARIO).date()

    @staticmethod
    def _aplicar_prioridade_atrasada(tarefa: Tarefas) -> bool:
        """Retorna True quando a prioridade foi alterada."""
        hoje = datetime.now(FUSO_HORARIO).date()

        esta_atrasada = (
            tarefa.status != StatusTarefa.concluida
            and tarefa.data_entrega is not None
            and tarefa.data_entrega < hoje
        )

        if (
            esta_atrasada
            and tarefa.prioridade != PrioridadeTarefa.alta.value
        ):
            tarefa.prioridade = PrioridadeTarefa.alta.value
            return True

        return False

    def __init__(self, repository: TarefaRepository):
        self.repository = repository

    def criar(
        self,
        dados: TarefasCria,
        usuario_id: int | None,
    ) -> Tarefas:
        if usuario_id is None:
            raise UsuarioInvalidoError("Usuário inválido")

        nova_tarefa = Tarefas(
            titulo=dados.titulo,
            descricao=dados.descricao,
            prioridade=dados.prioridade.value,
            data_entrega=dados.data_entrega,
            usuario_id=usuario_id,
        )

        self._aplicar_prioridade_atrasada(nova_tarefa)

        return self.repository.criar(nova_tarefa)

    def listar(self, usuario_id: int | None) -> list[Tarefas]:
        if usuario_id is None:
            raise UsuarioInvalidoError("Usuário inválido")

        tarefas = self.repository.listar_por_usuario(usuario_id)

        for indice, tarefa in enumerate(tarefas):
            if self._aplicar_prioridade_atrasada(tarefa):
                tarefas[indice] = self.repository.salvar(tarefa)

        return tarefas

    def concluidas_por_dia(
        self,
        usuario_id: int | None,
        inicio: date | None = None,
        fim: date | None = None,
    ) -> list[ConcluidasPorDia]:
        if usuario_id is None:
            raise UsuarioInvalidoError("Usuário inválido")

        fim = fim or datetime.now(FUSO_HORARIO).date()
        inicio = inicio or fim - timedelta(days=6)

        if inicio > fim:
            raise PeriodoInvalido(
                "A data inicial não pode ser depois da final"
            )

        if (fim - inicio).days + 1 > MAX_DIAS_GRAFICO:
            raise PeriodoInvalido(
                f"O período máximo é de {MAX_DIAS_GRAFICO} dias"
            )

        desde = self._local_para_utc(
            datetime.combine(inicio, time.min)
        )

        ate = self._local_para_utc(
            datetime.combine(fim + timedelta(days=1), time.min)
        )

        datas = self.repository.listar_datas_conclusao(
            usuario_id,
            desde,
            ate,
        )

        contagem = Counter(
            self._utc_para_dia_local(data) for data in datas
        )

        resultado = []
        dia = inicio

        while dia <= fim:
            resultado.append(
                ConcluidasPorDia(
                    dia=dia,
                    total_concluidas=contagem.get(dia, 0),
                )
            )
            dia += timedelta(days=1)

        return resultado

    def gerar_dashboard(self, usuario_id: int | None) -> dict:
        tarefas = self.listar(usuario_id)
        hoje = datetime.now(FUSO_HORARIO).date()
        total = len(tarefas)

        concluidas = [
            tarefa
            for tarefa in tarefas
            if tarefa.status == StatusTarefa.concluida
        ]

        pendentes = [
            tarefa
            for tarefa in tarefas
            if tarefa.status == StatusTarefa.pendente
        ]

        em_andamento = [
            tarefa
            for tarefa in tarefas
            if tarefa.status == StatusTarefa.em_andamento
        ]

        atrasadas = [
            tarefa
            for tarefa in tarefas
            if (
                tarefa.data_entrega is not None
                and tarefa.data_entrega < hoje
                and tarefa.status != StatusTarefa.concluida
            )
        ]

        taxa_conclusao = (
            round(len(concluidas) / total * 100, 2)
            if total > 0
            else 0
        )

        concluidas_por_dia = self.concluidas_por_dia(usuario_id)

        return {
            "total": total,
            "concluidas": len(concluidas),
            "pendentes": len(pendentes),
            "em_andamento": len(em_andamento),
            "atrasadas": len(atrasadas),
            "taxa_conclusao": taxa_conclusao,
            "concluidas_por_dia": [
                {
                    "dia": item.dia.isoformat(),
                    "total_concluidas": item.total_concluidas,
                }
                for item in concluidas_por_dia
            ],
        }

    def buscar_do_usuario(
        self,
        tarefa_id: int,
        usuario_id: int | None,
    ) -> Tarefas:
        tarefa = self._buscar(tarefa_id)
        self._verificar_dono(tarefa, usuario_id)

        if self._aplicar_prioridade_atrasada(tarefa):
            tarefa = self.repository.salvar(tarefa)

        return tarefa

    def atualizar(
        self,
        tarefa_id: int,
        dados: TarefasUpdate,
        usuario_id: int | None,
    ) -> Tarefas:
        tarefa = self.buscar_do_usuario(tarefa_id, usuario_id)
        dados_atualizar = dados.model_dump(exclude_unset=True)

        # Título, status e prioridade não podem ser removidos.
        for campo in ("titulo", "status", "prioridade"):
            if campo in dados_atualizar and dados_atualizar[campo] is None:
                del dados_atualizar[campo]

        for campo, valor in dados_atualizar.items():
            if campo == "prioridade" and isinstance(
                valor,
                PrioridadeTarefa,
            ):
                valor = valor.value

            setattr(tarefa, campo, valor)

        if "status" in dados_atualizar:
            if dados_atualizar["status"] == StatusTarefa.concluida:
                if tarefa.data_entrega_real is None:
                    tarefa.data_entrega_real = datetime.now(timezone.utc)
            else:
                tarefa.data_entrega_real = None

        self._aplicar_prioridade_atrasada(tarefa)

        return self.repository.salvar(tarefa)

    def excluir(
        self,
        tarefa_id: int,
        usuario_id: int | None,
    ) -> None:
        tarefa = self.buscar_do_usuario(tarefa_id, usuario_id)
        self.repository.excluir(tarefa)

    def _buscar(self, tarefa_id: int) -> Tarefas:
        tarefa = self.repository.buscar_por_id(tarefa_id)

        if tarefa is None:
            raise TarefaNaoEncontradaError("Tarefa não encontrada")

        return tarefa

    @staticmethod
    def _verificar_dono(
        tarefa: Tarefas,
        usuario_id: int | None,
    ) -> None:
        if usuario_id is None or tarefa.usuario_id != usuario_id:
            raise TarefaSemPermissaoError("Sem permissão")