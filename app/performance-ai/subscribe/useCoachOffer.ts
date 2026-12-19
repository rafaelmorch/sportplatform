"use client";
import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { APPLE_PERFORMANCE_AI_PRODUCT_ID, isAppleCoachProduct } from "@/lib/apple-iap-coach-v2-products";

// Only for non-billable design previews. Real charges always use the provider's live price.
export const COACH_PREVIEW_PRICE = "US$ 9,99";

export type CoachOffer = { active: boolean; healthCompleted: boolean; existing: boolean; restoreRequired: boolean; preview: boolean; webPrice: string | null };

export async function getCoachOffer(ios: boolean, token?: string): Promise<CoachOffer> {
  const response = await fetch("/api/performance-ai/subscription-offer?channel=" + (ios ? "apple" : "web"), {
    headers: token ? { Authorization: "Bearer " + token } : {}, cache: "no-store",
  });
  if (!response.ok) throw new Error("Não foi possível verificar a assinatura. Tente novamente.");
  return response.json();
}
export function useCoachOffer() {
  const [ios, setIos] = useState(false);
  const [offer, setOffer] = useState<CoachOffer | null>(null);
  const [applePrice, setApplePrice] = useState<string | null>(null);
  const [priceFailed, setPriceFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const native = Capacitor.isNativePlatform() && Capacitor.getPlatform() === "ios";
    setIos(native);
    void (async () => {
      try {
        const { data, error: sessionError } = await supabaseBrowser.auth.getSession();
        if (sessionError) throw sessionError;
        const result = await getCoachOffer(native, data.session?.access_token);
        if (live) setOffer(result);
        if (native) {
          try {
            if (!Capacitor.isPluginAvailable("NativePurchases")) throw new Error("StoreKit unavailable");
            const { NativePurchases, PURCHASE_TYPE } = await import("@capgo/native-purchases");
            const { products } = await NativePurchases.getProducts({ productIdentifiers: [APPLE_PERFORMANCE_AI_PRODUCT_ID], productType: PURCHASE_TYPE.SUBS });
            const price = products.find(p => p.identifier === APPLE_PERFORMANCE_AI_PRODUCT_ID)?.priceString;
            if (!price) throw new Error("Product unavailable");
            if (live) setApplePrice(price);
          } catch { if (live) setPriceFailed(true); }
        } else if (!result.webPrice && live) setPriceFailed(true);
      } catch (err) { if (live) setError(err instanceof Error ? err.message : "Não foi possível carregar a assinatura."); }
      finally { if (live) setLoading(false); }
    })();
    return () => { live = false; };
  }, []);
  return { ios, offer, price: ios ? applePrice : offer?.webPrice ?? null, loading, priceFailed, error };
}

export async function validateCoachAppleReceipt(jwsRepresentation: string, accessToken: string) {
  const response = await fetch("/api/apple-iap/performance-ai/validate", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
    body: JSON.stringify({ jwsRepresentation }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // Expired purchases may be followed by a new purchase. Other errors must
    // stop the flow, rather than risk charging a different account twice.
    if (response.status === 400 && data?.error === "Apple subscription is not active.") return false;
    throw new Error(data?.error || "Não foi possível validar sua compra Apple.");
  }
  return data?.success === true;
}
export async function restoreCoachApple(accessToken: string, prompt: boolean) {
  const { NativePurchases, PURCHASE_TYPE } = await import("@capgo/native-purchases");
  if (prompt) await NativePurchases.restorePurchases();
  const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.SUBS });
  for (const purchase of purchases) {
    if (!isAppleCoachProduct(purchase.productIdentifier)) continue;
    if (!purchase.jwsRepresentation) throw new Error("Não foi possível verificar uma compra anterior. Use Restaurar compras.");
    if (await validateCoachAppleReceipt(purchase.jwsRepresentation, accessToken)) {
      // A restored transaction may already have been finished by StoreKit.
      // The entitlement is already verified server-side; retry finishing only if needed.
      if (purchase.transactionId) await NativePurchases.acknowledgePurchase({ purchaseToken: purchase.transactionId }).catch(() => {});
      return true;
    }
  }
  return false;
}
