import { NextResponse } from "next/server";
import { raceConfig, raceClients, RACE_SLUG, RACE_URL, SUBTOTAL, TAX, TOTAL } from "@/lib/race-2027-payments";
import type { RaceMode } from "@/lib/race-2027-payments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  const c=raceConfig();
  return NextResponse.json({enabled:c.enabled,modes:c.enabled ? c.modes : [],subtotal_cents:SUBTOTAL,tax_cents:TAX,total_cents:TOTAL},{headers:{"Cache-Control":"no-store"}});
}

export async function POST(req: Request) {
  if (!raceConfig().enabled) return NextResponse.json({error:"As inscrições pagas ainda não estão abertas."},{status:503});
  try {
    const token=req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return NextResponse.json({error:"Entre com sua conta LET’S GO."},{status:401});
    const {c,stripe,db}=raceClients();
    const {data:{user},error:authError}=await db.auth.getUser(token);
    if(authError || !user) return NextResponse.json({error:"Entre novamente com sua conta LET’S GO."},{status:401});
    const body=await req.json().catch(()=>null);
    const mode:RaceMode=body?.mode;
    if(!c.modes.includes(mode)) return NextResponse.json({error:"Pagamento ainda indisponível para esta modalidade."},{status:400});
    const {error:interestError}=await db.from("running_event_interest").upsert({event_slug:RACE_SLUG,user_id:user.id,participation_mode:mode},{onConflict:"event_slug,user_id"});
    if(interestError) throw new Error("Interest write failed");
    const {error:insertError}=await db.from("running_event_payments").upsert({event_slug:RACE_SLUG,user_id:user.id,participation_mode:mode,subtotal_cents:SUBTOTAL,tax_cents:TAX,total_cents:TOTAL},{onConflict:"event_slug,user_id",ignoreDuplicates:true});
    if(insertError) throw new Error("Order initialization failed");
    const {data:order,error:orderError}=await db.from("running_event_payments").select("*").eq("event_slug",RACE_SLUG).eq("user_id",user.id).single();
    if(orderError||!order) throw new Error("Order lookup failed");
    if(order.status==="paid") return NextResponse.json({status:"paid"});
    if(order.participation_mode!==mode) return NextResponse.json({error:"Já existe uma inscrição de pagamento para outra modalidade. Entre em contato com a organização antes de mudar."},{status:409});
    let oldSession=order.stripe_checkout_session_id as string|null;
    if(oldSession){
      const previous=await stripe.checkout.sessions.retrieve(oldSession);
      if(previous.payment_status==="paid" || order.status==="processing" || (previous.status==="complete" && order.status!=="failed")) return NextResponse.json({status:"processing"});
      if(previous.status==="open" && previous.url) return NextResponse.json({url:previous.url});
      if(previous.status!=="expired" && order.status!=="failed") return NextResponse.json({error:"O pagamento anterior ainda está sendo processado."},{status:409});
    }
    const [price,taxRate]=await Promise.all([stripe.prices.retrieve(c.price!),stripe.taxRates.retrieve(c.rate!)]);
    if(!price.active||price.unit_amount!==SUBTOTAL||price.currency!=="usd"||price.type!=="one_time"||!taxRate.active||taxRate.inclusive||Number(taxRate.percentage)!==6.5) throw new Error("Stripe pricing mismatch");
    const session=await stripe.checkout.sessions.create({
      mode:"payment",
      line_items:[{price:c.price!,quantity:1,tax_rates:[c.rate!]}],
      client_reference_id:order.id,
      customer_email:user.email||undefined,
      metadata:{race_event:RACE_SLUG,order_id:order.id},
      payment_intent_data:{metadata:{race_event:RACE_SLUG,order_id:order.id}},
      success_url:RACE_URL+"?checkout=success#inscricao",
      cancel_url:RACE_URL+"?checkout=cancel#inscricao",
    },{idempotencyKey:"race27:"+order.id+":"+(oldSession||"first")});
    if(session.amount_total!==TOTAL||session.amount_subtotal!==SUBTOTAL||session.total_details?.amount_tax!==TAX||!session.url) {
      if(session.status==="open") await stripe.checkout.sessions.expire(session.id);
      throw new Error("Unexpected checkout total");
    }
    const {error:saveError}=await db.from("running_event_payments").update({stripe_checkout_session_id:session.id,status:"pending"}).eq("id",order.id).neq("status","paid");
    if(saveError) throw new Error("Cannot store Checkout Session");
    return NextResponse.json({url:session.url});
  } catch {
    return NextResponse.json({error:"Não foi possível iniciar o pagamento. Nenhuma cobrança foi iniciada nesta página; tente novamente."},{status:500});
  }
}
