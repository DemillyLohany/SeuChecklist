'use client';

import { useState } from 'react';

import {
  usePomodoro,
} from '../components/PomodoroProvider';

import styles from './pomodoro.module.css';

export default function Pomodoro() {
  const [configurando, setConfigurando] = useState(false);

  const {
    modo,
    tempos,
    segundos,
    fim,
    aviso,
    setAviso,
    somAtivo,
    setSomAtivo,
    mensagemAtiva,
    setMensagemAtiva,
    alarmeAtivo,
    restaurado,
    prepararSom,
    escolherModo,
    alternar,
    reiniciar,
    atualizarTempo,
  } = usePomodoro();

  const minutos = String(
    Math.floor(segundos / 60)
  ).padStart(2, '0');

  const segundosFormatados = String(
    segundos % 60
  ).padStart(2, '0');

  return (
    <section
      className={styles.pomodoro}
      aria-labelledby="titulo-pomodoro"
    >
      <div className={styles.controles}>
        <div
          className={styles.modos}
          role="group"
          aria-label="Escolher período"
        >
          <button
            type="button"
            aria-pressed={modo === 'foco'}
            onClick={() => escolherModo('foco')}
            disabled={!restaurado || alarmeAtivo}
          >
            Foco
          </button>

          <button
            type="button"
            aria-pressed={modo === 'pausa'}
            onClick={() => escolherModo('pausa')}
            disabled={!restaurado || alarmeAtivo}
          >
            Pausa
          </button>
        </div>

        <div className={styles.quadroRelogio}>
          <div
            className={styles.relogio}
            role="timer"
            aria-label={`Tempo restante: ${minutos} minutos e ${segundosFormatados} segundos`}
          >
            {minutos}:{segundosFormatados}
          </div>

          <div className={styles.acoes}>
            <button
              type="button"
              onClick={alternar}
              disabled={!restaurado || alarmeAtivo}
              aria-label={
                fim !== null ? 'Pausar' : 'Iniciar'
              }
            >
              {fim !== null ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect
                    x="7"
                    y="5"
                    width="4"
                    height="14"
                    rx="1"
                  />
                  <rect
                    x="13"
                    y="5"
                    width="4"
                    height="14"
                    rx="1"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5.5v13L19 12z" />
                </svg>
              )}
            </button>

            <button
              type="button"
              onClick={reiniciar}
              disabled={!restaurado || alarmeAtivo}
              aria-label="Reiniciar"
            >
              ↺
            </button>
          </div>
        </div>

        <p
          className={styles.aviso}
          role="status"
          aria-live="polite"
        >
          {aviso}
        </p>
      </div>

      <div className={styles.informacoes}>
        <div className={styles.cabecalho}>
          <h2 id="titulo-pomodoro">
            Pomodoro
          </h2>

          <img
            src="/imagens/símbolo_pomodoro.png"
            alt=""
            className={styles.simbolo}
          />
        </div>

        <div className={styles.tempos}>
          <div>
            <strong>{tempos.foco}:00</strong>
            <span>Tempo de foco</span>
          </div>

          <div>
            <strong>{tempos.pausa}:00</strong>
            <span>Tempo de descanso</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            setConfigurando((atual) => !atual)
          }
          aria-expanded={configurando}
          aria-controls="configuracoes-pomodoro"
          style={{
            marginTop: 14,
            border: '1px solid #b88ab5',
            borderRadius: 8,
            padding: '6px 10px',
            background: '#fff',
            color: '#45213a',
            font: 'inherit',
            fontSize: '0.75rem',
            cursor: 'pointer',
          }}
        >
          {configurando ? 'Fechar ajustes' : 'Ajustar'}
        </button>

        {configurando && (
          <div
            id="configuracoes-pomodoro"
            style={{
              display: 'grid',
              gap: 8,
              marginTop: 10,
              fontSize: '0.75rem',
            }}
          >
            <label>
              Foco (minutos)

              <input
                type="number"
                min="1"
                max="180"
                value={tempos.foco}
                disabled={!restaurado || alarmeAtivo}
                onChange={(evento) =>
                  atualizarTempo(
                    'foco',
                    evento.target.value
                  )
                }
                style={{
                  width: '100%',
                  marginTop: 3,
                  padding: 5,
                  border: '1px solid #b88ab5',
                  borderRadius: 6,
                  font: 'inherit',
                }}
              />
            </label>

            <label>
              Pausa (minutos)

              <input
                type="number"
                min="1"
                max="180"
                value={tempos.pausa}
                disabled={!restaurado || alarmeAtivo}
                onChange={(evento) =>
                  atualizarTempo(
                    'pausa',
                    evento.target.value
                  )
                }
                style={{
                  width: '100%',
                  marginTop: 3,
                  padding: 5,
                  border: '1px solid #b88ab5',
                  borderRadius: 6,
                  font: 'inherit',
                }}
              />
            </label>

            <label>
              <input
                type="checkbox"
                checked={mensagemAtiva}
                disabled={!restaurado}
                onChange={(evento) => {
                  setMensagemAtiva(evento.target.checked);

                  if (!evento.target.checked) {
                    setAviso('');
                  }
                }}
              />{' '}
              Mostrar mensagem
            </label>

            <label>
              <input
                type="checkbox"
                checked={somAtivo}
                disabled={!restaurado || alarmeAtivo}
                onChange={(evento) => {
                  setSomAtivo(evento.target.checked);

                  if (evento.target.checked) {
                    prepararSom();
                  }
                }}
              />{' '}
              Tocar som
            </label>

            <small>
              Alterar o tempo do período atual reinicia
              o relógio.
            </small>
          </div>
        )}
      </div>
    </section>
  );
}