"use client";

import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { isSportsV2Admin } from "@/lib/features/sports-v2-preview";
import { SPORTS_V2_FLAG, readSportsV2GlobalFlag, cacheSportsV2GlobalFlag, SPORTS_V2_GLOBAL_CHANGED_EVENT } from "@/lib/features/sports-v2";

export default function SportsV2PreviewToggle() {
  const [allowed, setAllowed] = useState(false);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data: { user }, error } = await supabaseBrowser.auth.getUser();
        if (!active || error || !isSportsV2Admin(user)) return;
        setAllowed(true);
        const current = await readSportsV2GlobalFlag(supabaseBrowser);
        if (active) setEnabled(current);
      } catch { if (active) setError("Não foi possível consultar a versão global."); }
      finally { if (active) setBusy(false); }
    }
    void load();
    return () => { active = false; };
  }, []);

  async function toggle() {
    if (busy || enabled === null) return;
    const next = !enabled;
    const message = next
      ? "Ativar a nova versão da LET’S GO para TODOS os usuários? Essa mudança afeta o app inteiro. A nova cobrança do Coach ainda está em validação."
      : "Retornar TODOS os usuários ao aplicativo anterior?";
    if (!window.confirm(message)) return;
    setBusy(true);
    setError("");
    try {
      const { data: { user }, error: authError } = await supabaseBrowser.auth.getUser();
      if (authError || !isSportsV2Admin(user)) throw new Error("Acesso não autorizado.");
      const { data, error: saveError } = await supabaseBrowser.from("app_feature_flags")
        .update({ enabled: next, updated_at: new Date().toISOString() })
        .eq("key", SPORTS_V2_FLAG).select("enabled").single();
      if (saveError || data?.enabled !== next) throw new Error("Não foi possível salvar a versão global.");
      setEnabled(next);
      cacheSportsV2GlobalFlag(next);
      window.dispatchEvent(new Event(SPORTS_V2_GLOBAL_CHANGED_EVENT));
      window.location.replace(next ? "/sports-v2/events" : "/intro");
    } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível atualizar. Tente novamente."); }
    finally { setBusy(false); }
  }

  if (!allowed) return null;
  return (
    <section className="section">
      <h2 className="section-label">Versão do aplicativo</h2>
      <p className="row-detail">Controle exclusivo do administrador. Esta chave muda a versão para todos, inclusive antes do login.</p>
      <button type="button" className="row" onClick={toggle} disabled={busy || enabled === null}
        style={{ width: "100%", background: "transparent", textAlign: "left", cursor: busy ? "wait" : "pointer" }}>
        <span className="row-title">{busy ? "Aguarde..." : enabled === null ? "Versão indisponível" : enabled ? "Nova versão ativa para todos — voltar ao antigo" : "Versão antiga ativa para todos — ativar nova versão"}</span>
      </button>
      {error && <p role="alert" style={{ color: "#dc2626" }}>{error}</p>}
    </section>
  );
}
