"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock3, MapPin, Map as MapIcon, CheckCircle2, MonitorSmartphone, Ticket } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { race2027 } from "@/lib/sports-v2-events";

type Status = "loading" | "signed-out" | "unregistered" | "interest" | "paid" | "processing" | "error";
type Mode = "presencial" | "virtual" | null;

export default function RaceRegistrationCard({ variant = "featured" }: { variant?: "featured" | "agenda" }) {
  const [status, setStatus] = useState<Status>("loading");
  const [mode, setMode] = useState<Mode>(null);
  const [paymentEnabled, setPaymentEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    async function load() {
      void fetch("/api/race-2027/checkout", { cache: "no-store" })
        .then(async r => { if (r.ok) { const config = await r.json(); if (alive) setPaymentEnabled(config.enabled === true); } })
        .catch(() => {});
      try {
        const { data: sessionData, error: sessionError } = await supabaseBrowser.auth.getSession();
        if (sessionError) throw sessionError;
        if (!alive) return;
        if (!sessionData.session) { setStatus("signed-out"); return; }
        const { data, error } = await supabaseBrowser.auth.getUser();
        if (error || !data.user) throw error || new Error("Session unavailable");
        const [payment, interest] = await Promise.all([
          supabaseBrowser.from("running_event_payments").select("status,participation_mode").eq("event_slug", race2027.slug).eq("user_id", data.user.id).maybeSingle(),
          supabaseBrowser.from("running_event_interest").select("participation_mode").eq("event_slug", race2027.slug).eq("user_id", data.user.id).maybeSingle(),
        ]);
        if (!alive) return;
        if (payment.error || interest.error) { setStatus("error"); return; }
        const currentMode = payment.data?.participation_mode ?? interest.data?.participation_mode;
        setMode(currentMode === "presencial" || currentMode === "virtual" ? currentMode : null);
        if (payment.data?.status === "paid") setStatus("paid");
        else if (payment.data?.status === "processing" || payment.data?.status === "pending") setStatus("processing");
        else if (interest.data) setStatus("interest");
        else setStatus("unregistered");
      } catch { if (alive) setStatus("error"); }
    }
    void load();
    return () => { alive = false; };
  }, []);

  const statusText: Record<Status, string> = {
    loading: "Verificando inscrição…",
    "signed-out": "Entre para ver sua inscrição",
    unregistered: "Você ainda não está inscrito",
    interest: "Interesse registrado",
    paid: "Inscrição confirmada",
    processing: "Pagamento pendente",
    error: "Status indisponível",
  };
  const action = status === "paid" || status === "processing" ? "Minha inscrição" : paymentEnabled === true ? "Inscreva-se" : paymentEnabled === false ? "Pré-inscrição" : "Ver inscrição";
  if (variant === "agenda") {
    return (
      <article className="sports-v2-agenda-feature">
        <header className="sports-v2-agenda-feature-banner">
          <div className="sports-v2-agenda-feature-date" aria-label="3 de janeiro de 2027"><strong>03</strong><span>JAN</span></div>
          <div className="sports-v2-agenda-feature-title">
            <Link href={race2027.detailPath}>{race2027.title}</Link>
            <p><Clock3 size={14} strokeWidth={1.7}/> 8h30 <MapPin size={14} strokeWidth={1.7}/> Windermere, FL</p>
          </div>
          <Link href={race2027.detailPath} aria-label="Detalhes da corrida" className="sports-v2-agenda-feature-arrow"><ArrowUpRight size={21} strokeWidth={1.7}/></Link>
        </header>
        <figure className="sports-v2-agenda-photo sports-v2-dark-only" aria-label="Medalha e corrida">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="sports-v2-agenda-medal" src={race2027.image} alt="Imagem ilustrativa da medalha dourada Million Run" decoding="async" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="sports-v2-agenda-runners" src="/sports-v2/run-hero-dark.webp" alt="Imagem ilustrativa de corredores em movimento" decoding="async" />
        </figure>
        <div className="sports-v2-agenda-feature-body">
        <div className="sports-v2-agenda-info">
          <div className="sports-v2-agenda-registration" role="status">
            {status === "paid" ? <CheckCircle2 size={15}/> : <Ticket size={15}/>}
            <span>{statusText[status]}</span>
          </div>
        </div>
        <div className="sports-v2-agenda-side">
          <strong>US$ 89,90</strong><small>Imposto incluído</small>
          <Link href={race2027.registrationPath} className="sports-v2-agenda-action">{action}<ArrowUpRight size={15}/></Link>
          {paymentEnabled === false && status !== "paid" && status !== "processing" && <small>Pagamento em breve</small>}
        </div>
        </div>
      </article>
    );
  }

  return (
    <article className="sports-v2-race">
      <div className="sports-v2-cinematic-hero sports-v2-dark-only">
        <span className="sports-v2-hero-credit">Imagem ilustrativa</span>
        <div className="sports-v2-cinematic-copy">
          <span className="sports-v2-cinematic-kicker">Próxima corrida</span>
          <h1>Platform Sports<br/>Run 2027</h1>
          <div className="sports-v2-cinematic-actions">
            <span>03 JAN · 8H30</span>
            <Link className="sports-v2-primary" href={race2027.registrationPath}>{action}<ArrowUpRight size={16}/></Link>
          </div>
        </div>
      </div>
      <div className="sports-v2-race-art">
        <div className="sports-v2-race-art-copy">
          <span className="sports-v2-race-brand">PLATFORM SPORTS</span>
          <h2>RUN<br /><em>2027.</em></h2>
          <span className="sports-v2-race-date">03 JAN · 8H30</span>
        </div>
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={race2027.image} alt="Medalha dourada Million Run, com fita verde" fetchPriority="high" />
          <figcaption>Medalha Million Run · imagem ilustrativa</figcaption>
        </figure>
      </div>
      <div className="sports-v2-race-body">
        <div className="sports-v2-race-details">
          <div>
            <div className="sports-v2-race-types"><span><MapIcon size={15} strokeWidth={1.75} strokeLinecap="square" strokeLinejoin="miter" /> Presencial</span><span><MonitorSmartphone size={15} strokeWidth={1.75} strokeLinecap="square" strokeLinejoin="miter" /> Virtual</span></div>
            <p><CalendarDays size={16} /> 3 de janeiro de 2027 <Clock3 size={15} /> 8h30</p>
            <p><MapPin size={16} /> Lakeside Village Park, Windermere</p>
          </div>
          <div className="sports-v2-price"><span>Inscrição</span><strong>US$ 89,90</strong><small>Imposto incluído</small></div>
        </div>
        <div className="sports-v2-race-bottom">
          <div className={`sports-v2-registration${status === "paid" ? " is-paid" : ""}`} role="status">
            {status === "paid" ? <CheckCircle2 size={18} /> : <Ticket size={18} />}
            <div><strong>{statusText[status]}</strong>{mode && <small>Modalidade {mode}</small>}{paymentEnabled === false && status !== "paid" && status !== "processing" && <small>Pagamento em breve</small>}</div>
          </div>
          <Link className="sports-v2-primary sports-v2-race-light-cta" href={race2027.registrationPath}>{action}<ArrowUpRight size={16} /></Link>
        </div>
      </div>
    </article>
  );
}
