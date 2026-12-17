'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

const PomodoroContext = createContext(null);

const CHAVE_SESSAO = 'seuchecklist-pomodoro';

const TEMPOS_INICIAIS = {
  foco: 25,
  pausa: 5,
};

function minutosValidos(valor) {
  return (
    Number.isInteger(valor) &&
    valor >= 1 &&
    valor <= 180
  );
}

export function PomodoroProvider({ children }) {
  const [modo, setModo] = useState('foco');
  const [tempos, setTempos] = useState(TEMPOS_INICIAIS);
  const [segundos, setSegundos] = useState(
    TEMPOS_INICIAIS.foco * 60
  );
  const [fim, setFim] = useState(null);

  const [aviso, setAviso] = useState('');
  const [somAtivo, setSomAtivo] = useState(true);
  const [mensagemAtiva, setMensagemAtiva] = useState(true);

  const [alarmeAtivo, setAlarmeAtivo] = useState(false);
  const [alarmeSonoro, setAlarmeSonoro] = useState(false);

  const [restaurado, setRestaurado] = useState(false);
  const audioRef = useRef(null);

  /*
   * Restaura a sessão da mesma aba após uma atualização.
   * O horário de término é usado para recalcular o tempo restante.
   */
  useEffect(() => {
    let ativo = true;

    queueMicrotask(() => {
      if (!ativo) return;

      try {
        const salvo = window.sessionStorage.getItem(CHAVE_SESSAO);

        if (salvo) {
          const dados = JSON.parse(salvo);

          const foco = Number(dados?.tempos?.foco);
          const pausa = Number(dados?.tempos?.pausa);

          const temposRestaurados =
            minutosValidos(foco) && minutosValidos(pausa)
              ? { foco, pausa }
              : TEMPOS_INICIAIS;

          const modoRestaurado =
            dados?.modo === 'pausa' ? 'pausa' : 'foco';

          const segundosRestaurados = Number(dados?.segundos);

          const fimRestaurado =
            typeof dados?.fim === 'number' &&
            Number.isFinite(dados.fim)
              ? dados.fim
              : null;

          setTempos(temposRestaurados);
          setModo(modoRestaurado);

          setSegundos(
            Number.isFinite(segundosRestaurados) &&
              segundosRestaurados >= 0
              ? Math.floor(segundosRestaurados)
              : temposRestaurados[modoRestaurado] * 60
          );

          setFim(fimRestaurado);

          setSomAtivo(
            typeof dados?.somAtivo === 'boolean'
              ? dados.somAtivo
              : true
          );

          setMensagemAtiva(
            typeof dados?.mensagemAtiva === 'boolean'
              ? dados.mensagemAtiva
              : true
          );

          setAviso(
            typeof dados?.aviso === 'string'
              ? dados.aviso
              : ''
          );

          setAlarmeAtivo(dados?.alarmeAtivo === true);
          setAlarmeSonoro(dados?.alarmeSonoro === true);
        }
      } catch (erro) {
        console.error(
          'Não foi possível restaurar o Pomodoro:',
          erro
        );
      } finally {
        if (ativo) {
          setRestaurado(true);
        }
      }
    });

    return () => {
      ativo = false;
    };
  }, []);

  /*
   * sessionStorage mantém o estado nesta aba sem misturar
   * automaticamente temporizadores de abas diferentes.
   */
  useEffect(() => {
    if (!restaurado) return;

    try {
      window.sessionStorage.setItem(
        CHAVE_SESSAO,
        JSON.stringify({
          modo,
          tempos,
          segundos,
          fim,
          aviso,
          somAtivo,
          mensagemAtiva,
          alarmeAtivo,
          alarmeSonoro,
        })
      );
    } catch (erro) {
      console.error(
        'Não foi possível salvar o estado do Pomodoro:',
        erro
      );
    }
  }, [
    restaurado,
    modo,
    tempos,
    segundos,
    fim,
    aviso,
    somAtivo,
    mensagemAtiva,
    alarmeAtivo,
    alarmeSonoro,
  ]);

  /*
   * O contexto de áudio deve ser preparado durante uma interação
   * da pessoa com a página, devido às regras do navegador.
   */
  function prepararSom() {
    try {
      const AudioContexto =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContexto) return;

      if (!audioRef.current) {
        audioRef.current = new AudioContexto();
      }

      if (audioRef.current.state === 'suspended') {
        audioRef.current.resume().catch((erro) => {
          console.error(
            'Não foi possível ativar o som:',
            erro
          );
        });
      }
    } catch (erro) {
      console.error(
        'Não foi possível preparar o som:',
        erro
      );
    }
  }

  function tocarSequencia() {
    try {
      const audio = audioRef.current;

      if (!audio || audio.state !== 'running') {
        return;
      }

      const inicio = audio.currentTime;

      [0, 0.35, 0.7].forEach((atraso) => {
        const oscilador = audio.createOscillator();
        const volume = audio.createGain();

        oscilador.type = 'sine';
        oscilador.frequency.value = 660;

        volume.gain.setValueAtTime(
          0.0001,
          inicio + atraso
        );

        volume.gain.exponentialRampToValueAtTime(
          0.3,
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

        oscilador.onended = () => {
          oscilador.disconnect();
          volume.disconnect();
        };
      });
    } catch (erro) {
      console.error(
        'Não foi possível tocar o alerta:',
        erro
      );
    }
  }

  /*
   * O tempo restante é calculado a partir do horário de término.
   * Isso evita que o relógio dependa de cada intervalo executado.
   */
  useEffect(() => {
    if (!restaurado || fim === null) {
      return undefined;
    }

    function atualizar() {
      const restante = Math.max(
        0,
        Math.ceil((fim - Date.now()) / 1000)
      );

      setSegundos(restante);

      if (restante === 0) {
        setFim(null);
        setAlarmeAtivo(true);
        setAlarmeSonoro(somAtivo);

        if (mensagemAtiva) {
          setAviso(
            modo === 'foco'
              ? 'O tempo de foco terminou. Você pode começar uma pausa.'
              : 'O tempo de pausa terminou. Você pode voltar ao foco.'
          );
        } else {
          setAviso('');
        }
      }
    }

    atualizar();

    const intervalo = window.setInterval(
      atualizar,
      250
    );

    function aoVoltarParaAba() {
      atualizar();
    }

    window.addEventListener('focus', aoVoltarParaAba);

    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener('focus', aoVoltarParaAba);
    };
  }, [
    restaurado,
    fim,
    modo,
    mensagemAtiva,
    somAtivo,
  ]);

  /*
   * Enquanto o alerta estiver ativo, a sequência é repetida.
   * Ela só é encerrada ao desativar o alerta.
   */
  useEffect(() => {
    if (!alarmeAtivo || !alarmeSonoro) {
      return undefined;
    }

    tocarSequencia();

    const intervalo = window.setInterval(
      tocarSequencia,
      1200
    );

    return () => {
      window.clearInterval(intervalo);
    };
  }, [alarmeAtivo, alarmeSonoro]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.close().catch(() => {});
      }
    };
  }, []);

  function desativarAlarme() {
    setAlarmeAtivo(false);
    setAlarmeSonoro(false);
    setAviso('');
  }

  function escolherModo(novoModo) {
    if (alarmeAtivo) return;

    if (
      novoModo !== 'foco' &&
      novoModo !== 'pausa'
    ) {
      return;
    }

    setFim(null);
    setModo(novoModo);
    setSegundos(tempos[novoModo] * 60);
    setAviso('');
  }

  function alternar() {
    if (alarmeAtivo || !restaurado) return;

    if (fim !== null) {
      setSegundos(
        Math.max(
          0,
          Math.ceil((fim - Date.now()) / 1000)
        )
      );

      setFim(null);
      return;
    }

    prepararSom();

    const restante =
      segundos || tempos[modo] * 60;

    setSegundos(restante);
    setAviso('');
    setFim(Date.now() + restante * 1000);
  }

  function reiniciar() {
    if (alarmeAtivo) return;

    setFim(null);
    setSegundos(tempos[modo] * 60);
    setAviso('');
  }

  function atualizarTempo(tipo, valor) {
    if (alarmeAtivo) return;

    if (tipo !== 'foco' && tipo !== 'pausa') {
      return;
    }

    const minutos = Number(valor);

    if (!minutosValidos(minutos)) {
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
    }
  }

  const valor = {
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
    desativarAlarme,
  };

  return (
    <PomodoroContext.Provider value={valor}>
      {children}

      {alarmeAtivo && (
        <div
          role="alert"
          aria-live="assertive"
          style={{
            position: 'fixed',
            right: 16,
            bottom: 16,
            zIndex: 9999,
            width: 'min(360px, calc(100vw - 32px))',
            padding: 18,
            border: '2px solid #bb98b8',
            borderRadius: 14,
            background: '#ffffff',
            color: '#45213a',
            boxShadow: '0 8px 25px rgba(0, 0, 0, 0.2)',
          }}
        >
          <strong>
            {modo === 'foco'
              ? 'O tempo de foco terminou.'
              : 'O tempo de pausa terminou.'}
          </strong>

          <p style={{ margin: '8px 0 14px' }}>
            Desative o alerta para continuar.
          </p>

          {alarmeSonoro && (
            <button
              type="button"
              onClick={prepararSom}
              style={{
                marginRight: 8,
                marginBottom: 8,
                padding: '8px 12px',
                border: '1px solid #70446b',
                borderRadius: 8,
                background: '#ffffff',
                color: '#45213a',
                cursor: 'pointer',
              }}
            >
              Ativar som
            </button>
          )}

          <button
            type="button"
            onClick={desativarAlarme}
            style={{
              padding: '8px 12px',
              border: 0,
              borderRadius: 8,
              background: '#70446b',
              color: '#ffffff',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Desativar alerta
          </button>
        </div>
      )}
    </PomodoroContext.Provider>
  );
}

export function usePomodoro() {
  const contexto = useContext(PomodoroContext);

  if (!contexto) {
    throw new Error(
      'usePomodoro deve ser usado dentro de PomodoroProvider.'
    );
  }

  return contexto;
}