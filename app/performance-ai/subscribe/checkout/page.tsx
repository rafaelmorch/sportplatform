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
import { APPLE_PERFORMANCE_AI_PRODUCT_ID } from "@/lib/apple-iap-products";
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
  useEffect(() => { if (offer?.active && !offer.preview) router.replace(offer.healthCompleted ? "/performance-ai" : "/performance-ai/health"); }, [offer, router]);

  async function start(restoreOnly = false) {
    if (busy.current || offer?.preview || (!restoreOnly && (!terms || !price))) return;
    busy.current = true; setWorking(true); setMessage(null);
    try {
      const { data, error: sessionError } = await supabaseBrowser.auth.getSession();
      if (sessionError) throw sessionError;
      const session = data.session;
      if (!session) { router.push("/login"); return; }
      const token = session.access_token;
      const nativeIos = Capacitor.isNativePlatform() && Capacitor.getPlatform() === "ios";
      const latest = await getCoachOffer(nativeIos, token);
      if (latest.preview) throw new Error("Pagamento desativado na prévia.");
      if (latest.active) { router.replace(latest.healthCompleted ? "/performance-ai" : "/performance-ai/health"); return; }
      if (nativeIos) {
        if (!Capacitor.isPluginAvailable("NativePurchases")) throw new Error("Compras Apple indisponíveis. Atualize o aplicativo.");
        // Check for existing StoreKit subscriptions before showing a new purchase.
        if (await restoreCoachApple(token, restoreOnly)) { router.replace("/performance-ai"); return; }
        if (restoreOnly || latest.restoreRequired) throw new Error("Nenhuma compra ativa foi restaurada. Verifique sua conta Apple antes de contratar.");
        if (latest.existing) throw new Error("Existe uma assinatura em seu cadastro. Verifique seu status antes de contratar novamente.");
        const { NativePurchases, PURCHASE_TYPE } = await import("@capgo/native-purchases");
        const { products } = await NativePurchases.getProducts({ productIdentifiers: [APPLE_PERFORMANCE_AI_PRODUCT_ID], productType: PURCHASE_TYPE.SUBS });
        const product = products.find(p => p.identifier === APPLE_PERFORMANCE_AI_PRODUCT_ID);
        if (!product?.priceString || product.priceString !== price) throw new Error("O preço da Apple mudou ou está indisponível. Atualize esta página.");
        const purchase = await NativePurchases.purchaseProduct({ productIdentifier: APPLE_PERFORMANCE_AI_PRODUCT_ID, productType: PURCHASE_TYPE.SUBS, appAccountToken: session.user.id, autoAcknowledgePurchases: false });
        if (!purchase.jwsRepresentation || !await validateCoachAppleReceipt(purchase.jwsRepresentation, token)) throw new Error("A assinatura ainda não foi validada. Use Restaurar compras para recuperar uma compra concluída.");
        await NativePurchases.acknowledgePurchase({ purchaseToken: purchase.transactionId });
        router.replace("/performance-ai");
        return;
      }
      if (restoreOnly || latest.restoreRequired || latest.existing) throw new Error("Já existe uma assinatura. Verifique seu status ou restaure a compra no app iOS.");
      if (!latest.webPrice || latest.webPrice !== price) throw new Error("O preço foi atualizado ou está indisponível. Atualize a página.");
      const response = await fetch("/api/performance-ai/create-checkout", { method: "POST", headers: { Authorization: "Bearer " + token } });
      const result = await response.json().catch(() => null);
      if (!response.ok || typeof result?.url !== "string") throw new Error(result?.error || "Não foi possível iniciar o pagamento.");
      if (Capacitor.isNativePlatform()) { const { Browser } = await import("@capacitor/browser"); await Browser.open({ url: result.url }); }
      else window.location.assign(result.url);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Não foi possível iniciar o pagamento."); }
    finally { busy.current = false; setWorking(false); }
  }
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
