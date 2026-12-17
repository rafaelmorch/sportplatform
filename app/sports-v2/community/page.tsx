"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";

type Community = {
  id: string;
  name: string | null;
  short_description: string | null;
  is_active: boolean;
};
const panel: React.CSSProperties = { background: "#111827", border: "1px solid #273449", padding: 20, borderRadius: 18 };
const linkStyle: React.CSSProperties = { color: "#93c5fd", fontWeight: 700 };

export default function CommunityPage() {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [approvedIds, setApprovedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data: auth, error: authError } = await supabaseBrowser.auth.getUser();
        if (authError) throw authError;
        if (!active) return;
        setSignedIn(Boolean(auth.user));
        const { data: groups, error: groupError } = await supabaseBrowser
          .from("app_membership_communities")
          .select("id,name,short_description,is_active")
          .eq("is_active", true);
        if (groupError) throw groupError;
        if (!active) return;
        setCommunities((groups ?? []) as Community[]);
        if (auth.user) {
          const { data: memberships, error: membershipError } = await supabaseBrowser
            .from("app_membership_requests")
            .select("community_id")
            .eq("user_id", auth.user.id)
            .eq("status", "approved");
          if (membershipError) throw membershipError;
          if (active) setApprovedIds((memberships ?? []).map(row => row.community_id));
        }
      } catch {
        if (active) setError("Não foi possível carregar os grupos agora. Tente novamente.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  return (
    <main style={{ paddingBottom: 26 }}>
      <p style={{ color: "#93c5fd", fontSize: 12 }}>NOVA EXPERIÊNCIA · PRÉVIA</p>
      <h1>Comunidade</h1>
      <p style={{ color: "#cbd5e1" }}>Encontre seus grupos, acompanhe comunicados e continue sua jornada esportiva.</p>
      <section style={{ marginTop: 24 }}>
        <h2>Grupos</h2>
        {loading ? <p role="status">Carregando grupos...</p> : error ? (
          <div style={panel}><p role="alert">{error}</p></div>
        ) : communities.length === 0 ? (
          <div style={panel}><p>Nenhum grupo ativo disponível no momento.</p></div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {communities.map(group => {
              const isMember = approvedIds.includes(group.id);
              return (
                <article key={group.id} style={panel}>
                  <h3 style={{ marginTop: 0 }}>{group.name || "Grupo esportivo"}</h3>
                  {group.short_description && <p style={{ color: "#cbd5e1" }}>{group.short_description}</p>}
                  <p style={{ fontSize: 12, color: "#94a3b8" }}>{isMember ? "Sua comunidade" : "Conheça o grupo"}</p>
                  <Link href={isMember ? `/groups/${group.id}/inside` : `/groups/${group.id}`} style={linkStyle}>
                    {isMember ? "Entrar no grupo →" : "Ver grupo →"}
                  </Link>
                  {isMember && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 16, borderTop: "1px solid #273449", paddingTop: 14 }}>
                      <Link href={`/groups/${group.id}/inside`} style={linkStyle}>Feed e comunicados →</Link>
                      <Link href={`/groups/${group.id}/inside/performance`} style={linkStyle}>Meus treinos →</Link>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
        {!signedIn && !loading && <p style={{ color: "#cbd5e1" }}>Entre na sua conta para identificar os grupos dos quais participa.</p>}
        <p style={{ marginTop: 16 }}><Link href="/groups" style={linkStyle}>Explorar todas as comunidades →</Link></p>
      </section>
      <section style={{ ...panel, marginTop: 22 }}>
        <h2>Meus treinos</h2>
        <p style={{ color: "#cbd5e1" }}>Acesse o histórico e a performance pelo grupo do qual você participa, usando os atalhos acima. Seus registros permanecem preservados.</p>
        <Link href="/groups" style={linkStyle}>Acessar grupos e treinos →</Link>
      </section>
      <section style={{ ...panel, marginTop: 14 }}>
        <h2>Feed e comunicados</h2>
        <p style={{ color: "#cbd5e1" }}>Use o atalho “Feed e comunicados” no seu grupo para consultar as publicações existentes. A incorporação do conteúdo diretamente nesta página ainda está pendente.</p>
      </section>
    </main>
  );
}
