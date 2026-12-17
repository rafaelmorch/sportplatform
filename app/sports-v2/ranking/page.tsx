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
const surface: React.CSSProperties = { background: "#111827", border: "1px solid #25324a", borderRadius: 18, padding: 20 };

export default function Ranking() {
  const [period, setPeriod] = useState<Period>("month");
  const periodName = useMemo(() => period === "month"
    ? new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/New_York" }).format(new Date())
    : "Todo o período", [period]);

  return (
    <main style={{ paddingBottom: 24 }}>
      <p style={{ color: "#93c5fd", fontSize: 12 }}>NOVA EXPERIÊNCIA · PRÉVIA</p>
      <h1>Ranking Plataforma Sports</h1>
      <p style={{ color: "#cbd5e1" }}>Acompanhe sua evolução e ganhe pontos por eventos concluídos e validados.</p>
      <div role="group" aria-label="Período do ranking" style={{ display: "flex", gap: 8, margin: "22px 0" }}>
        {([{ id: "month", label: "Este mês" }, { id: "all", label: "Geral" }] as const).map(option => (
          <button key={option.id} type="button" aria-pressed={period === option.id} onClick={() => setPeriod(option.id)}
            style={{ border: "1px solid #365277", borderRadius: 999, padding: "10px 18px", background: period === option.id ? "#2563eb" : "#111827", color: "#fff", fontWeight: 700 }}>
            {option.label}
          </button>
        ))}
      </div>
      <section style={surface}>
        <p style={{ color: "#93c5fd", textTransform: "capitalize" }}>{periodName}</p>
        <h2>Sua classificação</h2>
        <p style={{ fontSize: 28, fontWeight: 800, margin: "10px 0" }}>—</p>
        <p style={{ color: "#cbd5e1" }}>Sua posição e seus pontos aparecerão após a integração dos registros reais de participações validadas.</p>
        <Link href="/sports-v2/events" style={{ color: "#93c5fd" }}>Conhecer eventos →</Link>
      </section>
      <section style={{ ...surface, marginTop: 16 }}>
        <h2>Classificação {period === "month" ? "mensal" : "geral"}</h2>
        <p style={{ color: "#cbd5e1" }}>Ainda não há resultados verificados para exibir. Nenhum participante ou pontuação fictícia será publicado.</p>
      </section>
      <section style={{ ...surface, marginTop: 16 }}>
        <h2>Como ganhar pontos</h2>
        <p><strong>{VERIFIED_EVENT_POINTS} pontos</strong> por evento concluído e validado, presencial ou virtual. Cada evento conta uma única vez por participante.</p>
        <p style={{ color: "#cbd5e1" }}>Pontos por inscrições vendidas e desempenho da rede multinível serão acrescentados após a definição das regras. Pontos e comissões financeiras são controles separados.</p>
      </section>
      <section style={{ marginTop: 28 }}>
        <h2>Níveis de conquista</h2>
        <p style={{ color: "#cbd5e1" }}>Faixas ilustrativas, sujeitas à aprovação antes do lançamento.</p>
        <div style={{ display: "grid", gap: 8 }}>
          {levels.map(level => (
            <div key={level.name} style={{ ...surface, padding: "13px 16px", display: "flex", justifyContent: "space-between", gap: 12 }}>
              <strong>{level.name}</strong><span style={{ color: "#cbd5e1" }}>{level.min}+ pontos</span>
            </div>
          ))}
        </div>
        <p style={{ color: "#94a3b8", fontSize: 13 }}>A participação precisa ser validada para pontuar. A integração com os registros de eventos ainda está pendente.</p>
      </section>
    </main>
  );
}
