"use client";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/600.css";
import "@fontsource/montserrat/700.css";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Activity, ArrowLeft, ArrowRight, CalendarDays, Camera, Dumbbell, HeartPulse, MessageCircle } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { restoreCoachApple, useCoachOffer } from "./useCoachOffer";
import styles from "./subscription.module.css";

const features = [
  { Icon: MessageCircle, title: "Coach IA", description: "Converse com a Ashley e receba orientações personalizadas para seus objetivos, sua rotina e seu desempenho." },
  { Icon: CalendarDays, title: "Plano de treinamento", description: "Treinos organizados de acordo com seus objetivos, disponibilidade e evolução." },
  { Icon: Camera, title: "Nutrição", description: "Registre suas refeições e acompanhe seus hábitos alimentares." },
  { Icon: HeartPulse, title: "Saúde e composição", description: "Reúna medidas, exames e registros de bem-estar em um só lugar." },
  { Icon: Activity, title: "Meus treinos", description: "Explore seu histórico e os dados dos dispositivos conectados." },
];
export default function CoachSubscribe() {
  const router = useRouter(), params = useSearchParams();
  const { ios, offer, price, loading, priceFailed, error } = useCoachOffer();
  const [restoring, setRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  useEffect(() => { if (offer?.active && !offer.preview) router.replace(offer.healthCompleted ? "/performance-ai" : "/performance-ai/health"); }, [offer, router]);
  async function restore() {
    if (restoring || offer?.preview) return;
    setRestoring(true); setRestoreError(null);
    try {
      const { data } = await supabaseBrowser.auth.getSession();
      if (!data.session) { router.push("/login"); return; }
      if (!await restoreCoachApple(data.session.access_token, true)) throw new Error("Nenhuma assinatura ativa foi localizada nesta conta.");
      router.replace("/performance-ai");
    } catch (e) { setRestoreError(e instanceof Error ? e.message : "Não foi possível restaurar a compra."); }
    finally { setRestoring(false); }
  }
  const pending = params.get("payment");
  const canReview = !loading && (!error && Boolean(price) || Boolean(offer?.preview));
  return <main className={styles.page}>
    <div className={styles.wrap}>
      <header className={styles.header}>
        <Link href="/" className={styles.back}><ArrowLeft size={15}/> Voltar ao app</Link>
        <div className={styles.wordmark}>ASHLAI<span> COACH</span></div>
      </header>
      <section className={styles.hero}>
        <Dumbbell className={styles.heroMark} strokeWidth={1} aria-hidden="true"/>
        <div className={styles.eyebrow}>Plataforma Sports</div>
        <h1>Seu objetivo.<br/><span>Mais inteligente.</span></h1>
        <p className={styles.lead}>Vá além de registrar treinos. Tenha um coach pessoal para conectar treinamento, alimentação, saúde e desempenho.</p>
        <div className={styles.priceBox}>
          <div className={styles.price}>{price ?? (loading ? "Carregando…" : "Preço indisponível")}{price && <small>/ mês</small>}</div>
          {pending === "cancelled" && <p className={styles.notice}>Pagamento cancelado.</p>}
          {pending === "processing" && <p className={styles.notice}>Estamos verificando sua assinatura.</p>}
          {offer?.restoreRequired && <p className={styles.notice}>Já existe uma assinatura Run Club. Restaure-a no app iOS antes de contratar novamente.</p>}
          {offer?.existing && !offer.active && !offer.restoreRequired && <p className={styles.notice}>Há uma assinatura em seu cadastro. Verifique o status antes de contratar outro plano.</p>}
          {offer?.preview && <p className={styles.notice}>Prévia de layout: nenhuma cobrança será realizada.</p>}
          {error && <p className={styles.error} role="alert">{error}</p>}
          {priceFailed && !offer?.preview && <p className={styles.note}>Não foi possível consultar o preço atual. Tente novamente mais tarde.</p>}
          {canReview && (offer?.preview || (!offer?.existing && !offer?.restoreRequired)) ?
            <Link href="/performance-ai/subscribe/checkout" className={styles.cta}>Conhecer a assinatura <ArrowRight size={17}/></Link> :
            <button type="button" disabled className={styles.cta}>Conhecer a assinatura <ArrowRight size={17}/></button>}
          <p className={styles.note + " " + styles.center}>Assinatura mensal com renovação automática. Cancele quando quiser.</p>
          {ios && <button className={styles.restore} type="button" disabled={restoring || Boolean(offer?.preview)} onClick={() => void restore()}>{restoring ? "Restaurando…" : "Restaurar compras"}</button>}
          {restoreError && <p className={styles.error} role="alert">{restoreError}</p>}
        </div>
      </section>
      <section className={styles.section}>
        <h2>Tudo o que seu treino precisa.</h2>
        <div className={styles.features}>{features.map(({ Icon,title,description }) => <article key={title} className={styles.feature}>
          <span className={styles.featureIcon}><Icon size={21} strokeWidth={1.6}/></span><h3>{title}</h3><p>{description}</p>
        </article>)}</div>
      </section>
      <footer className={styles.foot}><Link href="/privacy">Política de Privacidade</Link><Link href="/terms">Termos de Serviço</Link></footer>
      <p className={styles.note + " " + styles.center}>Orientações gerais de fitness e bem-estar. Não substitui aconselhamento médico.</p>
    </div>
  </main>;
}
