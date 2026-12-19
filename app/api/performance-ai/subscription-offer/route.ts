import { isSportsV2PreviewEnabled } from "@/lib/features/sports-v2-preview";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";
import { APPLE_RUN_CLUB_COMMUNITY_ID, APPLE_RUN_CLUB_PRODUCT_ID } from "@/lib/apple-iap-coach-v2-products";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  const preview = true;
  const authorization = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!authorization) return NextResponse.json({ error: "Sessão necessária." }, { status: 401 });
  const apple = new URL(req.url).searchParams.get("channel") === "apple";
  let webPrice: string | null = null;
  // Preserve the existing Stripe product and price. Do not copy ASHLAI's web price.
  if (!apple) {
    const secret = process.env.STRIPE_SECRET_KEY?.trim();
    const priceId = process.env.STRIPE_PERFORMANCE_AI_PRICE_ID?.trim();
    if (secret && priceId) {
      try {
        const p = await new Stripe(secret).prices.retrieve(priceId);
        if (p.active && p.currency === "usd" && p.unit_amount != null &&
            p.recurring?.interval === "month" && p.recurring.interval_count === 1) {
          webPrice = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(p.unit_amount / 100) + " USD";
        }
      } catch { /* An unavailable price must not turn into a guessed amount. */ }
    }
  }
  let active = false, healthCompleted = false, existing = false, restoreRequired = false;
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (token) {
    const url = process.env.SUPABASE_URL?.trim(), key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (!url || !key) return NextResponse.json({ error: "Não foi possível verificar a assinatura." }, { status: 503 });
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await db.auth.getUser(token);
    if (authError || !user) return NextResponse.json({ error: "Sessão inválida." }, { status: 401 });
    if (!await isSportsV2PreviewEnabled(db,user)) return NextResponse.json({ error: "Prévia indisponível." }, { status: 403 });
    const { data: subscriptions, error: subError } = await db.from("performance_ai_subscriptions")
      .select("status,current_period_end,answers_certified,waiver_accepted,health_form_completed_at")
      .eq("user_id", user.id).in("status", ["active", "trialing", "past_due", "incomplete"]).order("created_at", { ascending: false });
    if (subError) return NextResponse.json({ error: "Não foi possível verificar a assinatura." }, { status: 503 });
    const periodValid = (end: string | null) => !!end && Date.parse(end) > Date.now();
    const entitlement = subscriptions?.find(s => s.status === "active" && periodValid(s.current_period_end));
    active = Boolean(entitlement);
    healthCompleted = Boolean(entitlement?.answers_certified && entitlement.waiver_accepted && entitlement.health_form_completed_at);
    existing = Boolean(subscriptions?.some(s => s.status === "active" || s.status === "trialing" || s.status === "past_due" || s.status === "incomplete"));
    const { data: legacy, error: legacyError } = await db.from("app_membership_requests").select("id")
      .eq("user_id", user.id).eq("community_id", APPLE_RUN_CLUB_COMMUNITY_ID).eq("payment_provider", "apple")
      .eq("apple_product_id", APPLE_RUN_CLUB_PRODUCT_ID).eq("status", "active").eq("subscription_status", "active")
      .gt("current_period_end", new Date().toISOString()).limit(1).maybeSingle();
    if (legacyError) return NextResponse.json({ error: "Não foi possível verificar a assinatura existente." }, { status: 503 });
    restoreRequired = !active && Boolean(legacy);
  }
  return NextResponse.json({ active, healthCompleted, existing, restoreRequired, webPrice, preview }, { headers: { "Cache-Control": "private, no-store" } });
}
