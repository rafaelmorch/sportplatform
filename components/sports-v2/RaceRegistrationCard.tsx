"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock3, MapPin, CheckCircle2, Globe2, Ticket } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { race2027 } from "@/lib/sports-v2-events";

type Status = "loading" | "signed-out" | "unregistered" | "interest" | "paid" | "processing" | "error";
type Mode = "presencial" | "virtual" | null;

export default function RaceRegistrationCard() {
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
  return (
    <article className="sports-v2-race">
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
            <div className="sports-v2-race-types"><span><MapPin size={13} /> Presencial</span><span><Globe2 size={13} /> Virtual</span></div>
            <h3>Platform Sports Run 2027</h3>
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
          <Link className="sports-v2-primary" href={race2027.registrationPath}>{action}<ArrowUpRight size={16} /></Link>
        </div>
      </div>
    </article>
  );
}
