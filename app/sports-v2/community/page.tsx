"use client";

import Link from "next/link";
import { ArrowRight, MessageCircle, Activity, Megaphone, LockKeyhole } from "lucide-react";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";

// The existing active Run Club (also used by the original FreeRunClubPage).
// The V2 preview does not change community records or legacy routes.
const RUN_CLUB_ID = "a6dcbf1d-b7d3-4f70-a048-6f73bb46d1a1";
const RUN_CLUB_PATH = `/groups/${RUN_CLUB_ID}`;
type Access = "loading" | "signed-out" | "join" | "health" | "ready" | "unavailable" | "error";

const destinations = [
  { label: "Feed", detail: "Compartilhe sua corrida", icon: MessageCircle, href: `${RUN_CLUB_PATH}/inside/feed` },
  { label: "Meus treinos", detail: "Acompanhe seu histórico", icon: Activity, href: `${RUN_CLUB_PATH}/inside/my-trainings` },
  { label: "Comunicados", detail: "Avisos do Run Club", icon: Megaphone, href: `${RUN_CLUB_PATH}/inside` },
];

export default function CommunityPage() {
  const [access, setAccess] = useState<Access>("loading");

  useEffect(() => {
    let cancelled = false;
    const update = (next: Access) => { if (!cancelled) setAccess(next); };
    async function load() {
      try {
        const { data: { session }, error: sessionError } = await supabaseBrowser.auth.getSession();
        if (sessionError) throw sessionError;
        if (!session) { update("signed-out"); return; }
        const { data: { user }, error: authError } = await supabaseBrowser.auth.getUser();
        if (authError) throw authError;
        if (!user) { update("signed-out"); return; }

        const { data: club, error: clubError } = await supabaseBrowser
          .from("app_membership_communities")
          .select("id,created_by")
          .eq("id", RUN_CLUB_ID)
          .eq("is_active", true)
          .maybeSingle();
        if (clubError) throw clubError;
        if (!club) { update("unavailable"); return; }

        const { data: profile, error: profileError } = await supabaseBrowser
          .from("profiles")
          .select("is_admin")
          .eq("id", user.id)
          .maybeSingle();
        if (profileError) throw profileError;
        if (club.created_by === user.id || profile?.is_admin === true) {
          update("ready");
          return;
        }

        // Match existing Run Club access: active membership plus accepted health/safety form.
        const { data: membership, error: membershipError } = await supabaseBrowser
          .from("app_membership_requests")
          .select("status")
          .eq("community_id", RUN_CLUB_ID)
          .eq("user_id", user.id)
          .maybeSingle();
        if (membershipError) throw membershipError;
        if (membership?.status !== "active") { update("join"); return; }

        const { data: form, error: formError } = await supabaseBrowser
          .from("app_membership_health_forms")
          .select("id")
          .eq("community_id", RUN_CLUB_ID)
          .eq("user_id", user.id)
          .eq("answers_certified", true)
          .eq("waiver_accepted", true)
          .order("completed_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (formError) throw formError;
        update(form ? "ready" : "health");
      } catch {
        update("error");
      }
    }
    void load();
    const { data: { subscription } } = supabaseBrowser.auth.onAuthStateChange(event => {
      if (event === "SIGNED_OUT") {
        cancelled = true;
        setAccess("signed-out");
      }
    });
    return () => { cancelled = true; subscription.unsubscribe(); };
  }, []);

  const gate = access === "signed-out" ? { title: "Entre para participar", cta: "Entrar", href: "/login" }
    : access === "join" ? { title: "Faça parte do Run Club", cta: "Participar", href: RUN_CLUB_PATH }
    : access === "health" ? { title: "Conclua seu cadastro no Run Club", cta: "Continuar cadastro", href: `${RUN_CLUB_PATH}/health` }
    : null;

  return (
    <main className="sports-v2-community sports-v2-runclub">
      <section className="sports-v2-runclub-hero" aria-labelledby="runclub-title">
        <div className="sports-v2-runclub-hero-copy">
          <h1 id="runclub-title">Run Club</h1>
          <p>Comunidade de corrida</p>
        </div>
      </section>

      {access === "loading" ? <p className="sports-v2-runclub-status" role="status">Verificando acesso ao Run Club…</p>
        : access === "unavailable" ? <p className="sports-v2-runclub-status" role="status">O Run Club está temporariamente indisponível.</p>
        : access === "error" ? <p className="sports-v2-runclub-status" role="alert">Não foi possível verificar seu acesso. Atualize a página para tentar de novo.</p>
        : gate ? (
          <section className="sports-v2-runclub-gate" aria-label="Acesso ao Run Club">
            <div><LockKeyhole size={17} aria-hidden="true"/><strong>{gate.title}</strong></div>
            <Link href={gate.href} className="sports-v2-primary">{gate.cta}<ArrowRight size={16}/></Link>
          </section>
        ) : null}

      <section className="sports-v2-runclub-destinations" aria-label="Run Club">
        {destinations.map(({ label, detail, icon: Icon, href }) => {
          const available = access === "ready" || gate !== null;
          const content = (
            <>
              <span className="sports-v2-runclub-destination-icon"><Icon size={25} strokeWidth={1.7} aria-hidden="true"/></span>
              <span className="sports-v2-runclub-destination-copy"><strong>{label}</strong><small>{detail}</small></span>
              {available && (access === "ready" ? <ArrowRight size={19} aria-hidden="true"/> : <LockKeyhole size={17} aria-hidden="true"/>)}
            </>
          );
          return available ? (
            <Link key={label} href={access === "ready" ? href : gate!.href} className="sports-v2-runclub-destination">{content}</Link>
          ) : (
            <div key={label} className="sports-v2-runclub-destination sports-v2-runclub-destination-unavailable">{content}</div>
          );
        })}
      </section>
    </main>
  );
}
