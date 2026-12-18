"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { VERIFIED_EVENT_POINTS } from "@/lib/sports-v2-ranking";

type Period = "month" | "all";
const levels = [
  { name: "Iniciante", min: 0 },
  { name: "Bronze", min: 100 },
  { name: "Prata", min: 300 },
  { name: "Ouro", min: 600 },
  { name: "Diamante", min: 1000 },
];

export default function Ranking() {
  const [period, setPeriod] = useState<Period>("month");
  const periodName = useMemo(() => period === "month"
    ? new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/New_York" }).format(new Date())
    : "Todo o período", [period]);

  return (
    <main style={{ paddingBottom: 24 }}>
      <h1>Ranking Plataforma Sports</h1>
      <p style={{ color: "#64748b" }}>Acompanhe sua evolução e ganhe pontos por eventos concluídos e validados.</p>
      <div role="group" aria-label="Período do ranking" style={{ display: "flex", gap: 8, margin: "22px 0" }}>
        {([{ id: "month", label: "Este mês" }, { id: "all", label: "Geral" }] as const).map(option => (
          <button key={option.id} type="button" aria-pressed={period === option.id} onClick={() => setPeriod(option.id)}
            className="sports-v2-choice">
            {option.label}
          </button>
        ))}
      </div>
      <section className="sports-v2-card">
        <p style={{ color: "#1e3a8a", textTransform: "capitalize" }}>{periodName}</p>
        <h2>Sua classificação</h2>
        <p style={{ fontSize: 38, fontWeight: 700, margin: "10px 0", color: "#1e3a8a" }}>—</p>
        <p style={{ color: "#64748b" }}>Sua posição e seus pontos aparecerão após a integração dos registros reais de participações validadas.</p>
        <Link href="/sports-v2/events" className="sports-v2-link">Conhecer eventos →</Link>
      </section>
      <section className="sports-v2-card" style={{ marginTop: 16 }}>
        <h2>Classificação {period === "month" ? "mensal" : "geral"}</h2>
        <p style={{ color: "#64748b" }}>Ainda não há resultados verificados para exibir. Nenhum participante ou pontuação fictícia será publicado.</p>
      </section>
      <section className="sports-v2-card" style={{ marginTop: 16 }}>
        <h2>Como ganhar pontos</h2>
        <p><strong>{VERIFIED_EVENT_POINTS} pontos</strong> por evento concluído e validado, presencial ou virtual. Cada evento conta uma única vez por participante.</p>
        <p style={{ color: "#64748b" }}>Pontos por inscrições vendidas e desempenho da rede multinível serão acrescentados após a definição das regras. Pontos e comissões financeiras são controles separados.</p>
      </section>
      <section style={{ marginTop: 28 }}>
        <h2>Níveis de conquista</h2>
        <p style={{ color: "#64748b" }}>Faixas ilustrativas, sujeitas à aprovação antes do lançamento.</p>
        <div style={{ display: "grid", gap: 8 }}>
          {levels.map(level => (
            <div key={level.name} className="sports-v2-card" style={{ padding: "13px 16px", display: "flex", justifyContent: "space-between", gap: 12 }}>
              <strong>{level.name}</strong><span style={{ color: "#64748b" }}>{level.min}+ pontos</span>
            </div>
          ))}
        </div>
        <p style={{ color: "#64748b", fontSize: 13 }}>A participação precisa ser validada para pontuar. A integração com os registros de eventos ainda está pendente.</p>
      </section>
    </main>
  );
}
