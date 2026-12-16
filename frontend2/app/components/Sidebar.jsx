'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import styles from './sidebar.module.css';

const enderecoApi =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const linksDoMenu = [
  {
    href: '/dashboard',
    rotulo: 'Dashboard & Relatório',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 15v-3M11 15V9M15 15v-2M19 15v-5" />
      </svg>
    ),
  },
  {
    href: '/',
    rotulo: 'Início',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 10.8 12 3l9 7.8v9.2a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
      </svg>
    ),
  },
  {
    href: '/tarefas',
    rotulo: 'Tarefas',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    ),
  },
  {
    href: '/perfil',
    rotulo: 'Minha Conta',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="10" r="3" className={styles.iconeVazado} />
        <path
          d="M6.5 18c1-2.5 3-3.5 5.5-3.5s4.5 1 5.5 3.5"
          className={styles.iconeVazado}
        />
      </svg>
    ),
  },
];

const atalhos = [
  {
    href: '/tarefas',
    rotulo: 'Método Pomodoro',
    cor: 'atalhoLilas',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    ),
  },
  {
    href: '/tarefas',
    rotulo: 'Organização',
    cor: 'atalhoVerde',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    ),
  },
  {
    href: '/dashboard',
    rotulo: 'Relatório de tarefas',
    cor: 'atalhoAzul',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h4" />
      </svg>
    ),
  },
  {
    href: '/tarefas',
    rotulo: 'Priorização',
    cor: 'atalhoPessego',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16" />
        <path d="M7 4v6M12 9v6M17 14v6" />
      </svg>
    ),
  },
];

export default function Sidebar({ foto }) {
  const caminhoAtual = usePathname();

  const [situacaoSessao, setSituacaoSessao] =
    useState('verificando');
  const [nomeUsuario, setNomeUsuario] = useState('Usuário');

  useEffect(() => {
    let ativo = true;
    let controlador;

    async function verificarSessao() {
      if (controlador) {
        controlador.abort();
      }

      const token = localStorage.getItem('access_token');

      if (!token) {
        if (ativo) {
          setSituacaoSessao('deslogado');
          setNomeUsuario('Usuário');
        }

        return;
      }

      controlador = new AbortController();

      try {
        const resposta = await fetch(
          `${enderecoApi}/usuarios/me`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/json',
            },
            signal: controlador.signal,
          }
        );

        if (!ativo) {
          return;
        }

        if (localStorage.getItem('access_token') !== token) {
          verificarSessao();
          return;
        }

        if (resposta.ok) {
          const dados = await resposta.json();

          if (!ativo) {
            return;
          }

          setNomeUsuario(dados.nome || 'Usuário');
          setSituacaoSessao('logado');
          return;
        }

        if (resposta.status === 401) {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          setSituacaoSessao('deslogado');
          setNomeUsuario('Usuário');
          return;
        }

        setSituacaoSessao('indisponivel');
      } catch (erro) {
        if (!ativo || erro.name === 'AbortError') {
          return;
        }

        //falha de conexão não é considerada logout.
        setSituacaoSessao('indisponivel');
      }
    }

    function aoAlterarArmazenamento(evento) {
      if (
        evento.key === 'access_token' ||
        evento.key === null
      ) {
        verificarSessao();
      }
    }

    verificarSessao();

    window.addEventListener('storage', aoAlterarArmazenamento);

    return () => {
      ativo = false;

      if (controlador) {
        controlador.abort();
      }

      window.removeEventListener(
        'storage',
        aoAlterarArmazenamento
      );
    };
  }, [caminhoAtual]);

  function paginaAtiva(href) {
    if (href === '/') {
      return caminhoAtual === '/';
    }

    return (
      caminhoAtual === href ||
      caminhoAtual.startsWith(`${href}/`)
    );
  }

  return (
    <aside className={styles.barraLateral}>
      <Link
        className={styles.marca}
        href="/"
        aria-label="SeuChecklist, início"
      >
        <img src="/logo-reference.png" alt="SeuChecklist" />
      </Link>

      <hr className={styles.divisor} />

      <Link
        className={styles.cartaoUsuario}
        href={situacaoSessao === 'deslogado' ? '/login' : '/perfil'}
      >
        {/* <span className={styles.avatar}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="9" r="4" />
            <path d="M4 21c1-5 4-7 8-7s7 2 8 7z" />
          </svg>
        </span> */}
        <span className={styles.avatar}>
          {foto ? (
            <img src={foto} alt="Foto de perfil" />
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="9" r="4" />
              <path d="M4 21c1-5 4-7 8-7s7 2 8 7z" />
            </svg>
          )}
        </span>

        <span className={styles.dadosUsuario}>
          <span className={styles.legenda}>Meu espaço</span>
          <strong className={styles.nomeUsuario}>
            {situacaoSessao === 'deslogado'
              ? 'Entrar'
              : nomeUsuario}
          </strong>
        </span>
      </Link>

      <nav
        className={styles.secao}
        aria-label="Navegação principal"
      >
        <p className={styles.tituloSecao}>Menu principal</p>

        {linksDoMenu.map((item) => {
          const ativo = paginaAtiva(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.linkMenu} ${
                ativo ? styles.linkAtivo : ''
              }`}
              aria-current={ativo ? 'page' : undefined}
            >
              <span className={styles.iconeMenu}>
                {item.icone}
              </span>

              <span className={styles.rotulo}>
                {item.rotulo}
              </span>
            </Link>
          );
        })}
      </nav>

      <nav className={styles.secao} aria-label="Atalhos">
        <p className={styles.tituloSecao}>Atalhos</p>

        {atalhos.map((item) => (
          <Link
            key={item.rotulo}
            href={item.href}
            className={`${styles.atalho} ${styles[item.cor]}`}
          >
            <span className={styles.iconeAtalho}>
              {item.icone}
            </span>

            <span className={styles.rotulo}>
              {item.rotulo}
            </span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}