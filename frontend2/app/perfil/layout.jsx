'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const enderecoApi =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function LayoutPerfil({ children }) {
  const router = useRouter();

  const [situacao, setSituacao] = useState('verificando');
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    let ativo = true;

    async function verificarAcesso() {
      setSituacao('verificando');

      const token = localStorage.getItem('access_token');

      if (!token) {
        router.replace('/login');
        return;
      }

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
          setTentativa((atual) => atual + 1);
          return;
        }

        if (resposta.status === 401) {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');

          router.replace('/login');
          return;
        }

        if (!resposta.ok) {
          setSituacao('erro');
          return;
        }

        setSituacao('autorizado');
      } catch (erro) {
        if (!ativo || erro.name === 'AbortError') {
          return;
        }

        //uma falha de conexão não significa que o usuário saiu.
        setSituacao('erro');
      }
    }

    verificarAcesso();

    return () => {
      ativo = false;
      controlador.abort();
    };
  }, [router, tentativa]);

  if (situacao === 'autorizado') {
    return children;
  }

  if (situacao === 'erro') {
    return (
      <main
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '16px',
          padding: '24px',
          textAlign: 'center',
        }}
      >
        <p role="alert">
          Não foi possível verificar sua sessão. Confira se o
          servidor está funcionando e tente novamente.
        </p>

        <button
          type="button"
          onClick={() => setTentativa((atual) => atual + 1)}
        >
          Tentar novamente
        </button>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <p role="status">Verificando sua sessão...</p>
    </main>
  );
}