'use client';

import { useState, useEffect } from 'react';

import styles from './dashboard.module.css';
import Footer from '../components/footer';
import Header from '../components/header';

export default function Dashboard() {
  const [dados, setDados] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mensagem, setMensagem] = useState('');

  async function carregarDashboard() {
    const token = localStorage.getItem('access_token')
    if (!token){
      setMensagem('Faça login novamente, a sua sessão expirou!')
      setLoading(false);
      return;
    }
    try {
        const response = await fetch('http://localhost:8000/tarefas/dashboard', {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
          });
          const resultado = await response.json();
          if (!response.ok) {
            setMensagem('Não foi possível carregar o Dashboard.');
            return;
          }
          setDados(resultado);

        }catch{
          setMensagem('Não foi possível conectar ao servidor.')
        }finally{
          setLoading(false);
        }
      }
    
  useEffect(() => {
    carregarDashboard();
  }, []);
  return (
    <div className={styles.wrapper}>
      <Header />
      <main className={styles.page}>
        <div className={styles.resumo}>
          <div className={styles.tituloresumo}>
            <h3>Resumo Geral</h3>
          </div>
          
          <div className={styles.topicosresumo}>
            <div className={`${styles.topicoresumo} ${styles.tarefascriadas}`}>
              <div className={styles.imagemresumo}>
                {/* Imagem */}
              </div>
              <div className={styles.textosresumo}>
                <h3>{dados?.total ?? 0}</h3>
                <p>Tarefas criadas</p>
              </div>
            </div>
            <div className={`${styles.topicoresumo} ${styles.tarefasconcluidas}`}>
              <div className={styles.imagemresumo}>
                {/* Imagem */}
              </div>
              <div className={styles.textosresumo}>
                <h3>{dados?.concluidas ?? 0}</h3>
                <p>Tarefas concluidas</p>
              </div>
            </div>
            <div className={`${styles.topicoresumo} ${styles.taxadeconclusao}`}>
              <div className={styles.imagemresumo}>
                {/* Imagem */}
              </div>
              <div className={styles.textosresumo}>
                <h3>{dados?.taxa_conclusao ?? 0}%</h3>
                <p>Taxa de conclusão</p>
              </div>
            </div>
            <div className={`${styles.topicoresumo} ${styles.tarefaspendentes}`}>
              <div className={styles.imagemresumo}>
                {/* Imagem */}
              </div>
              <div className={styles.textosresumo}>
                <h3>{dados?.pendentes ?? 0}</h3>
                <p>Tarefas pendentes</p>
              </div>
            </div>
          </div>
        </div>

        <div>
          
        </div>
      </main>
      <Footer />
      </div>
  );
}