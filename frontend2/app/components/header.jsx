'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import styles from './header.module.css';

const enderecoApi =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const linksDoMenu = [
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
    href: '/dashboard',
    rotulo: 'Dashboard',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="3" width="8" height="8" rx="2" />
        <rect x="13" y="3" width="8" height="5" rx="2" />
        <rect x="13" y="10" width="8" height="11" rx="2" />
        <rect x="3" y="13" width="8" height="8" rx="2" />
      </svg>
    ),
  },
  {
    href: '/tarefas',
    rotulo: 'Tarefas',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="5" width="16" height="16" rx="2" />
        <path d="M8 3v4M16 3v4M8 13l2 2 5-5" />
      </svg>
    ),
  },
  {
    href: '/perfil',
    rotulo: 'Perfil',
    icone: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="8" r="3.2" />
        <path d="M5 21c.7-4 3-6 7-6s6.3 2 7 6" />
      </svg>
    ),
  },
];

export default function Header() {
  const caminhoAtual = usePathname();

  const [situacaoSessao, setSituacaoSessao] =
    useState('verificando');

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
          setSituacaoSessao('logado');
          return;
        }

        if (resposta.status === 401) {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          setSituacaoSessao('deslogado');
          return;
        }

        setSituacaoSessao('indisponivel');
      } catch (erro) {
        if (!ativo || erro.name === 'AbortError') {
          return;
        }

        //não considera uma falha de conexão como logout.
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

    window.addEventListener(
      'storage',
      aoAlterarArmazenamento
    );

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

  return (
    <header className={styles.cabecalho}>
      <Link
        className={styles.marca}
        href="/"
        aria-label="SeuChecklist, início"
      >
        <img
          src="/logo-reference.png"
          alt="SeuChecklist"
        />
      </Link>

      <nav
        className={styles.menu}
        aria-label="Navegação principal"
      >
        {linksDoMenu.map((item) => {
          const ativo =
            item.href === '/'
              ? caminhoAtual === '/'
              : caminhoAtual === item.href ||
                caminhoAtual.startsWith(`${item.href}/`);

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

              <span>{item.rotulo}</span>
            </Link>
          );
        })}
      </nav>

      {situacaoSessao === 'deslogado' && (
        <Link
          className={styles.botaoEntrar}
          href="/login"
        >
          Entrar
        </Link>
      )}
    </header>
  );
}