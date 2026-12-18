"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import CommunityFeed from "@/components/membership/CommunityFeed";
import CommunityActivityPanel from "@/components/sports-v2/CommunityActivityPanel";

type Community = {
  id: string;
  name: string | null;
  short_description: string | null;
  is_active: boolean;
  created_by: string | null;
};
const linkStyle: React.CSSProperties = { color: "#1e3a8a", fontWeight: 700 };

export default function CommunityPage() {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [accessibleIds, setAccessibleIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data: auth, error: authError } = await supabaseBrowser.auth.getUser();
        if (authError) throw authError;
        if (!active) return;
        setSignedIn(Boolean(auth.user));
        setUserId(auth.user?.id ?? null);
        const { data: groups, error: groupError } = await supabaseBrowser
          .from("app_membership_communities")
          .select("id,name,short_description,is_active,created_by")
          .eq("is_active", true);
        if (groupError) throw groupError;
        if (!active) return;
        setCommunities((groups ?? []) as Community[]);
        if (auth.user) {
          const { data: memberships, error: membershipError } = await supabaseBrowser
            .from("app_membership_requests")
            .select("community_id")
            .eq("user_id", auth.user.id)
            .in("status", ["approved", "active"]);
          if (membershipError) throw membershipError;
          if (active) {
            const ids = Array.from(new Set([...(memberships ?? []).map(row => row.community_id), ...((groups ?? []) as Community[]).filter(group => group.created_by === auth.user.id).map(group => group.id)]));
            setAccessibleIds(ids);
            setSelectedGroupId(current => current && ids.includes(current) ? current : ids[0] ?? null);
          }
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
      <h1>Comunidade</h1>
      <p style={{ color: "#64748b" }}>Encontre seus grupos, acompanhe comunicados e continue sua jornada esportiva.</p>
      <section style={{ marginTop: 24 }}>
        <h2>Grupos</h2>
        {loading ? <p role="status">Carregando grupos...</p> : error ? (
          <div className="sports-v2-card"><p role="alert">{error}</p></div>
        ) : communities.length === 0 ? (
          <div className="sports-v2-card"><p>Nenhum grupo ativo disponível no momento.</p></div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {communities.map(group => {
              const isMember = accessibleIds.includes(group.id);
              return (
                <article key={group.id} className="sports-v2-card">
                  <h3 style={{ marginTop: 0 }}>{group.name || "Grupo esportivo"}</h3>
                  {group.short_description && <p style={{ color: "#64748b" }}>{group.short_description}</p>}
                  <p style={{ fontSize: 12, color: "#64748b" }}>{isMember ? "Sua comunidade" : "Conheça o grupo"}</p>
                  <Link href={isMember ? `/groups/${group.id}/inside` : `/groups/${group.id}`} style={linkStyle}>
                    {isMember ? "Entrar no grupo →" : "Ver grupo →"}
                  </Link>
                  {isMember && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 16, borderTop: "1px solid #e2e8f0", paddingTop: 14 }}>
                      <button type="button" onClick={() => setSelectedGroupId(group.id)} aria-pressed={selectedGroupId === group.id} className="sports-v2-choice">Ver feed aqui</button>
                      <Link href={`/groups/${group.id}/inside`} style={linkStyle}>Todos os comunicados →</Link>
                      <Link href={`/groups/${group.id}/inside/performance`} style={linkStyle}>Meus treinos →</Link>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
        {!signedIn && !loading && <p style={{ color: "#64748b" }}>Entre na sua conta para identificar os grupos dos quais participa.</p>}
        <p style={{ marginTop: 16 }}><Link href="/groups" style={linkStyle}>Explorar todas as comunidades →</Link></p>
      </section>
      <section className="sports-v2-card" style={{ marginTop: 14 }}>
        <h2>Atividades da comunidade</h2>
        {userId && selectedGroupId && accessibleIds.includes(selectedGroupId) ? (
          <>
            <p style={{ color: "#64748b" }}>Treinos, comunicados e feed do grupo selecionado.</p>
            <CommunityActivityPanel communityId={selectedGroupId} userId={userId} />
            <div style={{ color: "#111827", background: "#fff", borderRadius: 12, padding: 0 }}>
              <CommunityFeed key={selectedGroupId} communityId={selectedGroupId} userId={userId} userName={null} mode="community" />
            </div>
          </>
        ) : <p style={{ color: "#64748b" }}>Participe de um grupo para acompanhar o feed. Os comunicados completos permanecem na área do grupo.</p>}
      </section>
    </main>
  );
}
