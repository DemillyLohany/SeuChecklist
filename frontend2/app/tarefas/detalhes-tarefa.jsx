'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './tarefas.module.css';

function formatarData(valor) {
  if (!valor) return 'Não informada';

  const [ano, mes, dia] = String(valor).slice(0, 10).split('-');

  return ano && mes && dia
    ? `${dia}/${mes}/${ano}`
    : 'Data inválida';
}

function formatarDataHora(valor) {
  if (!valor) return 'Não informada';

  //o backend grava datas e horas em UTC. Se não vier fuso, considera UTC.
  const texto = String(valor);
  const comFuso = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(texto)
    ? texto
    : `${texto}Z`;

  const data = new Date(comFuso);

  if (Number.isNaN(data.getTime())) return 'Data inválida';

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(data);
}

export default function DetalhesTarefa({
  tarefa,
  aoFechar,
  aoEditar,
  aoExcluir,
}) {
  const dialogo = useRef(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState('');

  async function excluir() {
    if (excluindo) return;

    setErro('');
    setExcluindo(true);

    try {
      const resultado = await aoExcluir();

      if (resultado === 'excluida') {
        aoFechar();
      } else if (resultado === 'erro') {
        setErro('Não foi possível excluir a tarefa. Tente novamente.');
      }
    } catch {
      setErro('Não foi possível excluir a tarefa. Tente novamente.');
    } finally {
      setExcluindo(false);
    }
  }

  useEffect(() => {
    const elemento = dialogo.current;
    const focoAnterior = document.activeElement;

    if (elemento && !elemento.open) {
      elemento.showModal();
    }

    return () => {
      if (elemento?.open) {
        elemento.close();
      }

      if (
        focoAnterior instanceof HTMLElement &&
        focoAnterior.isConnected
      ) {
        focoAnterior.focus();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogo}
      className={`${styles.caixaModal} ${styles.detalhesDialogo}`}
      aria-labelledby="titulo-detalhes-tarefa"
      onCancel={(evento) => {
        evento.preventDefault();
        aoFechar();
      }}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) {
          aoFechar();
        }
      }}
    >
      <header className={styles.modalCabecalho}>
        <div>
          <span className={styles.modalRotulo}>
            Minha atividade
          </span>

          <h2 id="titulo-detalhes-tarefa">
            Detalhes da tarefa
          </h2>
        </div>

        <button
          type="button"
          className={styles.botaoFecharModal}
          onClick={aoFechar}
          aria-label="Fechar detalhes"
          autoFocus
        >
          ×
        </button>
      </header>

      <form
        className={styles.formularioTarefa}
        onSubmit={(evento) => evento.preventDefault()}
      >
        <label htmlFor="detalhe-titulo">
          Tarefa
        </label>

        <input
          id="detalhe-titulo"
          value={tarefa.titulo ?? ''}
          readOnly
        />

        <label htmlFor="detalhe-descricao">
          Descrição
        </label>

        <textarea
          id="detalhe-descricao"
          rows={3}
          value={tarefa.descricao || 'Sem descrição'}
          readOnly
        />

        <div className={styles.gradeFormulario}>
          <label htmlFor="detalhe-prioridade">
            Prioridade

            <input
              id="detalhe-prioridade"
              value={tarefa.prioridade || 'Não informada'}
              readOnly
            />
          </label>

          <label htmlFor="detalhe-status">
            Status

            <input
              id="detalhe-status"
              value={tarefa.status || 'Não informado'}
              readOnly
            />
          </label>

          <label htmlFor="detalhe-prazo">
            Prazo

            <input
              id="detalhe-prazo"
              value={formatarData(tarefa.data_entrega)}
              readOnly
            />
          </label>

          <label htmlFor="detalhe-criacao">
            Criada em

            <input
              id="detalhe-criacao"
              value={formatarDataHora(tarefa.criado_em)}
              readOnly
            />
          </label>

          <label htmlFor="detalhe-conclusao">
            Concluída em

            <input
              id="detalhe-conclusao"
              value={formatarDataHora(tarefa.data_entrega_real)}
              readOnly
            />
          </label>
        </div>

        <p className={styles.detalhesFuso}>
          Datas e horários de criação e conclusão: horário de Brasília.
        </p>

        {erro && (
          <p className={styles.mensagemErro} role="alert">
            {erro}
          </p>
        )}

        <div className={styles.acoesDetalhes}>
          <button
            type="button"
            className={styles.botaoDetalheEditar}
            onClick={aoEditar}
            disabled={excluindo}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16z" />
              <path d="m13.8 6.2 4 4" />
            </svg>

            Editar
          </button>

          <button
            type="button"
            className={styles.botaoDetalheExcluir}
            onClick={excluir}
            disabled={excluindo}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h16" />
              <path d="M9 7V4h6v3" />
              <path d="M6 7l1 13h10l1-13" />
            </svg>

            {excluindo ? 'Excluindo…' : 'Excluir'}
          </button>
        </div>
      </form>
    </dialog>
  );
}