// "use client";

// // Gráfico de barras: quantidade de tarefas concluídas por dia.
// // Coloque em: components/GraficoTarefasConcluidas.tsx
// // Dependência: npm install recharts
// //
// // Uso em qualquer página:
// //   <GraficoTarefasConcluidas token={token} />
// // Ele fica centralizado, com até 800px de largura (mude com larguraMaxima={...}).

// import { useEffect, useState } from "react";
// import {
//   Bar,
//   BarChart,
//   CartesianGrid,
//   ResponsiveContainer,
//   Tooltip,
//   XAxis,
//   YAxis,
// } from "recharts";

// type ConcluidasPorDia = {
//   dia: string; // "2026-12-04"
//   total_concluidas: number;
// };

// type Props = {
//   token: string | null;  // token JWT do usuário logado
//   diasIniciais?: number; // período mostrado ao abrir (padrão: 7)
//   altura?: number;       // altura do gráfico em px (padrão: 300)
//   larguraMaxima?: number; // largura máxima em px; o card fica centralizado (padrão: 800)
// };

// const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
// const OPCOES_PERIODO = [7, 15, 30];

// // Date -> "2026-12-04" usando a data local do navegador (não UTC)
// function paraISO(data: Date) {
//   const ano = data.getFullYear();
//   const mes = String(data.getMonth() + 1).padStart(2, "0");
//   const dia = String(data.getDate()).padStart(2, "0");
//   return `${ano}-${mes}-${dia}`;
// }

// // "2026-12-04" -> "04/12"
// function formatarDia(iso: string) {
//   const [, mes, dia] = iso.split("-");
//   return `${dia}/${mes}`;
// }

// export default function GraficoTarefasConcluidas({
//   token,
//   diasIniciais = 7,
//   altura = 300,
//   larguraMaxima = 800,
// }: Props) {
//   const [dias, setDias] = useState(diasIniciais);
//   const [dados, setDados] = useState<ConcluidasPorDia[]>([]);
//   const [carregando, setCarregando] = useState(true);
//   const [erro, setErro] = useState<string | null>(null);

//   useEffect(() => {
//     if (!token) {
//       setCarregando(false);
//       setErro("Faça login para ver o gráfico.");
//       return;
//     }

//     const hoje = new Date();
//     const inicio = new Date(hoje);
//     inicio.setDate(hoje.getDate() - (dias - 1));
//     const params = new URLSearchParams({ inicio: paraISO(inicio), fim: paraISO(hoje) });

//     // Cancela a requisição anterior se o usuário trocar o período rapidamente
//     const controle = new AbortController();
//     setCarregando(true);
//     setErro(null);

//     fetch(`${API_URL}/tarefas/concluidas_por_dia?${params}`, {
//       headers: { Authorization: `Bearer ${token}` },
//       signal: controle.signal,
//     })
//       .then(async (res) => {
//         if (res.status === 401) throw new Error("Sessão expirada. Faça login novamente.");
//         if (!res.ok) {
//           const corpo = await res.json().catch(() => null);
//           throw new Error(corpo?.detail ?? `Erro ${res.status}`);
//         }
//         return res.json() as Promise<ConcluidasPorDia[]>;
//       })
//       .then((json) => {
//         setDados(json);
//         setCarregando(false);
//       })
//       .catch((e: Error) => {
//         if (e.name === "AbortError") return;
//         setErro(e.message);
//         setCarregando(false);
//       });

//     return () => controle.abort();
//   }, [token, dias]);

//   const total = dados.reduce((soma, d) => soma + d.total_concluidas, 0);

//   return (
//     <section
//       style={{
//         width: "100%",
//         maxWidth: larguraMaxima,
//         margin: "24px auto", // "auto" nas laterais centraliza o card na página
//         background: "#ffffff",
//         border: "1px solid #e5e7eb",
//         borderRadius: 12,
//         padding: 20,
//         boxSizing: "border-box",
//         boxShadow: "0 1px 3px rgba(0, 0, 0, 0.06)",
//       }}
//     >
//       <header
//         style={{
//           display: "flex",
//           justifyContent: "space-between",
//           alignItems: "center",
//           flexWrap: "wrap",
//           gap: 8,
//           marginBottom: 12,
//         }}
//       >
//         <div>
//           <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Tarefas concluídas por dia</h2>
//           {!carregando && !erro && (
//             <p style={{ fontSize: 13, color: "#6b7280", margin: "4px 0 0" }}>
//               {total} {total === 1 ? "tarefa concluída" : "tarefas concluídas"} nos últimos {dias} dias
//             </p>
//           )}
//         </div>

//         <select
//           value={dias}
//           onChange={(e) => setDias(Number(e.target.value))}
//           aria-label="Período do gráfico"
//           style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #d1d5db" }}
//         >
//           {OPCOES_PERIODO.map((n) => (
//             <option key={n} value={n}>
//               Últimos {n} dias
//             </option>
//           ))}
//         </select>
//       </header>

//       <div style={{ width: "100%", height: altura }}>
//         {carregando ? (
//           <Aviso texto="Carregando..." />
//         ) : erro ? (
//           <Aviso texto={erro} cor="#dc2626" />
//         ) : total === 0 ? (
//           <Aviso texto="Nenhuma tarefa concluída nesse período." />
//         ) : (
//           <ResponsiveContainer>
//             <BarChart data={dados} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
//               <CartesianGrid strokeDasharray="3 3" vertical={false} />
//               <XAxis
//                 dataKey="dia"
//                 tickFormatter={formatarDia}
//                 fontSize={12}
//                 interval={dias > 15 ? "preserveStartEnd" : 0}
//               />
//               <YAxis allowDecimals={false} fontSize={12} />
//               <Tooltip
//                 labelFormatter={(d) => `Dia ${formatarDia(String(d))}`}
//                 formatter={(v) => [v, "Tarefas concluídas"]}
//                 cursor={{ fill: "rgba(79, 70, 229, 0.08)" }}
//               />
//               <Bar
//                 dataKey="total_concluidas"
//                 fill="#4f46e5"
//                 radius={[4, 4, 0, 0]}
//                 maxBarSize={40}
//               />
//             </BarChart>
//           </ResponsiveContainer>
//         )}
//       </div>
//     </section>
//   );
// }

// function Aviso({ texto, cor = "#6b7280" }: { texto: string; cor?: string }) {
//   return (
//     <div
//       style={{
//         height: "100%",
//         display: "flex",
//         alignItems: "center",
//         justifyContent: "center",
//         color: cor,
//         fontSize: 14,
//         textAlign: "center",
//       }}
//     >
//       {texto}
//     </div>
//   );
// }