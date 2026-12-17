"use client";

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

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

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

  return CORES_DIA_SEMANA[
    new Date(ano, mes - 1, dia).getDay()
  ];
}

function paraISO(data) {
  const ano = data.getFullYear();

  const mes = String(
    data.getMonth() + 1
  ).padStart(2, "0");

  const dia = String(
    data.getDate()
  ).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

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

  /*
   *o resultado é associado ao token e ao período da consulta.
   *Assim, ao mudar o período, o componente mostra carregamento
   *enquanto aguarda os dados correspondentes à nova seleção.
   */
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    const hoje = new Date();
    const inicio = new Date(hoje);

    inicio.setDate(
      hoje.getDate() - (dias - 1)
    );

    const params = new URLSearchParams({
      inicio: paraISO(inicio),
      fim: paraISO(hoje),
    });

    const controle = new AbortController();

    fetch(
      `${API_URL}/tarefas/concluidas_por_dia?${params}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        signal: controle.signal,
      }
    )
      .then(async (resposta) => {
        if (resposta.status === 401) {
          throw new Error(
            "Sessão expirada. Faça login novamente."
          );
        }

        if (!resposta.ok) {
          const corpo = await resposta
            .json()
            .catch(() => null);

          throw new Error(
            corpo?.detail ?? `Erro ${resposta.status}`
          );
        }

        return resposta.json();
      })
      .then((dados) => {
        if (controle.signal.aborted) return;

        setResultado({
          token,
          dias,
          dados,
          erro: null,
        });
      })
      .catch((erro) => {
        if (controle.signal.aborted) return;

        setResultado({
          token,
          dias,
          dados: [],
          erro:
            erro.message ||
            "Não foi possível carregar o gráfico.",
        });
      });

    return () => {
      controle.abort();
    };
  }, [token, dias]);

  const resultadoAtual =
    resultado?.token === token &&
    resultado?.dias === dias
      ? resultado
      : null;

  const carregando = Boolean(
    token && !resultadoAtual
  );

  const erro = !token
    ? "Faça login para ver o gráfico."
    : resultadoAtual?.erro;

  const dados = resultadoAtual?.dados ?? [];

  const total = dados.reduce(
    (soma, item) => soma + item.total_concluidas,
    0
  );

  return (
    //a altura é configurável por prop.
    //o restante do visual fica em Grafico.module.css.
    <section className={styles.card}>
      <header className={styles.cabecalho}>
        <div>
          <h2 className={styles.titulo}>
            Tarefas concluídas por dia
          </h2>

          {!carregando && !erro && (
            <p className={styles.resumo}>
              {total}{" "}
              {total === 1
                ? "tarefa concluída"
                : "tarefas concluídas"}{" "}
              nos últimos {dias} dias
            </p>
          )}
        </div>

        <select
          className={styles.seletor}
          value={dias}
          onChange={(evento) =>
            setDias(Number(evento.target.value))
          }
          aria-label="Período do gráfico"
        >
          {OPCOES_PERIODO.map((quantidade) => (
            <option
              key={quantidade}
              value={quantidade}
            >
              Últimos {quantidade} dias
            </option>
          ))}
        </select>
      </header>

      <div
        className={styles.areaGrafico}
        style={{ height: altura }}
      >
        {carregando ? (
          <Aviso texto="Carregando..." />
        ) : erro ? (
          <Aviso texto={erro} erro />
        ) : total === 0 ? (
          <Aviso texto="Nenhuma tarefa concluída nesse período." />
        ) : (
          <ResponsiveContainer>
            <BarChart
              data={dados}
              margin={{
                top: 10,
                right: 10,
                left: -20,
                bottom: 0,
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="dia"
                tickFormatter={formatarDia}
                fontSize={12}
                interval={
                  dias > 15
                    ? "preserveStartEnd"
                    : 0
                }
              />

              <YAxis
                allowDecimals={false}
                fontSize={12}
              />

              <Tooltip
                labelFormatter={(dia) =>
                  `Dia ${formatarDia(String(dia))}`
                }
                formatter={(valor) => [
                  valor,
                  "Tarefas concluídas",
                ]}
                cursor={{
                  fill: COR_DESTAQUE,
                }}
              />

              <Bar
                dataKey="total_concluidas"
                radius={[4, 4, 0, 0]}
                maxBarSize={40}
              >
                {dados.map((item) => (
                  <Cell
                    key={item.dia}
                    fill={corDoDia(item.dia)}
                  />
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
    <div
      className={
        erro
          ? `${styles.aviso} ${styles.avisoErro}`
          : styles.aviso
      }
    >
      {texto}
    </div>
  );
}