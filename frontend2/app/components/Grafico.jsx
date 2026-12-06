"use client";

// Gráfico de barras: quantidade de tarefas concluídas por dia.
// Coloque em: app/components/Grafico.jsx
// O estilo fica em: app/components/Grafico.module.css
// Dependência: npm install recharts
//
// Uso em qualquer página:
//   <Grafico token={token} />
// Props opcionais: diasIniciais (7), altura (300) e larguraMaxima (800).

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import styles from "./Grafico.module.css";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const OPCOES_PERIODO = [7, 15, 30];

const CORES_DIA_SEMANA = [
  "#62c882",
  "#4b82fa", 
  "#b08ef7", 
  "#f5b76d", 
  "#f1757d", 
  "#e97bc5", 
  "#5ed4d4", 
];
const COR_DESTAQUE = "rgba(0, 0, 0, 0.05)"; 

function corDoDia(iso) {
  const [ano, mes, dia] = iso.split("-").map(Number);
  return CORES_DIA_SEMANA[new Date(ano, mes - 1, dia).getDay()];
}


function paraISO(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

// "2026-12-04" -> "04/12"
function formatarDia(iso) {
  const [, mes, dia] = iso.split("-");
  return `${dia}/${mes}`;
}

export default function Grafico({
  token,
  diasIniciais = 7,
  altura = 300,
}) {
  const [dias, setDias] = useState(diasIniciais);
  const [dados, setDados] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    if (!token) {
      setCarregando(false);
      setErro("Faça login para ver o gráfico.");
      return;
    }

    const hoje = new Date();
    const inicio = new Date(hoje);
    inicio.setDate(hoje.getDate() - (dias - 1));
    const params = new URLSearchParams({ inicio: paraISO(inicio), fim: paraISO(hoje) });

    
    const controle = new AbortController();
    setCarregando(true);
    setErro(null);

    fetch(`${API_URL}/tarefas/concluidas_por_dia?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controle.signal,
    })
      .then(async (res) => {
        if (res.status === 401) throw new Error("Sessão expirada. Faça login novamente.");
        if (!res.ok) {
          const corpo = await res.json().catch(() => null);
          throw new Error(corpo?.detail ?? `Erro ${res.status}`);
        }
        return res.json();
      })
      .then((json) => {
        setDados(json);
        setCarregando(false);
      })
      .catch((e) => {
        if (e.name === "AbortError") return;
        setErro(e.message);
        setCarregando(false);
      });

    return () => controle.abort();
  }, [token, dias]);

  const total = dados.reduce((soma, d) => soma + d.total_concluidas, 0);

  return (
    // Largura máxima e altura são configuráveis por prop, por isso ficam inline.
    // Todo o resto do visual está no Grafico.module.css.
    // <section className={styles.card} style={{ maxWidth: larguraMaxima }}>
    <section className={styles.card}>
      <header className={styles.cabecalho}>
        <div>
          <h2 className={styles.titulo}>Tarefas concluídas por dia</h2>
          {!carregando && !erro && (
            <p className={styles.resumo}>
              {total} {total === 1 ? "tarefa concluída" : "tarefas concluídas"} nos últimos {dias} dias
            </p>
          )}
        </div>

        <select
          className={styles.seletor}
          value={dias}
          onChange={(e) => setDias(Number(e.target.value))}
          aria-label="Período do gráfico"
        >
          {OPCOES_PERIODO.map((n) => (
            <option key={n} value={n}>
              Últimos {n} dias
            </option>
          ))}
        </select>
      </header>

      <div className={styles.areaGrafico} style={{ height: altura }}>
        {carregando ? (
          <Aviso texto="Carregando..." />
        ) : erro ? (
          <Aviso texto={erro} erro />
        ) : total === 0 ? (
          <Aviso texto="Nenhuma tarefa concluída nesse período." />
        ) : (
          <ResponsiveContainer>
            <BarChart data={dados} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="dia"
                tickFormatter={formatarDia}
                fontSize={12}
                interval={dias > 15 ? "preserveStartEnd" : 0}
              />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip
                labelFormatter={(d) => `Dia ${formatarDia(String(d))}`}
                formatter={(v) => [v, "Tarefas concluídas"]}
                cursor={{ fill: COR_DESTAQUE }}
              />
              <Bar
                dataKey="total_concluidas"
                radius={[4, 4, 0, 0]}
                maxBarSize={40}
              >
                {dados.map((d) => (
                  <Cell key={d.dia} fill={corDoDia(d.dia)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}

function Aviso({ texto, erro = false }) {
  return (
    <div className={erro ? `${styles.aviso} ${styles.avisoErro}` : styles.aviso}>
      {texto}
    </div>
  );
}