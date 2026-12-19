"use client";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/600.css";
import "@fontsource/montserrat/700.css";
import "@fontsource/montserrat/800-italic.css";
import { useContext, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { COACH_PREVIEW_PRICE, restoreCoachApple, useCoachOffer } from "./useCoachOffer";
import styles from "./subscription.module.css";
import { CoachV2NavigationContext } from "@/lib/features/coach-navigation";

const features = [
  { image: "/performance-ai/subscribe/coach-chat.png", title: "Converse com a Ashley", description: "Receba orientações personalizadas para seus objetivos, sua rotina e seu desempenho.", position: "top" },
  { image: "/performance-ai/subscribe/plan-calendar.png", title: "Plano de treinamento", description: "Treinos organizados de acordo com seus objetivos, disponibilidade e evolução.", position: "top" },
  { image: "/performance-ai/subscribe/nutrition-ai.png", title: "Nutrição", description: "Registre suas refeições e acompanhe seus hábitos alimentares.", position: "20%" },
  { image: "/performance-ai/subscribe/exames.png", title: "Saúde e composição", description: "Acompanhe medidas, exames e registros de bem-estar em um só lugar.", position: "70%" },
  { image: "/performance-ai/subscribe/performance.png", title: "Seu desempenho", description: "Explore seu histórico de treinos e os dados dos dispositivos conectados.", position: "top" },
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
  const newNav = useContext(CoachV2NavigationContext);
  const simulateIos = offer?.preview === true && params.get("preview") === "ios";
  const displayIos = ios || simulateIos;
  const previewPrice = Boolean(offer?.preview && (simulateIos && !ios || !price));
  const displayPrice = previewPrice ? COACH_PREVIEW_PRICE : price;
  const checkoutHref = simulateIos ? "/performance-ai/subscribe/checkout?preview=ios" : "/performance-ai/subscribe/checkout";
  const canReview = !loading && (!error && Boolean(price) || Boolean(offer?.preview));
  return <main className={styles.page}>
    <div className={styles.wrap}>
      <header className={styles.header}>
        <Link href={newNav ? "/sports-v2" : "/"} className={styles.back}><ArrowLeft size={15}/> Voltar ao app</Link>
        <div className={styles.wordmark}>ASHLAI<span> COACH</span></div>
      </header>
      <section className={styles.hero}>
        <div className={styles.heroVisual}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/sports-v2/run-hero-dark.webp" alt="Atletas correndo ao ar livre" className={styles.heroPhoto} fetchPriority="high"/>
        </div>
        <div className={styles.heroCopy}>
        <div className={styles.eyebrow}>Treinamento com IA</div>
        <h1>Seu próximo nível<br/><span>começa aqui.</span></h1>
        <p className={styles.lead}>Conheça a Ashley, sua treinadora pessoal com inteligência artificial. Treinamento, alimentação, saúde e desempenho em uma só experiência.</p>
        <div className={styles.priceBox}>
          <div className={styles.price}>{displayPrice ?? (loading ? "Consultando valor…" : "Preço indisponível")}{displayPrice && <small>/ mês</small>}</div>
          {pending === "cancelled" && <p className={styles.notice}>Pagamento cancelado.</p>}
          {pending === "processing" && <p className={styles.notice}>Estamos verificando sua assinatura.</p>}
          {offer?.restoreRequired && <p className={styles.notice}>Já existe uma assinatura Run Club. Restaure-a no app iOS antes de contratar novamente.</p>}
          {offer?.existing && !offer.active && !offer.restoreRequired && <p className={styles.notice}>Há uma assinatura em seu cadastro. Verifique o status antes de contratar outro plano.</p>}
          {offer?.preview && <p className={styles.notice}>{previewPrice ? "Preço de referência. Prévia sem cobrança; o preço real é confirmado no pagamento." : "Prévia de layout: nenhuma cobrança será realizada."}</p>}
          {error && <p className={styles.error} role="alert">{error}</p>}
          {priceFailed && !offer?.preview && <p className={styles.note}>Não foi possível consultar o preço atual. Tente novamente mais tarde.</p>}
          {canReview && (offer?.preview || (!offer?.existing && !offer?.restoreRequired)) ?
            <Link href={checkoutHref} className={styles.cta}>Conhecer a assinatura <ArrowRight size={17}/></Link> :
            <button type="button" disabled className={styles.cta}>Conhecer a assinatura <ArrowRight size={17}/></button>}
          <p className={styles.note + " " + styles.center}>Assinatura mensal com renovação automática. Cancele quando quiser.</p>
          {displayIos && <button className={styles.restore} type="button" disabled={restoring || Boolean(offer?.preview)} onClick={() => void restore()}>{restoring ? "Restaurando…" : "Restaurar compras"}</button>}
          {restoreError && <p className={styles.error} role="alert">{restoreError}</p>}
        </div>
        </div>
      </section>
      <section className={styles.section}>
        <h2>Conheça seu <span>coach.</span></h2>
        <div className={styles.features}>{features.map(({ image,title,description,position }) => <article key={title} className={styles.feature}>
          <div className={styles.featureImage}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={`Tela do ASHLAI Coach: ${title}`} loading="lazy" style={{objectPosition: "center " + position}}/>
          </div>
          <div className={styles.featureCopy}><h3>{title}</h3><p>{description}</p></div>
        </article>)}</div>
      </section>
      <footer className={styles.foot}><Link href="/privacy">Política de Privacidade</Link><Link href="/terms">Termos de Serviço</Link></footer>
      <p className={styles.note + " " + styles.center}>Orientações gerais de fitness e bem-estar. Não substitui aconselhamento médico.</p>
    </div>
  </main>;
}
