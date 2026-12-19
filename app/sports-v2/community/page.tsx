"use client";

import Link from "next/link";
import { Users, ArrowRight, MessageCircle, Activity, Megaphone } from "lucide-react";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import CommunityFeed from "@/components/membership/CommunityFeed";
import CommunityActivityPanel from "@/components/sports-v2/CommunityActivityPanel";

type Community = {
  id: string;
  name: string | null;
  short_description: string | null;
  cover_image_url: string | null;
  banner_image_url: string | null;
  is_active: boolean;
  created_by: string | null;
};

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
        const { data: { session }, error: sessionError } = await supabaseBrowser.auth.getSession();
        if (sessionError) throw sessionError;
        const { data: auth, error: authError } = session ? await supabaseBrowser.auth.getUser() : { data: { user: null }, error: null };
        if (authError) throw authError;
        if (!active) return;
        setSignedIn(Boolean(auth.user));
        setUserId(auth.user?.id ?? null);
        const { data: groups, error: groupError } = await supabaseBrowser
          .from("app_membership_communities")
          .select("id,name,short_description,cover_image_url,banner_image_url,is_active,created_by")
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
    <main className="sports-v2-community" style={{ paddingBottom: 26 }}>
      <div className="sports-v2-page-heading"><div><h1>Comunidade</h1><p>Corra junto, compartilhe e evolua.</p></div><span className="sports-v2-icon-box tone-green"><Users size={24}/></span></div>
      <div className="sports-v2-community-hero sports-v2-dark-only" role="img" aria-label="Imagem ilustrativa de corredores celebrando juntos"/>
      <section className="sports-v2-section"><div className="sports-v2-section-heading"><h2>Grupos</h2><Link href="/groups" className="sports-v2-link">Explorar <ArrowRight size={15}/></Link></div>
        {loading ? <p role="status">Carregando grupos...</p> : error ? (
          <div className="sports-v2-card"><p role="alert">{error}</p></div>
        ) : communities.length === 0 ? (
          <div className="sports-v2-card"><p>Nenhum grupo ativo disponível no momento.</p></div>
        ) : (
          <div className="sports-v2-group-grid">
            {communities.map(group => {
              const isMember = accessibleIds.includes(group.id);
              const image = group.cover_image_url || group.banner_image_url;
              return (
                <article key={group.id} className="sports-v2-card sports-v2-group">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={image} alt={group.name || "Grupo"} className="sports-v2-group-image" loading="lazy" />
                  ) : <div className="sports-v2-group-placeholder"><Users size={34} strokeWidth={1.5}/></div>}
                  <div className="sports-v2-group-body"><h3 style={{ marginTop: 0 }}>{group.name || "Grupo esportivo"}</h3>
                  {group.short_description && <p style={{ color: "var(--sv2-muted, #64748b)" }}>{group.short_description}</p>}
                  <p style={{ fontSize: 12, color: "var(--sv2-muted, #64748b)" }}>{isMember ? "Sua comunidade" : "Conheça o grupo"}</p>
                  <Link href={isMember ? `/groups/${group.id}/inside` : `/groups/${group.id}`} className="sports-v2-primary">
                    {isMember ? "Entrar no grupo" : "Ver grupo"} <ArrowRight size={15}/>
                  </Link>
                  {isMember && (
                    <div className="sports-v2-group-actions">
                      <button type="button" onClick={() => setSelectedGroupId(group.id)} aria-pressed={selectedGroupId === group.id} className="sports-v2-choice"><MessageCircle size={16}/> Feed</button>
                      <Link href={`/groups/${group.id}/inside`} className="sports-v2-choice"><Megaphone size={16}/> Comunicados</Link>
                      <Link href={`/groups/${group.id}/inside/performance`} className="sports-v2-choice"><Activity size={16}/> Meus treinos</Link>
                    </div>
                  )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
        {!signedIn && !loading && <p style={{ color: "var(--sv2-muted, #64748b)" }}>Entre na sua conta para identificar os grupos dos quais participa.</p>}
      </section>
      <section className="sports-v2-section"><div className="sports-v2-section-heading"><h2>Atividades da comunidade</h2></div><div className="sports-v2-card">
        {userId && selectedGroupId && accessibleIds.includes(selectedGroupId) ? (
          <>
            <p style={{ color: "var(--sv2-muted, #64748b)" }}>Treinos, comunicados e feed do grupo selecionado.</p>
            <CommunityActivityPanel communityId={selectedGroupId} userId={userId} />
            <div className="sports-v2-feed" style={{ color: "var(--ps-feed-text, #111827)", background: "var(--ps-feed-surface, #fff)", borderRadius: 12, padding: 0 }}>
              <CommunityFeed key={selectedGroupId} communityId={selectedGroupId} userId={userId} userName={null} mode="community" />
            </div>
          </>
        ) : <p style={{ color: "var(--sv2-muted, #64748b)" }}>Participe de um grupo para acompanhar o feed. Os comunicados completos permanecem na área do grupo.</p>}
      </div></section>
    </main>
  );
}
