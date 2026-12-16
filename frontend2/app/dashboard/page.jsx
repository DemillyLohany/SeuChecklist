'use client';

import { useState, useEffect } from 'react';

import styles from './dashboard.module.css';
import Sidebar from '../components/Sidebar';
import Grafico from '../components/Grafico'

const enderecoApi =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function Dashboard() {
  const [usuario, setUsuario] = useState(null);
  const [dados, setDados] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mensagem, setMensagem] = useState('');
  // const [token, setToken] = useState(undefined);
  const [token, setToken] = useState(null);

  useEffect(() => {
    setToken(localStorage.getItem('access_token'));
  }, []);

  async function carregarDashboard() {
    // const token = localStorage.getItem('access_token')
    const tokenSalvo = localStorage.getItem('access_token');
    setToken(tokenSalvo);
    setLoading(true);
    setMensagem('');
    setDados(null);

    if (!tokenSalvo) {
      setMensagem('Faça login novamente, a sua sessão expirou!');
      setLoading(false);
      return;
    }

    try {
      const respostaPerfil = await fetch(
        `${enderecoApi}/usuarios/me`,
        {
          headers: {
            Authorization: `Bearer ${tokenSalvo}`,
            Accept: 'application/json',
          },
        }
      );

      if (respostaPerfil.ok) {
        const dadosPerfil = await respostaPerfil.json();
        setUsuario(dadosPerfil);
      }

      const response = await fetch(
        `${enderecoApi}/tarefas/dashboard`,
        {
          headers: {
            Authorization: `Bearer ${tokenSalvo}`,
            Accept: 'application/json',
          },
        }
      );

      const resultado = await response.json().catch(() => null);

      if (!response.ok) {
        setMensagem('Não foi possível carregar o Dashboard.');
        return;
      }

      const camposNumericos = [
        'total',
        'concluidas',
        'taxa_conclusao',
        'pendentes',
      ];

      const dadosValidos =
        resultado &&
        camposNumericos.every(
          (campo) =>
            typeof resultado[campo] === 'number' &&
            Number.isFinite(resultado[campo])
        );

      if (!dadosValidos) {
        setMensagem('Não foi possível carregar o Dashboard.');
        return;
      }

      setDados(resultado);
    } catch {
      setMensagem('Não foi possível conectar ao servidor.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregarDashboard();
  }, []);

  return (
    <div className={styles.wrapper}>
      <Sidebar foto={usuario?.foto} />

      <div className={styles.conteudo}>
        <main className={styles.page}>
          <header className={styles.cabecalhoPagina}>
            <p className={styles.rotuloPagina}>
              Dashboard &amp; Relatório
            </p>

            <h1>Olá, {usuario?.nome || 'usuário'}!</h1>

            <p className={styles.descricaoPagina}>
              Acompanhe seu desempenho e sua produtividade.
            </p>
          </header>

          {loading ? (
            <p className={styles.avisoDashboard} role="status">
              Carregando...
            </p>
          ) : mensagem ? (
            <p className={styles.erroDashboard} role="alert">
              {mensagem}
            </p>
          ) : dados ? (
            <>
              <div className={styles.resumo}>
                <div className={styles.tituloresumo}>
                  <h3>Resumo Geral</h3>
                </div>

                <div className={styles.topicosresumo}>
                  <div
                    className={`${styles.topicoresumo} ${styles.tarefascriadas}`}
                  >
                    <div className={styles.imagemresumo}>
                      <img
                        src="/imagens/tarefascriadas.png"
                        alt="Tarefas criadas"
                      />
                    </div>

                    <div className={styles.textosresumo}>
                      <h3>{dados.total}</h3>
                      <p>Tarefas criadas</p>
                    </div>
                  </div>

                  <div
                    className={`${styles.topicoresumo} ${styles.tarefasconcluidas}`}
                  >
                    <div className={styles.imagemresumo}>
                      <img
                        src="/imagens/tarefasconcluidas.png"
                        alt="Ícone de tarefas concluidas"
                      />
                    </div>

                    <div className={styles.textosresumo}>
                      <h3>{dados.concluidas}</h3>
                      <p>Tarefas concluidas</p>
                    </div>
                  </div>

                  <div
                    className={`${styles.topicoresumo} ${styles.taxadeconclusao}`}
                  >
                    <div className={styles.imagemresumo}>
                      <img
                        src="/imagens/taxaconcluidas.png"
                        alt="Ícone de taxa de conclusão"
                      />
                    </div>

                    <div className={styles.textosresumo}>
                      <h3>{dados.taxa_conclusao}%</h3>
                      <p>Taxa de conclusão</p>
                    </div>
                  </div>

                  <div
                    className={`${styles.topicoresumo} ${styles.tarefaspendentes}`}
                  >
                    <div className={styles.imagemresumo}>
                      <img
                        src="/imagens/tarefaspendentes.png"
                        alt="Ícone de tarefas pendentes"
                      />
                    </div>

                    <div className={styles.textosresumo}>
                      <h3>{dados.pendentes}</h3>
                      <p>Tarefas pendentes</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* <div style={{width: '100%'}}> */}
                {/* {token && <Grafico token={token} />} */}
              {/* </div> */}

              <div className={styles.graficocontainer}>
                {token && <Grafico token={token} />}
              </div>

              <div className={styles.caixaquejuntadesempenhoemotivacao}>
                <div className={styles.caixadesempenho}>
                  <div className={styles.titulodesempenho}>
                    <h3>Análise do seu desempenho</h3>
                  </div>

                  <div className={styles.dadosdesempenho}>
                    <div className={styles.frasedesempenho}>
                      <p>
                        Você concluiu {dados.taxa_conclusao}% das suas tarefas.
                      </p>

                      <br />

                      <p>
                        Você tem {dados.pendentes}{' '}
                        {dados.pendentes === 1
                          ? 'tarefa pendente'
                          : 'tarefas pendentes'}.
                        {' '}
                        {dados.pendentes === 1
                          ? 'Que tal priorizá-la?'
                          : 'Que tal priorizá-las?'}
                      </p>
                    </div>

                    <div className={styles.imagemdesempenho}>
                      <img
                        src="/imagens/imagemdesempenho.png"
                        alt="Ícone de desempenho"
                      />
                    </div>
                  </div>
                </div>

                <div className={styles.caixafrasemotivacional}>
                  <div className={styles.frasemotivacional}>
                    <p>
                      Pequenas ações diárias levam a grandes conquistas!
                    </p>
                  </div>

                  <div className={styles.imagemmotivacional}>
                    <img
                      src="/imagens/imagemmotivacional.png"
                      alt="Ícone de mensagem motivacional"
                    />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <p className={styles.erroDashboard} role="alert">
              Não foi possível carregar o Dashboard.
            </p>
          )}
        </main>
      </div>
    </div>
  );
}