"use client";

import { useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";

type Activity = { id: string; user_id: string; name: string | null; sport_type: string | null; start_date: string | null; distance: number | null; moving_time: number | null };
type Highlight = { id: string; title: string; type: string | null; content: string | null; expires_at: string | null; created_at: string };
type Range = "7" | "30" | "365" | "all";
const panel: React.CSSProperties = { background: "#111827", border: "1px solid #273449", borderRadius: 14, padding: 16 };

export default function CommunityActivityPanel({ communityId, userId }: { communityId: string; userId: string }) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [range, setRange] = useState<Range>("30");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      setActivities([]);
      setHighlights([]);
      try {
        const { data: sessionData, error: sessionError } = await supabaseBrowser.auth.getSession();
        if (sessionError || !sessionData.session?.access_token) throw new Error("Entre novamente na sua conta.");
        const response = await fetch(`/api/groups/${encodeURIComponent(communityId)}/performance`, {
          headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Não foi possível acessar os treinos deste grupo.");
        const result = await response.json();
        if (!cancelled) setActivities(Array.isArray(result.activities) ? result.activities : []);
        const { data, error: highlightsError } = await supabaseBrowser
          .from("app_membership_highlights")
          .select("id,title,type,content,expires_at,created_at")
          .eq("community_id", communityId)
          .order("created_at", { ascending: false })
          .limit(30);
        if (highlightsError) throw highlightsError;
        if (!cancelled) setHighlights((data ?? []).filter(item => !item.expires_at || new Date(item.expires_at).getTime() > Date.now()));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Não foi possível carregar os dados.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [communityId]);

  const filtered = useMemo(() => {
    const cutoff = range === "all" ? -Infinity : Date.now() - Number(range) * 86400000;
    return activities.filter(a => a.user_id === userId && a.start_date && new Date(a.start_date).getTime() >= cutoff);
  }, [activities, range, userId]);
  const distanceKm = filtered.reduce((total, a) => total + (Number(a.distance) || 0), 0) / 1000;

  return (
    <div style={{ display: "grid", gap: 18, marginTop: 20 }}>
      {loading && <p role="status">Carregando treinos e comunicados...</p>}
      {error && <p role="alert" style={{ color: "#fca5a5" }}>{error}</p>}
      {!loading && (
        <>
          <section style={panel}>
            <h2>Meus treinos</h2>
            <div role="group" aria-label="Filtrar treinos" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {([{ value: "7", label: "7 dias" }, { value: "30", label: "30 dias" }, { value: "365", label: "1 ano" }, { value: "all", label: "Todos" }] as const).map(item =>
                <button key={item.value} type="button" aria-pressed={range === item.value} onClick={() => setRange(item.value)}
                  style={{ padding: "8px 12px", color: "#fff", background: range === item.value ? "#2563eb" : "#1e293b", border: "1px solid #334155", borderRadius: 10 }}>{item.label}</button>
              )}
            </div>
            <p><strong>{filtered.length}</strong> atividades · <strong>{distanceKm.toFixed(1)} km</strong> no período</p>
            {filtered.length === 0 ? <p>Nenhum treino encontrado neste período.</p> : (
              <div style={{ display: "grid", gap: 10 }}>
                {filtered.slice(0, 15).map(a => <article key={a.id} style={{ borderTop: "1px solid #334155", paddingTop: 10 }}>
                  <strong>{a.name || a.sport_type || "Atividade"}</strong>
                  <p style={{ color: "#cbd5e1", margin: "6px 0" }}>{a.start_date ? new Date(a.start_date).toLocaleDateString("pt-BR") : "Sem data"} · {((Number(a.distance) || 0) / 1000).toFixed(2)} km</p>
                </article>)}
                {filtered.length > 15 && <p>Exibindo as 15 atividades mais recentes.</p>}
              </div>
            )}
          </section>
          <section style={panel}>
            <h2>Comunicados</h2>
            {highlights.length === 0 ? <p>Nenhum comunicado ativo neste grupo.</p> : highlights.map(item =>
              <article key={item.id} style={{ borderTop: "1px solid #334155", padding: "12px 0" }}>
                <strong>{item.title}</strong>
                {item.content && <p style={{ color: "#cbd5e1", whiteSpace: "pre-wrap" }}>{item.content}</p>}
              </article>
            )}
          </section>
        </>
      )}
    </div>
  );
}
