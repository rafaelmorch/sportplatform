"use client";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/600.css";
import "@fontsource/montserrat/700.css";
import { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { APPLE_PERFORMANCE_AI_PRODUCT_ID } from "@/lib/apple-iap-coach-v2-products";
import { COACH_PREVIEW_PRICE, getCoachOffer, restoreCoachApple, useCoachOffer, validateCoachAppleReceipt } from "../useCoachOffer";
import styles from "../subscription.module.css";

export default function CoachCheckout() {
  const router = useRouter();
  const params = useSearchParams();
  const { ios, offer, price, loading, error } = useCoachOffer();
  const [terms, setTerms] = useState(false);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const busy = useRef(false);
  useEffect(() => { if (offer?.active) router.replace(offer.healthCompleted ? "/performance-ai" : "/performance-ai/health"); }, [offer, router]);

  async function start(restoreOnly = false) { setMessage(restoreOnly ? "Restauração desativada na prévia." : "Pagamento desativado na prévia."); }
  const simulateIos = offer?.preview === true && params.get("preview") === "ios";
  const displayIos = ios || simulateIos;
  const previewPrice = Boolean(offer?.preview && (simulateIos && !ios || !price));
  const displayPrice = previewPrice ? COACH_PREVIEW_PRICE : price;
  const saleHref = simulateIos ? "/performance-ai/subscribe?preview=ios" : "/performance-ai/subscribe";
  const disabled = working || loading || !terms || !price || !offer || Boolean(error) || offer.preview || offer.active || offer.existing || offer.restoreRequired;
  return <main className={styles.page}><div className={styles.wrap}>
    <header className={styles.header}><Link href={saleHref} className={styles.back}><ArrowLeft size={15}/> Voltar aos benefícios</Link><div className={styles.wordmark}>ASHLAI<span> COACH</span></div></header>
    <h1 className={styles.checkoutTitle}>Sua assinatura.<br/><span>Seu ritmo.</span></h1>
    <p className={styles.lead}>Confira os detalhes antes de continuar para o pagamento seguro.</p>
    <section className={styles.detail}>
      <div className={styles.eyebrow}>Resumo da assinatura</div><h2>ASHLAI Coach Premium</h2>
      <div className={styles.row}><span>Mensalidade</span><strong>{displayPrice ? displayPrice + " / mês" : loading ? "Carregando…" : "Preço indisponível"}</strong></div>
      <div className={styles.row}><span>Frequência</span><strong>Mensal, renovação automática</strong></div>
      <div className={styles.row}><span>Cancelamento</span><strong>Cancele quando quiser</strong></div>
      <div className={styles.row}><span>Pagamento</span><strong>{displayIos ? "Apple App Store" : "Stripe"}</strong></div>
      <p className={styles.note}>A assinatura é renovada automaticamente até o cancelamento. Você pode cancelar futuras renovações e consultar as condições de pagamento e reembolso no respectivo serviço.</p>
    </section>
    <div className={styles.benefits}>{["Orientação personalizada","Plano de treinamento","Nutrição e saúde"].map(t => <span key={t}><Check size={15}/>{t}</span>)}</div>
    <label className={styles.consent}><input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)}/><span>Li e concordo com os <Link href="/terms" target="_blank">Termos de Serviço</Link> e a <Link href="/privacy" target="_blank">Política de Privacidade</Link>.</span></label>
    {offer?.preview && <p className={styles.notice}>{previewPrice ? "Preço de referência. Modo de visualização: o pagamento está desativado nesta prévia." : "Modo de visualização. O pagamento está desativado nesta prévia."}</p>}
    {offer?.restoreRequired && <p className={styles.notice}>Você já possui o Run Club. Restaure essa assinatura pelo app iOS.</p>}
    {offer?.existing && !offer.active && !offer.restoreRequired && <p className={styles.notice}>Já existe uma assinatura em seu cadastro. Consulte seu status antes de contratar outra.</p>}
    {(message || error) && <p className={styles.error} role="alert">{message || error}</p>}
    <button type="button" className={styles.cta} disabled={disabled} onClick={() => void start()}>{working ? "Processando…" : displayIos ? "Assinar pela Apple" : "Continuar para pagamento"} <ArrowRight size={17}/></button>
    {displayIos && <button type="button" disabled={working || loading || Boolean(offer?.preview)} onClick={() => void start(true)} className={styles.restore}>Restaurar compras</button>}
  </div></main>;
}
