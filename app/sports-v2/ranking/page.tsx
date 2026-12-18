"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Trophy, Medal, ArrowRight, LockKeyhole, CheckCircle2 } from "lucide-react";
import { VERIFIED_EVENT_POINTS } from "@/lib/sports-v2-ranking";

type Period = "month" | "all";
const levels = [
  { name: "Iniciante", min: 0, color: "#64748b", bg: "#f1f5f9" },
  { name: "Bronze", min: 100, color: "#a15b2b", bg: "#f9eee4" },
  { name: "Prata", min: 300, color: "#64748b", bg: "#eef2f6" },
  { name: "Ouro", min: 600, color: "#967015", bg: "#fff5d5" },
  { name: "Diamante", min: 1000, color: "#10748c", bg: "#e4f5fa" },
];

export default function Ranking() {
  const [period, setPeriod] = useState<Period>("month");
  const periodName = useMemo(() => period === "month"
    ? new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/New_York" }).format(new Date())
    : "Todo o período", [period]);

  return (
    <main>
      <div className="sports-v2-page-heading"><div><h1>Ranking</h1><p>Cada participação conta.</p></div><span className="sports-v2-icon-box tone-green"><Trophy size={24}/></span></div>
      <div role="group" aria-label="Período do ranking" className="sports-v2-segments">
        <button type="button" aria-pressed={period === "month"} onClick={() => setPeriod("month")}>Este mês</button>
        <button type="button" aria-pressed={period === "all"} onClick={() => setPeriod("all")}>Geral</button>
      </div>
      <section className="sports-v2-rank-summary">
        <div className="sports-v2-rank-top"><div><p className="sports-v2-rank-caption">{periodName}</p><h2>Sua classificação</h2></div><Trophy size={34} strokeWidth={1.4}/></div>
        <div className="sports-v2-rank-metrics"><div><span>Posição</span><strong>—</strong></div><div><span>Pontos</span><strong>—</strong></div></div>
        <p>Os resultados aparecem depois da validação das participações.</p>
      </section>
      <section className="sports-v2-section">
        <div className="sports-v2-section-heading"><h2>Classificação {period === "month" ? "mensal" : "geral"}</h2></div>
        <div className="sports-v2-card sports-v2-empty">
          <span className="sports-v2-icon-box tone-green"><Medal size={26}/></span>
          <h3>O desafio está só começando</h3><p>Ainda não há resultados verificados para exibir.</p>
          <Link href="/sports-v2/events" className="sports-v2-primary">Ver eventos <ArrowRight size={17}/></Link>
        </div>
      </section>
      <section className="sports-v2-section">
        <div className="sports-v2-section-heading"><h2>Como pontuar</h2></div>
        <div className="sports-v2-card sports-v2-earned">
          <span className="sports-v2-icon-box tone-green"><CheckCircle2 size={24}/></span>
          <div><strong>Concluir um evento validado</strong><p>Presencial ou virtual · uma vez por evento</p></div>
          <b>+{VERIFIED_EVENT_POINTS}</b>
        </div>
        <p className="sports-v2-small-note">Pontos por inscrições vendidas e indicações serão acrescentados após a definição das regras.</p>
      </section>
      <section className="sports-v2-section">
        <div className="sports-v2-section-heading"><h2>Níveis de conquista</h2></div>
        <div className="sports-v2-card sports-v2-levels">
          {levels.map(level => <div key={level.name} className="sports-v2-level">
            <span className="sports-v2-icon-box" style={{background:level.bg,color:level.color}}><Medal size={20}/></span>
            <strong>{level.name}</strong><span>{level.min}+ pts</span><LockKeyhole size={15} aria-hidden="true"/>
          </div>)}
        </div>
        <p className="sports-v2-small-note">Faixas propostas. Validação e pontuação ainda não estão integradas nesta prévia.</p>
      </section>
    </main>
  );
}
