"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";

const card: React.CSSProperties = { background: "#111827", border: "1px solid #273449", borderRadius: 16, padding: 18 };
const muted: React.CSSProperties = { color: "#cbd5e1", lineHeight: 1.6 };

export default function ReferralsPage() {
  const [state, setState] = useState<"loading" | "signed-out" | "ready" | "error">("loading");
  const [name, setName] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data, error } = await supabaseBrowser.auth.getUser();
        if (!active) return;
        if (error) { setState("error"); return; }
        if (!data.user) { setState("signed-out"); return; }
        const { data: profile } = await supabaseBrowser.from("profiles").select("full_name").eq("id", data.user.id).maybeSingle();
        if (!active) return;
        setName(profile?.full_name ?? null);
        setState("ready");
      } catch {
        if (active) setState("error");
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  return (
    <main style={{ paddingBottom: 28, display: "grid", gap: 16 }}>
      <div>
        <p style={{ color: "#93c5fd", fontSize: 12 }}>PLATAFORMA SPORTS · PRÉVIA</p>
        <h1>Minhas Indicações</h1>
        <p style={muted}>Acompanhe sua participação na rede de indicações dos eventos da Plataforma Sports.</p>
      </div>
      {state === "loading" && <p role="status">Verificando sua conta...</p>}
      {state === "error" && <p role="alert">Não foi possível verificar sua conta. Tente novamente.</p>}
      {state === "signed-out" && <section style={card}><p>Entre na sua conta para acessar Minhas Indicações.</p><Link href="/login" style={{ color: "#93c5fd" }}>Entrar</Link></section>}
      {state === "ready" && (
        <>
          <section style={card}>
            <h2 style={{ marginTop: 0 }}>Minha rede</h2>
            {name && <p style={muted}>Conta: {name}</p>}
            <p style={muted}>A estrutura planejada contempla até nove gerações de indicações. Os vínculos de rede ainda não estão disponíveis nesta nova experiência.</p>
            <p style={{ color: "#fbbf24" }}>Dados da rede: aguardando integração.</p>
          </section>
          <section style={card}>
            <h2 style={{ marginTop: 0 }}>Indicações de eventos</h2>
            <p style={muted}>Aqui serão exibidas inscrições atribuídas às suas indicações, com seus respectivos status. Nenhuma inscrição ou venda é contabilizada sem confirmação na fonte de dados.</p>
            <p style={{ color: "#fbbf24" }}>Contagem de indicações: indisponível até a integração.</p>
          </section>
          <section style={card}>
            <h2 style={{ marginTop: 0 }}>Comissões e pontos</h2>
            <p style={muted}>Comissões financeiras e pontos de ranking são controles separados. As regras de elegibilidade, percentuais por geração e tratamento de estornos ainda precisam ser definidos antes de calcular ou exibir valores.</p>
            <p style={{ color: "#fbbf24" }}>Saldo e pontos por indicações: ainda não calculados.</p>
          </section>
        </>
      )}
    </main>
  );
}
