'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './pomodoro.module.css';

const TEMPOS_INICIAIS = {
  foco: 25,
  pausa: 5,
};

export default function Pomodoro() {
  const [modo, setModo] = useState('foco');
  const [tempos, setTempos] = useState(TEMPOS_INICIAIS);
  const [segundos, setSegundos] = useState(
    TEMPOS_INICIAIS.foco * 60
  );
  const [fim, setFim] = useState(null);
  const [aviso, setAviso] = useState('');
  const [somAtivo, setSomAtivo] = useState(true);
  const [mensagemAtiva, setMensagemAtiva] = useState(true);
  const [configurando, setConfigurando] = useState(false);

  const audioRef = useRef(null);
  const terminouRef = useRef(false);

  function prepararSom() {
    try {
      const AudioContexto =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContexto) return;

      if (!audioRef.current) {
        audioRef.current = new AudioContexto();
      }

      if (audioRef.current.state === 'suspended') {
        audioRef.current.resume().catch(() => {});
      }
    } catch {
    }
  }

  function tocarSom() {
    try {
      const audio = audioRef.current;

      if (!audio || audio.state !== 'running') return;

      const inicio = audio.currentTime;

      [0, 0.35].forEach((atraso) => {
        const oscilador = audio.createOscillator();
        const volume = audio.createGain();

        oscilador.type = 'sine';
        oscilador.frequency.value = 660;

        volume.gain.setValueAtTime(
          0.0001,
          inicio + atraso
        );

        volume.gain.exponentialRampToValueAtTime(
          0.18,
          inicio + atraso + 0.03
        );

        volume.gain.exponentialRampToValueAtTime(
          0.0001,
          inicio + atraso + 0.25
        );

        oscilador.connect(volume);
        volume.connect(audio.destination);

        oscilador.start(inicio + atraso);
        oscilador.stop(inicio + atraso + 0.26);
      });
    } catch {
    }
  }

  useEffect(() => {
    if (fim === null) return undefined;

    function atualizar() {
      const restante = Math.max(
        0,
        Math.ceil((fim - Date.now()) / 1000)
      );

      setSegundos(restante);

      if (restante === 0 && !terminouRef.current) {
        terminouRef.current = true;
        setFim(null);

        if (mensagemAtiva) {
          setAviso(
            modo === 'foco'
              ? 'O tempo de foco terminou. Você pode começar uma pausa.'
              : 'O tempo de pausa terminou. Você pode voltar ao foco.'
          );
        }

        if (somAtivo) {
          tocarSom();
        }
      }
    }

    atualizar();

    const intervalo = window.setInterval(
      atualizar,
      250
    );

    return () => window.clearInterval(intervalo);
  }, [fim, modo, mensagemAtiva, somAtivo]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.close().catch(() => {});
      }
    };
  }, []);

  function escolherModo(novoModo) {
    setFim(null);
    setModo(novoModo);
    setSegundos(tempos[novoModo] * 60);
    setAviso('');
    terminouRef.current = false;
  }

  function alternar() {
    if (fim !== null) {
      setSegundos(
        Math.max(
          0,
          Math.ceil((fim - Date.now()) / 1000)
        )
      );

      setFim(null);
    } else {
      prepararSom();

      const restante =
        segundos || tempos[modo] * 60;

      terminouRef.current = false;
      setSegundos(restante);
      setAviso('');
      setFim(Date.now() + restante * 1000);
    }
  }

  function reiniciar() {
    setFim(null);
    setSegundos(tempos[modo] * 60);
    setAviso('');
    terminouRef.current = false;
  }

  function atualizarTempo(tipo, valor) {
    const minutos = Number(valor);

    if (
      !Number.isInteger(minutos) ||
      minutos < 1 ||
      minutos > 180
    ) {
      return;
    }

    setTempos((atual) => ({
      ...atual,
      [tipo]: minutos,
    }));

    if (tipo === modo) {
      setFim(null);
      setSegundos(minutos * 60);
      setAviso('');
      terminouRef.current = false;
    }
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