"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";

export default function SportsV2PreviewToggle() {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { user } } = await supabaseBrowser.auth.getUser();
      if (!active) return;
      if (!user || !["rafael.morch@gmail.com", "rmorch@plataformasports.app"].includes(user.email?.toLowerCase() ?? "")) {
        setBusy(false);
        return;
      }
      setAllowed(true);
      const { data, error: loadError } = await supabaseBrowser
        .from("sports_v2_preview_preferences")
        .select("enabled")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!active) return;
      if (loadError) setError("Não foi possível carregar sua preferência.");
      else setEnabled(data?.enabled === true);
      setBusy(false);
    })();
    return () => { active = false; };
  }, []);

  async function toggle() {
    setBusy(true);
    setError("");
    const { data: { user } } = await supabaseBrowser.auth.getUser();
    if (!user || !["rafael.morch@gmail.com", "rmorch@plataformasports.app"].includes(user.email?.toLowerCase() ?? "")) {
      setError("Acesso não autorizado.");
      setBusy(false);
      return;
    }
    const next = !enabled;
    const { error: saveError } = await supabaseBrowser
      .from("sports_v2_preview_preferences")
      .upsert({ user_id: user.id, enabled: next, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (saveError) {
      setError("Não foi possível salvar. Tente novamente.");
      setBusy(false);
      return;
    }
    setEnabled(next);
    setBusy(false);
    router.push(next ? "/sports-v2" : "/");
    router.refresh();
  }

  if (!allowed) return null;
  return (
    <section className="section">
      <h2 className="section-label">Nova Plataforma Sports</h2>
      <p className="row-detail">Prévia exclusiva da sua conta. Os demais usuários continuam na versão atual.</p>
      <button type="button" className="row" onClick={toggle} disabled={busy}
        style={{ width: "100%", background: "transparent", textAlign: "left", cursor: busy ? "wait" : "pointer" }}>
        <span className="row-title">{busy ? "Aguarde..." : enabled ? "Nova versão ligada — desligar" : "Nova versão desligada — ligar"}</span>
      </button>
      {error && <p role="alert" style={{ color: "#dc2626" }}>{error}</p>}
    </section>
  );
}
