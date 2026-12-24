"use client";

import Link from "next/link";
import { brandPositioning } from "@/lib/brand-positioning";
import { Network, Users, Ticket, Wallet, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";


export default function ReferralsPage() {
  const [state, setState] = useState<"loading" | "signed-out" | "ready" | "error">("loading");
  const [name, setName] = useState<string | null>(null);
  const [summary, setSummary] = useState<{ direct: number; confirmed: number; pending: number } | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data: { session }, error: sessionError } = await supabaseBrowser.auth.getSession();
        if (sessionError) { if (active) setState("error"); return; }
        if (!session) { if (active) setState("signed-out"); return; }
        const { data, error } = await supabaseBrowser.auth.getUser();
        if (!active) return;
        if (error) { setState("error"); return; }
        if (!data.user) { setState("signed-out"); return; }
        const { data: profile } = await supabaseBrowser.from("profiles").select("full_name").eq("id", data.user.id).maybeSingle();
        if (!active) return;
        setName(profile?.full_name ?? null);
        // This remains unavailable until the reviewed schema is activated.
        const [links, attributions] = await Promise.all([
          supabaseBrowser.from("sports_referral_links").select("id", { count: "exact", head: true }).eq("referrer_id", data.user.id),
          supabaseBrowser.from("sports_referral_attributions").select("status").eq("referrer_id", data.user.id),
        ]);
        if (!active) return;
        if (!links.error && !attributions.error) {
          setSummary({
            direct: links.count ?? 0,
            confirmed: (attributions.data ?? []).filter(row => row.status === "confirmed").length,
            pending: (attributions.data ?? []).filter(row => row.status === "pending").length,
          });
        }
        setState("ready");
      } catch {
        if (active) setState("error");
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  return (
    <main className="sports-v2-referrals">
      <div className="sports-v2-page-heading"><div><h1>Minhas indicações</h1><p>Construa seu time. Acompanhe suas inscrições indicadas.</p></div><span className="sports-v2-icon-box tone-green"><Network size={23}/></span></div>
      {state === "loading" && <div className="sports-v2-card" role="status">Verificando sua conta…</div>}
      {state === "error" && <div className="sports-v2-card" role="alert">Não foi possível verificar sua conta. Tente novamente.</div>}
      {state === "signed-out" && <section className="sports-v2-card sports-v2-empty"><span className="sports-v2-icon-box tone-green"><Users size={26}/></span><h2>Sua comunidade começa com uma conexão</h2><p>Entre para acompanhar suas indicações e inscrições atribuídas.</p><Link href="/login" className="sports-v2-primary">Entrar <ArrowRight size={16}/></Link></section>}
      {state === "ready" && (
        <>
          <section className="sports-v2-rank-summary">
            <div className="sports-v2-rank-top"><div><p className="sports-v2-rank-caption">Minha rede</p><h2>{name || "Indicações"}</h2></div><Users size={34} strokeWidth={1.4}/></div>
            <div className="sports-v2-rank-metrics"><div><span>Indicações diretas</span><strong>{summary?.direct ?? "—"}</strong></div><div><span>Inscrições confirmadas</span><strong>{summary?.confirmed ?? "—"}</strong></div></div>
            <p>{summary ? `Pendentes: ${summary.pending}` : "Dados da rede ainda indisponíveis."}</p>
          </section>
          <section className="sports-v2-section">
            <div className="sports-v2-section-heading"><h2>Inscrições indicadas</h2></div>
            <div className="sports-v2-card sports-v2-earned"><span className="sports-v2-icon-box tone-blue"><Ticket size={23}/></span><div><strong>Confirmadas</strong><p>Inscrições atribuídas e verificadas</p></div><b>{summary?.confirmed ?? "—"}</b></div>
            <div className="sports-v2-card sports-v2-earned"><span className="sports-v2-icon-box tone-gold"><Ticket size={23}/></span><div><strong>Pendentes</strong><p>Aguardando confirmação</p></div><b>{summary?.pending ?? "—"}</b></div>
          </section>
          <section className="sports-v2-section">
            <div className="sports-v2-section-heading"><h2>Comissões e pontos</h2></div>
            <div className="sports-v2-card sports-v2-earned"><span className="sports-v2-icon-box tone-green"><Wallet size={23}/></span><div><strong>Saldo de comissões</strong><p>Valores ainda não calculados</p></div><b>—</b></div>
            <p className="sports-v2-small-note">O cálculo de comissões, regras de elegibilidade e pontos da rede ainda não está ativo. A proposta contempla até nove gerações.</p>
          </section>
        </>
      )}
      <section className="sports-v2-section" aria-labelledby="future-positioning-title">
        <div className="sports-v2-section-heading"><h2 id="future-positioning-title">Nosso posicionamento para o futuro</h2></div>
        <div className="sports-v2-card">
          <h3>{brandPositioning.tagline}</h3>
          <p><strong>{brandPositioning.sports[0]}</strong></p>
          <p>{brandPositioning.promise}</p>
          <p>{brandPositioning.commercialNotice}</p>
        </div>
      </section>
    </main>
  );
}
