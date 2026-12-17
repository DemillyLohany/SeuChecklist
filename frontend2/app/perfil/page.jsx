'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import Header from '../components/header';
import Footer from '../components/footer';
import styles from './perfil.module.css';

const enderecoApi =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const tamanhoMaximoFoto = 1024 * 1024;

function mensagemDaApi(dados, mensagemPadrao) {
  if (typeof dados?.detail === 'string') {
    return dados.detail;
  }

  if (Array.isArray(dados?.detail)) {
    return (
      dados.detail
        .map((item) => item.msg || item.message)
        .filter(Boolean)
        .join(' ') || mensagemPadrao
    );
  }

  return mensagemPadrao;
}

function limparSessao() {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
}

function lerArquivo(arquivo) {
  return new Promise((resolver, rejeitar) => {
    const leitor = new FileReader();

    leitor.onload = () => resolver(leitor.result);
    leitor.onerror = () =>
      rejeitar(new Error('Não foi possível ler a foto.'));

    leitor.readAsDataURL(arquivo);
  });
}

function CartaoResumo({ classe, imagem, valor, titulo }) {
  return (
    <div className={`${styles.topicoResumo} ${classe}`}>
      <img src={imagem} alt="" />

      <div>
        <strong>{valor}</strong>
        <p>{titulo}</p>
      </div>
    </div>
  );
}

export default function Perfil() {
  const router = useRouter();

  const [usuario, setUsuario] = useState(null);
  const [resumo, setResumo] = useState(null);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [foto, setFoto] = useState(null);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [editando, setEditando] = useState(false);

  const [mensagem, setMensagem] = useState('');
  const [tipoMensagem, setTipoMensagem] = useState('');
  const [erroResumo, setErroResumo] = useState('');

  const carregarPerfil = useCallback(async () => {
    setCarregando(true);
    setMensagem('');
    setTipoMensagem('');
    setErroResumo('');
    setResumo(null);

    const token = localStorage.getItem('access_token');

    if (!token) {
      router.replace('/login');
      return;
    }

    try {
      const respostaPerfil = await fetch(
        `${enderecoApi}/usuarios/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        }
      );

      const dadosPerfil = await respostaPerfil
        .json()
        .catch(() => null);

      if (respostaPerfil.status === 401) {
        limparSessao();
        router.replace('/login');
        return;
      }

      if (!respostaPerfil.ok) {
        throw new Error(
          mensagemDaApi(
            dadosPerfil,
            'Não foi possível carregar o perfil.'
          )
        );
      }

      if (
        !dadosPerfil ||
        typeof dadosPerfil.nome !== 'string' ||
        typeof dadosPerfil.email !== 'string'
      ) {
        throw new Error(
          'O servidor retornou informações de perfil inválidas.'
        );
      }

      setUsuario(dadosPerfil);
      setNome(dadosPerfil.nome);
      setEmail(dadosPerfil.email);
      setFoto(dadosPerfil.foto || null);

      try {
        const respostaResumo = await fetch(
          `${enderecoApi}/tarefas/dashboard`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/json',
            },
          }
        );

        const dadosResumo = await respostaResumo
          .json()
          .catch(() => null);

        if (respostaResumo.status === 401) {
          limparSessao();
          setUsuario(null);
          router.replace('/login');
          return;
        }

        if (!respostaResumo.ok || !dadosResumo) {
          throw new Error();
        }

        const camposNumericos = [
          'total',
          'concluidas',
          'pendentes',
          'em_andamento',
          'taxa_conclusao',
        ];

        const resumoValido = camposNumericos.every(
          (campo) => typeof dadosResumo[campo] === 'number'
        );

        if (!resumoValido) {
          throw new Error();
        }

        setResumo(dadosResumo);
      } catch {
        setResumo(null);
        setErroResumo(
          'Não foi possível carregar o resumo das tarefas.'
        );
      }
    } catch (erro) {
      setUsuario(null);
      setTipoMensagem('erro');
      setMensagem(
        erro.message || 'Não foi possível conectar ao servidor.'
      );
    } finally {
      setCarregando(false);
    }
  }, [router]);

  useEffect(() => {
    queueMicrotask(() => {
      carregarPerfil();
    });
  }, [carregarPerfil]);

  function iniciarEdicao() {
    console.log('Clicou em Editar perfil');

    if (!usuario) {
      return;
    }

    setNome(usuario.nome);
    setEmail(usuario.email);
    setFoto(usuario.foto || null);
    setMensagem('');
    setTipoMensagem('');
    setEditando(true);
    console.log('Editando:', true);
  }

  function cancelarEdicao() {
    if (!usuario) {
      return;
    }

    setNome(usuario.nome);
    setEmail(usuario.email);
    setFoto(usuario.foto || null);
    setMensagem('');
    setTipoMensagem('');
    setEditando(false);
  }

  async function selecionarFoto(evento) {
    const arquivo = evento.target.files?.[0];

    evento.target.value = '';

    if (!arquivo) {
      return;
    }

    if (!['image/jpeg', 'image/png'].includes(arquivo.type)) {
      setTipoMensagem('erro');
      setMensagem('Escolha uma foto JPEG ou PNG.');
      return;
    }

    if (arquivo.size > tamanhoMaximoFoto) {
      setTipoMensagem('erro');
      setMensagem('A foto deve ter no máximo 1 MiB.');
      return;
    }

    try {
      const resultado = await lerArquivo(arquivo);

      if (typeof resultado !== 'string') {
        throw new Error('Não foi possível ler a foto.');
      }

      setFoto(resultado);
      setMensagem('');
      setTipoMensagem('');
    } catch (erro) {
      setTipoMensagem('erro');
      setMensagem(erro.message || 'Não foi possível ler a foto.');
    }
  }

  async function salvarPerfil() {
    if (!editando || salvando || !usuario) {
      return;
    }

    console.log('Salvando perfil...');

    const nomeAtualizado = nome.trim();
    const emailAtualizado = email.trim();

    if (nomeAtualizado.length < 3 || nomeAtualizado.length > 50) {
      setTipoMensagem('erro');
      setMensagem('O nome deve ter entre 3 e 50 caracteres.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAtualizado)) {
      setTipoMensagem('erro');
      setMensagem('Informe um e-mail válido.');
      return;
    }

    const nadaMudou =
      nomeAtualizado === usuario.nome &&
      emailAtualizado === usuario.email &&
      foto === (usuario.foto || null);

    if (nadaMudou) {
      setEditando(false);
      setTipoMensagem('');
      setMensagem('Nenhuma alteração foi feita.');
      return;
    }

    const token = localStorage.getItem('access_token');

    if (!token) {
      router.replace('/login');
      return;
    }

    setSalvando(true);
    setMensagem('');
    setTipoMensagem('');

    try {
      const resposta = await fetch(`${enderecoApi}/usuarios/`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          nome: nomeAtualizado,
          email: emailAtualizado,
          foto,
        }),
      });

      const dados = await resposta.json().catch(() => null);

      if (resposta.status === 401) {
        limparSessao();
        router.replace('/login');
        return;
      }

      if (!resposta.ok) {
        throw new Error(
          mensagemDaApi(
            dados,
            'Não foi possível atualizar o perfil.'
          )
        );
      }

      if (
        !dados ||
        typeof dados.nome !== 'string' ||
        typeof dados.email !== 'string'
      ) {
        throw new Error(
          'O servidor retornou uma resposta de perfil inválida.'
        );
      }

      if (dados.email !== usuario.email) {
        limparSessao();
        router.replace('/login');
        return;
      }

      setUsuario(dados);
      setNome(dados.nome);
      setEmail(dados.email);
      setFoto(dados.foto || null);
      setEditando(false);
      setTipoMensagem('sucesso');
      setMensagem('Perfil atualizado com sucesso.');
    } catch (erro) {
      setTipoMensagem('erro');
      setMensagem(
        erro.message || 'Não foi possível conectar ao servidor.'
      );
    } finally {
      setSalvando(false);
    }
  }

  function sair() {
    limparSessao();
    router.replace('/login');
    router.refresh();
  }

  const naoConcluidas =
    resumo == null
      ? '—'
      : resumo.pendentes + resumo.em_andamento;

  return (
    <div className={styles.pagina}>
      <Header />

      <main className={styles.conteudo} aria-busy={carregando}>
        {carregando ? (
          <section className={styles.aviso}>
            <p role="status">
              Carregando informações do perfil...
            </p>
          </section>
        ) : !usuario ? (
          <section className={styles.aviso}>
            <p className={styles.mensagemErro} role="alert">
              {mensagem || 'Não foi possível carregar o perfil.'}
            </p>

            <button
              className={styles.botaoPrincipal}
              type="button"
              onClick={carregarPerfil}
            >
              Tentar novamente
            </button>
          </section>
        ) : (
          <div className={styles.areaPerfil}>
            <section
              className={styles.cartaoPerfil}
              aria-labelledby="titulo-perfil"
            >
              <div className={styles.fundoPerfil}>
                <div className={styles.informacoes}>
                  {mensagem && (
                    <p
                      className={
                        tipoMensagem === 'erro'
                          ? styles.mensagemErro
                          : styles.mensagemSucesso
                      }
                      role={
                        tipoMensagem === 'erro'
                          ? 'alert'
                          : 'status'
                      }
                    >
                      {mensagem}
                    </p>
                  )}
                  <h1>Perfil</h1>
                  {/* <form
                    className={styles.formulario}
                    onSubmit={salvarPerfil}
                  > */}
                  <div className={styles.formulario}>
                    <div className={styles.campo}>
                      <label htmlFor="perfil-nome">Nome</label>

                      <input
                        id="perfil-nome"
                        type="text"
                        value={nome}
                        onChange={(evento) =>
                          setNome(evento.target.value)
                        }
                        readOnly={!editando}
                        minLength={3}
                        maxLength={50}
                        autoComplete="name"
                        required
                      />
                    </div>

                    <div className={styles.campo}>
                      <label htmlFor="perfil-email">E-mail</label>

                      <input
                        id="perfil-email"
                        type="email"
                        value={email}
                        onChange={(evento) =>
                          setEmail(evento.target.value)
                        }
                        readOnly={!editando}
                        autoComplete="email"
                        required
                      />
                    </div>

                    {editando && (
                      <>
                        <div className={styles.campo}>
                          <label htmlFor="perfil-foto">
                            Escolher foto
                          </label>

                          <input
                            id="perfil-foto"
                            type="file"
                            accept="image/jpeg,image/png"
                            onChange={selecionarFoto}
                            disabled={salvando}
                          />

                          <span className={styles.orientacao}>
                            JPEG ou PNG, com até 1 MiB.
                          </span>

                          {foto && (
                            <button
                              type="button"
                              onClick={() => setFoto(null)}
                              disabled={salvando}
                            >
                              Remover foto
                            </button>
                          )}
                        </div>

                        <p className={styles.orientacao}>
                          Se alterar o e-mail, será necessário
                          entrar novamente com o novo endereço.
                        </p>
                      </>
                    )}

                    <div className={styles.botoes}>
                      {editando ? (
                        <>
                          <button
                            className={styles.botaoSecundario}
                            type="button"
                            onClick={cancelarEdicao}
                            disabled={salvando}
                          >
                            Cancelar
                          </button>

                          <button
                            id="botao-salvar-perfil"
                            className={styles.botaoPrincipal}
                            type="button"
                            onClick={salvarPerfil}
                            disabled={salvando}
                          >
                            {salvando
                              ? 'Salvando...'
                              : 'Salvar alterações'}
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className={styles.botaoSecundario}
                            type="button"
                            onClick={sair}
                          >
                            Sair
                          </button>

                          <button
                            className={styles.botaoPrincipal}
                            type="button"
                            onClick={iniciarEdicao}
                          >
                            Editar perfil
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className={styles.avatar}>
                  <img
                    src={foto || '/imagens/avatar-usuario.png'}
                    alt={
                      foto
                        ? 'Foto escolhida para o perfil'
                        : 'Avatar padrão do perfil'
                    }
                  />
                </div>
              </div>
            </section>

            <section
              className={styles.resumo}
              aria-labelledby="titulo-resumo"
            >
              {erroResumo ? (
                <p className={styles.mensagemErro} role="status">
                  {erroResumo}
                </p>
              ) : resumo ? (
                <div className={styles.listaResumo}>
                  <CartaoResumo
                    classe={styles.tarefasCriadas}
                    imagem="/imagens/tarefascriadas.png"
                    valor={resumo.total}
                    titulo="Tarefas criadas"
                  />

                  <CartaoResumo
                    classe={styles.tarefasConcluidas}
                    imagem="/imagens/tarefasconcluidas.png"
                    valor={resumo.concluidas}
                    titulo="Tarefas concluídas"
                  />

                  <CartaoResumo
                    classe={styles.tarefasPendentes}
                    imagem="/imagens/tarefaspendentes.png"
                    valor={naoConcluidas}
                    titulo="Tarefas não concluídas"
                  />

                  <CartaoResumo
                    classe={styles.taxaConclusao}
                    imagem="/imagens/taxaconcluidas.png"
                    valor={`${resumo.taxa_conclusao}%`}
                    titulo="Taxa de conclusão"
                  />
                </div>
              ) : (
                <p>Resumo indisponível.</p>
              )}
            </section>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}