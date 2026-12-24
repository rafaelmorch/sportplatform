"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { brandPositioning } from "@/lib/brand-positioning";
import { supabaseBrowser } from "@/lib/supabase-browser";
import type { User } from "@supabase/supabase-js";

type Mode = "presencial" | "virtual";
const slug = "corrida-2027";
const VENUE = "Lakeside Village Park";
const VENUE_ADDRESS = "10820 Village Lake Rd, Windermere, FL 34786";
const VENUE_MAP_URL = "https://maps.app.goo.gl/nEYweWXxJ7FT3LAZ6?g_st=ac";
const VENUE_MAP_EMBED = "https://maps.google.com/maps?q=Lakeside%20Village%20Park%2C%2010820%20Village%20Lake%20Rd%2C%20Windermere%2C%20FL%2034786&z=16&output=embed";
const IOS_STORE = "https://apps.apple.com/us/app/run-club-community/id6758588667";
const ANDROID_STORE = "https://play.google.com/store/apps/details?id=com.platformsports.app";

function StoreBadge({store}:{store:"apple"|"google"}){
  const [failed,setFailed]=useState(false);
  const apple=store==="apple";
  const url=apple?IOS_STORE:ANDROID_STORE;
  const label=apple?"Download on the App Store":"Get it on Google Play";
  const src=apple?"https://tools.applemediaservices.com/api/badges/download-on-the-app-store/black/en-us?size=250x83":"https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png";
  return <a className={"store-link "+(apple?"apple-store":"google-store")} href={url} target="_blank" rel="noopener noreferrer" aria-label={apple?"Baixar no iPhone pela App Store":"Baixar no Android pela Google Play"}>
    {failed?<span className="store-fallback">{label} ↗</span>:<img src={src} alt={label} onError={()=>setFailed(true)} />}
  </a>;
}
function DownloadBadges(){
  return <div className="store-badges"><StoreBadge store="apple"/><StoreBadge store="google"/></div>;
}

export default function RunningEventPage() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>("presencial");
  const [saved, setSaved] = useState<Mode | null>(null);
  const [paymentModes,setPaymentModes] = useState<Mode[]>([]);
  const [paymentStatus,setPaymentStatus] = useState<string | null>(null);
  const [paymentMode,setPaymentMode] = useState<Mode | null>(null);
  const [checkoutReturn,setCheckoutReturn] = useState<string | null>(null);
  const [paymentBusy,setPaymentBusy] = useState(false);
  const [appAcknowledged,setAppAcknowledged] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void supabaseBrowser.auth.getUser().then(({ data }) => {
      if (active) { setUser(data.user); setReady(true); }
    }).catch(() => { if (active) setReady(true); });
    const { data: { subscription } } = supabaseBrowser.auth.onAuthStateChange((_event, session) => {
      if (active) { setUser(session?.user ?? null); setReady(true); }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    let active = true;
    setSaved(null);
    if (user?.id) {
      void supabaseBrowser.from("running_event_interest").select("participation_mode")
        .eq("event_slug", slug).eq("user_id", user.id).maybeSingle()
        .then(({ data }) => {
          if (active && (data?.participation_mode === "presencial" || data?.participation_mode === "virtual")) {
            setMode(data.participation_mode); setSaved(data.participation_mode);
          }
        });
    }
    return () => { active = false; };
  }, [user?.id]);

  useEffect(()=>{
    let active=true;
    setCheckoutReturn(new URLSearchParams(window.location.search).get("checkout"));
    void fetch("/api/race-2027/checkout",{cache:"no-store"}).then(r=>r.json()).then(data=>{
      if(active && data.enabled && Array.isArray(data.modes)) setPaymentModes(data.modes);
    }).catch(()=>{});
    return ()=>{active=false};
  },[]);
  useEffect(()=>{
    let active=true;
    setPaymentStatus(null); setPaymentMode(null);
    if(!user?.id) return;
    async function readPayment(){
      const {data}=await supabaseBrowser.from("running_event_payments").select("status,participation_mode").eq("event_slug",slug).eq("user_id",user!.id).maybeSingle();
      if(active && data){setPaymentStatus(data.status);setPaymentMode(data.participation_mode);}
    }
    void readPayment();
    const timer=window.setInterval(readPayment,5000);
    return ()=>{active=false;window.clearInterval(timer)};
  },[user?.id]);
  async function startCheckout(){
    if(!appAcknowledged){setError("Confirme que utilizará o aplicativo com sua conta LET’S GO.");return;}
    setPaymentBusy(true);setError("");setMessage("");
    try{
      const {data:{session}}=await supabaseBrowser.auth.getSession();
      if(!session) throw new Error("Entre novamente com sua conta LET’S GO.");
      const res=await fetch("/api/race-2027/checkout",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},body:JSON.stringify({mode})});
      const data=await res.json();
      if(!res.ok) throw new Error(data.error||"Não foi possível abrir o pagamento.");
      if(data.status==="paid"||data.status==="processing"){setPaymentStatus(data.status);return;}
      if(typeof data.url!=="string"||!data.url.startsWith("https://checkout.stripe.com/")) throw new Error("Pagamento indisponível.");
      window.location.assign(data.url);
    }catch(err){setError(err instanceof Error?err.message:"Não foi possível iniciar o pagamento.");}
    finally{setPaymentBusy(false);}
  }

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: err } = await supabaseBrowser.auth.signInWithPassword({ email: email.trim(), password });
      if (err || !data.user) throw new Error("Não foi possível entrar. Confira seu e-mail e senha.");
      setPassword(""); setUser(data.user);
    } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível entrar."); }
    finally { setBusy(false); }
  }

  async function saveInterest() {
    setBusy(true); setError(""); setMessage("");
    try {
      const { data, error: authError } = await supabaseBrowser.auth.getUser();
      if (authError || !data.user) throw new Error("Entre novamente com sua conta LET’S GO.");
      const { error: err } = await supabaseBrowser.from("running_event_interest")
        .upsert({ event_slug: slug, user_id: data.user.id, participation_mode: mode }, { onConflict: "event_slug,user_id" });
      if (err) throw new Error("Não foi possível salvar. Tente novamente em instantes.");
      setSaved(mode); setMessage("Pronto! Seu interesse foi registrado. Não há cobrança nem vaga confirmada nesta etapa. Baixe o aplicativo abaixo para continuar.");
    } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível salvar."); }
    finally { setBusy(false); }
  }

  return (
    <main className="race27">
      <style>{`
      html:has(.race27),body:has(.race27){margin:0;padding:0;width:100%;max-width:100%;background:#000!important;overflow-x:hidden}
      .race27{width:100%;max-width:100%;overflow-x:clip;--ink:#071629;--blue:#0b4c89;--bright:#b8f527;--muted:#506176;background:#f4f6f3;color:var(--ink);font-family:Arial,Helvetica,sans-serif;min-height:100vh;color-scheme:light;line-height:1.5}
      .race27 *{box-sizing:border-box}
      @media(prefers-reduced-motion:no-preference){html:has(.race27){scroll-behavior:smooth}}
      .race27 a{color:inherit;text-decoration:none}
      .race27 button,.race27 input{font:inherit}
      .race27 button,.race27 a{touch-action:manipulation}
      .race27 .wrap{max-width:1120px;margin:0 auto;padding:0 28px;padding-left:max(28px,env(safe-area-inset-left,0px));padding-right:max(28px,env(safe-area-inset-right,0px))}
      .race27 .site-header{width:100%;background:#000;color:#fff;border-bottom:1px solid #ffffff18;padding-top:env(safe-area-inset-top,0px)}
      .race27 .nav{min-height:96px;display:flex;align-items:center;justify-content:space-between;gap:24px;padding-top:14px;padding-bottom:14px}
      .race27 .brand{display:flex;align-items:center;flex-shrink:0}
      .race27 .brand img{display:block;width:clamp(180px,22vw,258px);height:auto;max-height:64px;object-fit:contain}
      .race27 .nav-links{display:flex;gap:25px;align-items:center;flex-wrap:wrap;font-size:14px;font-weight:700;color:#fff}
      .race27 .nav-links a{white-space:nowrap}
      .race27 .nav-links a:hover{color:var(--bright)}
      .race27 .nav-links .nav-cta{background:var(--bright);color:#071629;padding:12px 18px;border-radius:5px;font-weight:900}
      .race27 .nav-links .nav-cta:hover{color:#071629;filter:brightness(.92)}
      .race27 .hero{position:relative;isolation:isolate;overflow:hidden;background:#081c31;color:#fff;min-height:590px;display:flex;align-items:center}
      .race27 .hero:before{content:"";position:absolute;inset:0;z-index:-2;background:url('/images/groups/run-club-header.png') center 43%/cover no-repeat;opacity:.64}
      .race27 .hero:after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(100deg,#071629 0%,rgba(7,22,41,.88) 27%,#071420 48%,#090b08 74%,#090b08 100%)}
      .race27 .hero-inner{padding-top:60px;padding-bottom:70px;width:100%;max-width:1240px;display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);align-items:center;gap:20px}
      .race27 .hero-copy{position:relative;z-index:1;min-width:0}
      .race27 .hero-medal{min-width:0;margin:0;position:relative;text-align:center}
      .race27 .hero-medal img{display:block;width:100%;height:auto;margin:0 auto;filter:drop-shadow(0 16px 25px #0005);-webkit-mask-image:linear-gradient(90deg,transparent,#000 5%,#000 95%,transparent),linear-gradient(180deg,transparent,#000 5%,#000 94%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,transparent,#000 5%,#000 95%,transparent),linear-gradient(180deg,transparent,#000 5%,#000 94%,transparent);mask-composite:intersect}
      .race27 .hero-medal figcaption{color:#e4c17a;font-size:14px;font-weight:800;letter-spacing:.06em;margin-top:10px}
      .race27 .hero-medal figcaption span{display:block;color:#d0cfc5;font-size:11px;letter-spacing:normal;font-weight:400;margin-top:4px}
      @media(max-width:840px){.race27 .hero-inner{grid-template-columns:1fr;gap:30px}.race27 .hero:after{background:linear-gradient(180deg,#071629e8 0%,#071629d4 32%,#090b08 70%,#090b08 100%)}.race27 .hero-medal{width:min(100%,650px);margin:0 auto}.race27 .hero-medal figcaption{margin-top:6px}}
      .race27 .eyebrow{color:#b8f527;text-transform:uppercase;font-size:12px;letter-spacing:.2em;font-weight:900;display:flex;align-items:center;gap:10px}
      .race27 .eyebrow:before{content:"";width:27px;height:3px;background:currentColor}
      .race27 h1{font-size:clamp(58px,7vw,96px);font-weight:950;letter-spacing:-.085em;line-height:.82;margin:26px 0 24px;text-transform:uppercase}
      .race27 h1 span{color:var(--bright)}
      .race27 h1 .event-brand{display:block;color:#fff;font-size:clamp(25px,3.5vw,45px);letter-spacing:-.045em;line-height:1.05;margin-bottom:12px}
      .race27 .lead{font-size:clamp(17px,2vw,22px);max-width:540px;color:#e2eaf1;margin:0 0 28px}
      .race27 .hero-details{display:flex;gap:12px;flex-wrap:wrap;margin:0 0 32px}
      .race27 .tag{border:1px solid #ffffff42;background:#ffffff0f;padding:8px 13px;font-size:13px;font-weight:700;border-radius:4px}
      .race27 .cta{display:inline-flex;align-items:center;justify-content:center;gap:14px;background:var(--bright);color:#0a1b12;border:0;min-height:48px;padding:13px 23px;border-radius:5px;font-weight:900;cursor:pointer;transition:filter .2s}
      .race27 .cta:hover{filter:brightness(.91)}
      .race27 button:disabled{opacity:.6;cursor:wait}
      .race27 .note{font-size:12px;color:#dbe5ec;margin:12px 0 0}
      .race27 .strip{background:#b8f527;padding:18px 0;color:#122118;font-weight:900;font-size:13px;letter-spacing:.06em}
      .race27 .strip .wrap{display:flex;justify-content:space-between;gap:15px;flex-wrap:wrap}
      .race27 section.content{padding:70px 0}
      .race27 .label{font-size:12px;font-weight:900;letter-spacing:.17em;text-transform:uppercase;color:#0b608c;margin:0 0 12px}
      .race27 h2{font-size:clamp(31px,5vw,59px);line-height:1.02;letter-spacing:-.055em;margin:0 0 17px;font-weight:900}
      .race27 .sub{max-width:650px;color:var(--muted);font-size:17px;margin:0 0 30px}
      .race27 .choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
      .race27 .choice{border:1px solid #d8e0de;border-radius:12px;background:white;padding:29px;position:relative;min-height:210px}
      .race27 .choice .num{font-size:12px;color:#0b608c;font-weight:900;letter-spacing:.1em}
      .race27 .choice h3{font-size:28px;margin:12px 0 8px;letter-spacing:-.04em}
      .race27 .choice p{color:var(--muted);margin:0 0 20px}
      .race27 .choice a{font-weight:900;color:#075485;font-size:14px}
      .race27 .location-panel{margin-top:30px;display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);overflow:hidden;background:#081c31;color:#fff;border:1px solid #243a4d;border-radius:12px;box-shadow:0 12px 32px #07162914}
      .race27 .location-copy{padding:clamp(24px,4vw,42px);align-self:center}
      .race27 .location-copy .label{color:var(--bright)}
      .race27 .location-copy h3{font-size:clamp(28px,4vw,42px);letter-spacing:-.045em;line-height:1.08;margin:0 0 12px;font-weight:900}
      .race27 .location-copy address{font-style:normal;color:#d7e3eb;font-size:16px;line-height:1.5;margin-bottom:22px}
      .race27 .location-copy .location-time{color:#fff;font-size:14px;font-weight:700;margin:0 0 18px}
      .race27 .location-map{display:flex;min-height:310px;padding:10px}
      .race27 .location-map iframe{display:block;flex:1;width:100%;min-height:290px;border:0;border-radius:8px;background:#dae4dd}
      .race27 .fact .venue-fact a{color:#075485;text-decoration:underline;text-underline-offset:3px}
      @media(max-width:680px){.race27 .location-panel{grid-template-columns:1fr;gap:0;margin-top:22px}.race27 .location-copy{padding:24px}.race27 .location-map{padding:0 10px 10px;min-height:275px}.race27 .location-map iframe{min-height:265px}}
      .race27 .dark{background:#081c31;color:white}
      .race27 .dark .sub{color:#c3d0db}
      .race27 .dark .label{color:var(--bright)}
      .race27 .steps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
      .race27 .step{border-top:1px solid #4c6377;padding:20px 0}
      .race27 .step b{display:block;color:var(--bright);font-size:13px;margin-bottom:8px}
      .race27 .step h3{font-size:20px;margin:0 0 7px}
      .race27 .step p{color:#c3d0db;font-size:14px;margin:0 0 12px}
      .race27 .step a{display:inline-flex;align-items:center;min-height:36px;color:var(--bright);font-size:14px;font-weight:800;text-decoration:underline;text-underline-offset:4px}
      .race27 .action-row{display:flex;gap:12px;flex-wrap:wrap;margin-top:18px}
      .race27 .cta.secondary{background:transparent;color:#fff;border:1px solid #ffffff65}
      .race27 .reg-grid{display:grid;grid-template-columns:1fr 1fr;gap:50px;align-items:start}
      .race27 .form-card{background:#fff;border:1px solid #d8e0de;border-radius:12px;padding:28px;box-shadow:0 14px 50px #14283b0c}
      .race27 .form-card h3{font-size:24px;letter-spacing:-.04em;margin:0 0 12px}
      .race27 label{display:block;font-size:13px;font-weight:800;margin:0 0 6px}
      .race27 input{color:#071629;background:#f8fafb;border:1px solid #c6d1d8;border-radius:6px;padding:12px;width:100%;margin-bottom:14px;min-height:45px}
      .race27 .form-card .cta{width:100%}
      .race27 .mode-select{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 18px}
      .race27 .mode-select button{border:1px solid #c6d1d8;background:#f8fafb;border-radius:6px;padding:12px;font-weight:700;color:#13283d;cursor:pointer}
      .race27 .mode-select button[aria-pressed=true]{background:#e7f8ce;border:2px solid #51830c;color:#234400}
      .race27 .small{font-size:13px;color:#506176;margin:10px 0}
      .race27 .form-card a{color:#075485;font-weight:800;text-decoration:underline}
      .race27 .alert{margin:14px 0 0;padding:12px;border-radius:6px;background:#eaf6df;color:#254a13;font-size:13px}
      .race27 .error{background:#ffe9e9;color:#962324}
      .race27 .facts{display:grid;gap:10px;margin:24px 0}
      .race27 .fact{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #d4dbd6;padding:12px 0;font-size:14px}
      .race27 .fact span{color:var(--muted)}
      .race27 .fact strong{text-align:right}
      .race27 .store-badges{display:flex;align-items:center;justify-content:flex-start;gap:10px;flex-wrap:wrap;min-height:55px}
      .race27 .store-link{display:inline-flex;align-items:center;justify-content:center;min-height:45px;flex-shrink:0;text-decoration:none}
      .race27 .store-link img{display:block;width:auto;max-width:100%;object-fit:contain}
      .race27 .apple-store img{height:45px}
      .race27 .google-store img{height:64px}
      .race27 .store-fallback{display:inline-flex;align-items:center;min-height:45px;padding:8px 12px;background:#000;color:#fff;border:1px solid #999;border-radius:6px;font-size:12px;font-weight:700;text-decoration:none}
      .race27 .app-consent{display:flex;align-items:flex-start;gap:9px;margin:14px 0;font-size:13px;font-weight:700;line-height:1.35;cursor:pointer}
      .race27 .app-consent input{appearance:auto;width:18px;min-width:18px;height:18px;min-height:18px;margin:1px 0 0;accent-color:#3d7200}
      .race27 .form-card .cta:disabled{opacity:.5;cursor:not-allowed}
      .race27 .download-section{background:#071629;color:#fff;padding:42px 0;border-top:1px solid #ffffff20}
      .race27 .download-section .wrap{display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap}
      .race27 .download-section h2{font-size:clamp(28px,4vw,42px);margin:0 0 8px}
      .race27 .download-section p{color:#c3d0db;font-size:15px;max-width:580px;margin:0}
      .race27 footer{padding:22px 0;padding-bottom:calc(22px + env(safe-area-inset-bottom,0px));background:#000;color:#c3d0db;font-size:12px}
      .race27 footer .wrap{display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap}
      .race27 footer a{text-decoration:underline}
      .race27 a:focus-visible,.race27 button:focus-visible,.race27 input:focus-visible{outline:3px solid #2582d0;outline-offset:3px}
      @media(max-width:680px){.race27 .wrap{padding-left:max(20px,env(safe-area-inset-left,0px));padding-right:max(20px,env(safe-area-inset-right,0px))}.race27 .nav{min-height:0;align-items:center;flex-direction:column;gap:16px;padding-top:20px;padding-bottom:17px}.race27 .brand img{width:min(228px,76vw);max-height:none}.race27 .nav-links{width:100%;justify-content:center;gap:12px 17px;font-size:12px}.race27 .nav-links .nav-cta{padding:9px 12px}.race27 .hero{min-height:560px}.race27 .hero-inner{padding-top:45px;padding-bottom:36px;gap:26px}.race27 .hero-medal{width:calc(100% + 24px);max-width:650px;margin:0 -12px}.race27 .hero-medal img{filter:none}.race27 h1{font-size:clamp(52px,15vw,88px)}.race27 section.content{padding:48px 0}.race27 .choices,.race27 .steps,.race27 .reg-grid{grid-template-columns:1fr}.race27 .reg-grid{gap:22px}.race27 .form-card{padding:20px}.race27 .strip{font-size:11px}.race27 .action-row .cta{width:100%}}
      `}</style>
      <header className="site-header"><div className="wrap nav">
        <Link href="/intro" className="brand" aria-label="Abrir LET’S GO"><img src="/logo-lets-go.png" alt="LET’S GO" /></Link>
        <nav className="nav-links" aria-label="Navegação"><a href="#evento">O evento</a><a href="#baixar-app">Baixar app</a><Link href="/performance-ai/coach">ASHLAI Coach</Link><a className="nav-cta" href="#inscricao">Pré-inscrição ↗</a></nav>
      </div></header>
      <div className="hero">
        <div className="wrap hero-inner">
          <div className="hero-copy">
          <p className="eyebrow">Uma nova era do esporte começa aqui</p>
          <h1><span className="event-brand">LET’S GO</span><span>Run 2027.</span></h1>
          <p className="lead">Corra. Conquiste. Inspire. Comece o ano em movimento com a nossa comunidade em Orlando ou de onde estiver.</p>
          <div className="hero-details"><span className="tag">3 de janeiro de 2027</span><a className="tag" href="#local">8h30 · {VENUE} ↗</a><span className="tag">Presencial + virtual</span></div>
          <a className="cta" href="#inscricao">Quero participar <span aria-hidden="true">↗</span></a>
          <p className="note">{paymentModes.length ? "Inscrição: US$ 89,90 (imposto incluído). Consulte as modalidades disponíveis." : "Pré-inscrição gratuita. Inscrição: US$ 89,90 (imposto incluído). Pagamento em breve."}</p>
          </div>
          <figure className="hero-medal" id="medalha">
            <img src="/events/million-run-medal-gold.webp" alt="Medalha dourada Million Run inspirada na nota de 100 dólares, com fita verde e dourada" width={1535} height={864} fetchPriority="high" decoding="async" />
            <figcaption>Medalha Million Run <span>Imagem ilustrativa</span></figcaption>
          </figure>
        </div>
      </div>
      <div className="strip"><div className="wrap"><span>CORRA</span><span>CONQUISTE</span><span>INSPIRE</span></div></div>
      <section className="content" id="evento">
        <div className="wrap">
          <p className="label">Escolha seu desafio</p><h2>Duas formas de correr.<br/>Uma só comunidade.</h2>
          <p className="sub">O evento é para quem quer se movimentar, encontrar outras pessoas e começar 2027 com um novo objetivo.</p>
          <div className="choices">
            <article className="choice"><span className="num">01 / ORLANDO</span><h3>Presencial</h3><p>Encontre a comunidade LET’S GO no Lakeside Village Park, em Windermere. Conectar seu relógio ou aplicativo esportivo será opcional.</p><a href="#inscricao" onClick={()=>setMode("presencial")}>Tenho interesse no presencial ↗</a></article>
            <article className="choice"><span className="num">02 / EM QUALQUER LUGAR</span><h3>Virtual</h3><p>Corra no seu próprio percurso. A proposta é usar as atividades sincronizadas para validar a conclusão do desafio.</p><a href="#inscricao" onClick={()=>setMode("virtual")}>Tenho interesse no virtual ↗</a></article>
          </div>
          <section className="location-panel" id="local" aria-labelledby="location-title">
            <div className="location-copy">
              <p className="label">Local da corrida presencial</p>
              <h3 id="location-title">{VENUE}</h3>
              <address>10820 Village Lake Rd<br/>Windermere, FL 34786</address>
              <p className="location-time">3 de janeiro de 2027 · 8h30</p>
              <a className="cta" href={VENUE_MAP_URL} target="_blank" rel="noopener noreferrer">Como chegar <span aria-hidden="true">↗</span></a>
            </div>
            <div className="location-map">
              <iframe title="Mapa do Lakeside Village Park, Windermere" src={VENUE_MAP_EMBED} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
            </div>
          </section>
        </div>
      </section>
      <section className="content dark" id="experiencia"><div className="wrap">
        <p className="label">A experiência LET’S GO</p><h2>Seu evento, no seu app.</h2><p className="sub">Use a mesma conta da LET’S GO para continuar conectado à comunidade. Conheça também o ASHLAI Coach, seu parceiro de treinamento com inteligência artificial.</p>
        <div className="steps"><div className="step"><b>01</b><h3>Baixe o app e entre na sua conta</h3><p>Instale o aplicativo LET’S GO e crie sua conta ou entre com a mesma conta utilizada na inscrição.</p></div><div className="step"><b>02</b><h3>Conecte seu dispositivo pelo app</h3><p>Após fazer login, abra a área de integrações no aplicativo e conecte Garmin, Strava, Apple Health ou Health Connect, conforme disponibilidade. A conexão é necessária para validar a corrida virtual e opcional para o evento presencial.</p></div></div>
        <div className="action-row"><a className="cta" href="#baixar-app">Baixar o aplicativo agora ↗</a><Link className="cta secondary" href="/performance-ai/coach">Conhecer o ASHLAI Coach ↗</Link></div>
      </div></section>
      <section className="content" id="inscricao"><div className="wrap reg-grid">
        <div><p className="label">Seu próximo desafio</p><h2>Vamos correr juntos?</h2><p className="sub">Registre seu interesse com sua conta LET’S GO. A inscrição oficial será aberta após a divulgação dos detalhes.</p>
          <div className="facts"><div className="fact"><span>Data prevista</span><strong>03/01/2027</strong></div><div className="fact"><span>Horário previsto</span><strong>8h30 · Windermere, FL</strong></div><div className="fact"><span>Local</span><strong className="venue-fact"><a href={VENUE_MAP_URL} target="_blank" rel="noopener noreferrer">{VENUE}</a><br/>{VENUE_ADDRESS}</strong></div><div className="fact"><span>Distância</span><strong>Em definição</strong></div><div className="fact"><span>Valor da inscrição</span><strong>US$ 89,90 (imposto incluído)</strong></div></div>
          <p className="small">{paymentModes.length?"A inscrição é confirmada após o pagamento. Confira os detalhes e condições do evento antes de pagar.":"Registrar interesse não garante vaga, pagamento ou medalha. O regulamento e as condições do evento serão divulgados antes da abertura das inscrições."}</p>
        </div>
        <div className="form-card">
          <h3>{paymentModes.includes(mode)?"Inscrição":"Pré-inscrição"}</h3><label>Como você quer participar?</label>
          <div className="mode-select"><button type="button" disabled={paymentStatus==="paid"||paymentStatus==="processing"} aria-pressed={mode==="presencial"} onClick={()=>setMode("presencial")}>Presencial</button><button type="button" disabled={paymentStatus==="paid"||paymentStatus==="processing"} aria-pressed={mode==="virtual"} onClick={()=>setMode("virtual")}>Virtual</button></div>
          {!ready ? <p className="small">Verificando sua conta…</p> : user ? <>
            <p className="small">Conta conectada: <strong>{user.email ?? "Sports"}</strong></p>
            {saved && <p className="alert" role="status">Interesse registrado: {saved==="presencial"?"Presencial":"Virtual"}.</p>}
            {paymentStatus==="paid" ? <p className="alert" role="status"><strong>Pagamento confirmado.</strong> Inscrição {paymentMode==="virtual"?"virtual":"presencial"} confirmada — US$ 89,90.</p> : paymentStatus==="processing" || (checkoutReturn==="success" && paymentStatus!=="failed" && paymentStatus!=="expired") ? <p className="alert" role="status">Aguardando a confirmação do pagamento pelo Stripe. Não pague novamente.</p> : paymentModes.includes(mode) ? <>
              <div className="facts"><div className="fact"><span>Inscrição (sem imposto)</span><strong>US$ 84,41</strong></div><div className="fact"><span>Sales tax (6,5%)</span><strong>US$ 5,49</strong></div><div className="fact"><span>Total (imposto incluído)</span><strong>US$ 89,90</strong></div></div>
              <p className="small"><strong>1. <a href="#baixar-app">Baixe o aplicativo ↗</a></strong> e entre com a mesma conta da inscrição antes de finalizar.</p>
              <label className="app-consent"><input type="checkbox" checked={appAcknowledged} onChange={e=>setAppAcknowledged(e.target.checked)} />Confirmo que vou utilizar o aplicativo LET’S GO com a mesma conta da inscrição.</label>
              <button type="button" className="cta" onClick={startCheckout} disabled={paymentBusy||!appAcknowledged}>{paymentBusy?"Abrindo Stripe…":"2. Pagar inscrição com Stripe"} ↗</button>
              <p className="small">Pagamento único, em ambiente seguro do Stripe. A inscrição será confirmada somente após o pagamento.</p>
            </> : <button type="button" className="cta" onClick={saveInterest} disabled={busy}>{busy?"Salvando…":saved?"Atualizar interesse":"Registrar interesse"} ↗</button>}
            <p className="small"><button type="button" onClick={async()=>{await supabaseBrowser.auth.signOut();setMessage("");setError("");}} style={{background:"none",border:0,padding:0,color:"#075485",textDecoration:"underline",cursor:"pointer"}}>Trocar de conta</button></p>
          </> : <form onSubmit={signIn}>
            <p className="small">Entre com sua conta LET’S GO para registrar seu interesse.</p>
            <label htmlFor="race-email">E-mail</label><input id="race-email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} />
            <label htmlFor="race-password">Senha</label><input id="race-password" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} />
            <button className="cta" type="submit" disabled={busy}>{busy?"Entrando…":"Entrar na LET’S GO"} ↗</button>
            <p className="small">Ainda não tem conta? <Link href="/signup">Criar conta</Link>.</p>
            <p className="small"><Link href="/forgot-password">Esqueci minha senha</Link> · <Link href="/login">Outras opções de login</Link></p>
            <p className="small">Depois do cadastro, volte a esta página para registrar seu interesse.</p>
          </form>}
          {error && <p className="alert error" role="alert">{error}</p>}{message && <p className="alert" role="status">{message}</p>}
          {(!paymentModes.includes(mode)||!user||paymentStatus==="paid"||paymentStatus==="processing"||checkoutReturn==="success")&&<p className="small"><a href="#baixar-app">Baixar o aplicativo ↗</a> — utilize a mesma conta da inscrição.</p>}
          <p className="small">Seus dados serão utilizados para o gerenciamento deste evento. Consulte a <Link href="/privacy">política de privacidade</Link>.</p>
        </div>
      </div></section>
      <section className="content dark" id="posicionamento" aria-labelledby="posicionamento-title">
        <div className="wrap">
          <p className="label">Nosso posicionamento para o futuro</p>
          <h2 id="posicionamento-title">{brandPositioning.tagline}</h2>
          <p className="sub">Uma identidade, diferentes modalidades. Nossa visão é levar essa proposta a mais esportes no futuro.</p>
          <ul className="steps" style={{listStyle:"none",padding:0,margin:"0 0 24px"}}>
            {brandPositioning.sports.map(phrase => <li className="step" key={phrase}><h3>{phrase}</h3></li>)}
          </ul>
          <p className="label">Nossa grande promessa</p>
          <h3 style={{fontSize:"clamp(21px,3vw,30px)",lineHeight:1.25,margin:"0 0 12px"}}>{brandPositioning.promise}</h3>
          <p className="sub" style={{marginBottom:0}}>{brandPositioning.commercialNotice}</p>
        </div>
      </section>
      <section id="baixar-app" className="download-section"><div className="wrap">
        <div><p className="label" style={{color:"#b8f527"}}>LET’S GO · RUN CLUB</p><h2>Baixe agora. Corra com a gente.</h2><p>Disponível para iPhone e Android. Baixe gratuitamente, entre com a mesma conta da inscrição e conecte seu dispositivo pela área de integrações no app. Conexão obrigatória para a modalidade virtual e opcional para a presencial.</p></div>
        <DownloadBadges/>
      </div></section>
      <footer><div className="wrap"><strong>LET’S GO · 2027</strong><span><Link href="/intro">LET’S GO</Link> · <Link href="/privacy">Privacidade</Link> · <Link href="/terms">Termos</Link></span></div></footer>
    </main>
  );
}
