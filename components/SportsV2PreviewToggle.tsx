"use client";

import { useEffect, useState } from "react";
import { isSportsV2Admin, rememberSportsV2Mode } from "@/lib/features/sports-v2-preview";
import { supabaseBrowser } from "@/lib/supabase-browser";

export default function SportsV2PreviewToggle() {
  const [allowed, setAllowed] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { user } } = await supabaseBrowser.auth.getUser();
      if (!active) return;
      if (!isSportsV2Admin(user)) {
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
    if (!isSportsV2Admin(user)) {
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
    rememberSportsV2Mode(next);
    setEnabled(next);
    setBusy(false);
    window.location.replace(next ? "/sports-v2" : "/intro");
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
