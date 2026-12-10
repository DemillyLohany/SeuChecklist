'use client';

import { useEffect, useState } from 'react';
import styles from './pomodoro.module.css';

const tempos = {
  foco: 25 * 60,
  pausa: 5 * 60,
};

export default function Pomodoro() {
  const [modo, setModo] = useState('foco');
  const [segundos, setSegundos] = useState(tempos.foco);
  const [fim, setFim] = useState(null);
  const [aviso, setAviso] = useState('');

  useEffect(() => {
    if (fim === null) return undefined;

    function atualizar() {
      const restante = Math.max(
        0,
        Math.ceil((fim - Date.now()) / 1000)
      );

      setSegundos(restante);

      if (restante === 0) {
        setFim(null);
        setAviso('Tempo encerrado. Escolha o próximo período.');
      }
    }

    atualizar();

    const intervalo = window.setInterval(atualizar, 250);

    return () => window.clearInterval(intervalo);
  }, [fim]);

  function escolherModo(novoModo) {
    setFim(null);
    setModo(novoModo);
    setSegundos(tempos[novoModo]);
    setAviso('');
  }

  function alternar() {
    if (fim !== null) {
      setSegundos(
        Math.max(0, Math.ceil((fim - Date.now()) / 1000))
      );

      setFim(null);
    } else {
      const restante = segundos || tempos[modo];

      setSegundos(restante);
      setAviso('');
      setFim(Date.now() + restante * 1000);
    }
  }

  function reiniciar() {
    setFim(null);
    setSegundos(tempos[modo]);
    setAviso('');
  }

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
          >
            Foco
          </button>

          <button
            type="button"
            aria-pressed={modo === 'pausa'}
            onClick={() => escolherModo('pausa')}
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
              aria-label={fim !== null ? 'Pausar' : 'Iniciar'}
            >
              {fim !== null ? (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="7" y="5" width="4" height="14" rx="1" />
                  <rect x="13" y="5" width="4" height="14" rx="1" />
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
              aria-label="Reiniciar"
            >
              ↺
            </button>
          </div>
        </div>

        <p className={styles.aviso} aria-live="polite">
          {aviso}
        </p>
      </div>

      <div className={styles.informacoes}>
        <div className={styles.cabecalho}>
          <h2 id="titulo-pomodoro">Pomodoro</h2>

          <img
            src="/imagens/símbolo_pomodoro.png"
            alt=""
            className={styles.simbolo}
          />
        </div>

        <div className={styles.tempos}>
          <div>
            <strong>25:00</strong>
            <span>Tempo de foco</span>
          </div>

          <div>
            <strong>5:00</strong>
            <span>Tempo de descanso</span>
          </div>
        </div>
      </div>
    </section>
  );
}