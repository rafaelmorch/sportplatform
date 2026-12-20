"use client";

import Link from "next/link";
import { ArrowRight, ArrowLeft, MessageCircle, Activity, CalendarDays, LockKeyhole } from "lucide-react";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import RunClubFeed from "@/components/sports-v2/RunClubFeed";
import RunClubTrainings, { type Workout } from "@/components/sports-v2/RunClubTrainings";
import RunClubTrainingPlans from "@/components/sports-v2/RunClubTrainingPlans";
import RunClubComposer from "@/components/sports-v2/RunClubComposer";

// The existing active Run Club (also used by the original FreeRunClubPage).
// The V2 preview does not change community records or legacy routes.
const RUN_CLUB_ID = "a6dcbf1d-b7d3-4f70-a048-6f73bb46d1a1";
const RUN_CLUB_PATH = `/groups/${RUN_CLUB_ID}`;
type Access = "loading" | "signed-out" | "join" | "health" | "ready" | "unavailable" | "error";

const tabs = [
  { id: "feed", label: "Feed", icon: MessageCircle },
  { id: "trainings", label: "Meus treinos", icon: Activity },
  { id: "plans", label: "Plano de treinamento", icon: CalendarDays },
] as const;
type Tab = typeof tabs[number]["id"];

export default function CommunityInsidePage() {
  const [access, setAccess] = useState<Access>("loading");
  const [member, setMember] = useState<{id:string; name:string} | null>(null);
  const [tab, setTab] = useState<Tab>("feed");
  const [composer, setComposer] = useState<{workout:Workout | null} | null>(null);
  const [feedRevision, setFeedRevision] = useState(0);
  const [published, setPublished] = useState(false);
  useEffect(() => { if (new URLSearchParams(window.location.search).get("tab") === "trainings") setTab("trainings"); }, []);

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
          .select("is_admin,full_name")
          .eq("id", user.id)
          .maybeSingle();
        if (profileError) throw profileError;
        if (!cancelled) setMember({id:user.id,name:profile?.full_name?.trim() || "Atleta"});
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
        setMember(null);
        setComposer(null);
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
    <main className="sports-v2-community sports-v2-runclub rc-inside">
      <header className="rc-inside-heading">
        <Link href="/sports-v2/community" className="rc-inside-back" aria-label="Voltar à apresentação do Run Club"><ArrowLeft size={22} strokeWidth={1.8}/></Link>
        <div><h1>Run Club</h1><p>Comunidade de corrida</p></div>
      </header>

      {access === "loading" ? <p className="sports-v2-runclub-status" role="status">Verificando acesso ao Run Club…</p>
        : access === "unavailable" ? <p className="sports-v2-runclub-status" role="status">O Run Club está temporariamente indisponível.</p>
        : access === "error" ? <p className="sports-v2-runclub-status" role="alert">Não foi possível verificar seu acesso. Atualize a página para tentar de novo.</p>
        : gate ? (
          <section className="sports-v2-runclub-gate" aria-label="Acesso ao Run Club">
            <div><LockKeyhole size={17} aria-hidden="true"/><strong>{gate.title}</strong></div>
            <Link href={gate.href} className="sports-v2-primary">{gate.cta}<ArrowRight size={16}/></Link>
          </section>
        ) : null}

      {access !== "ready" && <div className="rc-demo-notice"><div><strong>Conheça o novo Run Club</strong><small>Explore todas as abas sem entrar.</small></div><Link href="/sports-v2/community/demo/inside" className="sports-v2-primary">Ver demonstração <ArrowRight size={15}/></Link></div>}
      <nav className="rc-tabs" aria-label="Seções do Run Club">
        {tabs.map(({id,label,icon:Icon}) => (
          <button type="button" key={id} aria-pressed={tab===id} disabled={!!composer}
            onClick={()=>{setTab(id);setPublished(false)}}><Icon size={19} strokeWidth={1.7} aria-hidden="true"/>{label}</button>
        ))}
      </nav>
      {access === "ready" && member && (
        <div className="rc-panel">
          {composer ? <RunClubComposer communityId={RUN_CLUB_ID} userId={member.id} userName={member.name}
            workout={composer.workout} onCancel={()=>setComposer(null)}
            onPublished={()=>{setComposer(null);setTab("feed");setPublished(true);setFeedRevision(v=>v+1)}} />
          : tab === "feed" ? <div className="sports-v2-feed">
            {published && <p className="rc-success" role="status">Publicação compartilhada com o Run Club!</p>}
            <RunClubFeed key={feedRevision} communityId={RUN_CLUB_ID} userId={member.id} userName={member.name}
              onCompose={()=>{setPublished(false);setComposer({workout:null})}} />
          </div>
          : tab === "trainings" ? <RunClubTrainings userId={member.id} onShare={workout=>setComposer({workout})}/>
          : <RunClubTrainingPlans userId={member.id} communityId={RUN_CLUB_ID}/>}
        </div>
      )}
    </main>
  );
}
