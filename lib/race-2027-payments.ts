import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

export const RACE_SLUG = "corrida-2027";
// Registration advertised at US$ 89.90, including the existing 6.5% tax.
export const SUBTOTAL = 8441;
export const TAX = Math.round(SUBTOTAL * 65 / 1000);
export const TOTAL = SUBTOTAL + TAX;
export const RACE_URL = "https://www.sportsplatform.app/events/corrida-2027";
export type RaceMode = "presencial" | "virtual";

export function raceConfig() {
  const price = process.env.RACE2027_STRIPE_PRICE_ID?.trim();
  const rate = process.env.RACE2027_STRIPE_TAX_RATE_ID?.trim();
  const webhook = process.env.RACE2027_STRIPE_WEBHOOK_SECRET?.trim();
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  const modes = (process.env.RACE2027_PAYMENT_MODES || "presencial").split(",").map(x=>x.trim()).filter((x): x is RaceMode => x==="presencial" || x==="virtual");
  const url = process.env.SUPABASE_URL?.trim();
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const enabled = process.env.RACE2027_PAYMENTS_ENABLED==="true" && !!(price && rate && webhook && key && url && service) && modes.length>0;
  return {enabled,price,rate,webhook,key,modes,url,service};
}
export function raceClients() {
  const c=raceConfig();
  if(!c.key || !c.url || !c.service) throw new Error("Race payment server not configured");
  return {c,stripe:new Stripe(c.key),db:createClient(c.url,c.service,{auth:{persistSession:false,autoRefreshToken:false}})};
}
