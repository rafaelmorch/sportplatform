import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { raceClients, RACE_SLUG, SUBTOTAL, TAX, TOTAL } from "@/lib/race-2027-payments";

export const runtime = "nodejs";
export async function POST(req: Request) {
  const signature=req.headers.get("stripe-signature");
  if(!signature) return NextResponse.json({error:"Missing signature"},{status:400});
  try{
    const {c,stripe,db}=raceClients();
    if(!c.webhook) return NextResponse.json({error:"Webhook not configured"},{status:503});
    let event:Stripe.Event;
    try {event=stripe.webhooks.constructEvent(await req.text(),signature,c.webhook);}
    catch {return NextResponse.json({error:"Invalid signature"},{status:400});}
    if(!["checkout.session.completed","checkout.session.async_payment_succeeded","checkout.session.async_payment_failed","checkout.session.expired"].includes(event.type)) return NextResponse.json({received:true});
    const session=event.data.object as Stripe.Checkout.Session;
    if(session.mode!=="payment"||session.metadata?.race_event!==RACE_SLUG||!session.metadata.order_id) return NextResponse.json({received:true});
    const orderId=session.metadata.order_id;
    if(session.client_reference_id!==orderId||session.currency!=="usd"||session.amount_total!==TOTAL||session.amount_subtotal!==SUBTOTAL||session.total_details?.amount_tax!==TAX) return NextResponse.json({error:"Unexpected race payment details"},{status:400});
    const {data:order,error:lookupError}=await db.from("running_event_payments").select("id,status,stripe_checkout_session_id").eq("id",orderId).eq("event_slug",RACE_SLUG).maybeSingle();
    if(lookupError) throw new Error("Order lookup failed");
    if(!order) return NextResponse.json({error:"Order not found"},{status:500});
    if(order.stripe_checkout_session_id!==session.id) return NextResponse.json({received:true});
    if(order.status==="paid") return NextResponse.json({received:true});
    let status="processing";
    if((event.type==="checkout.session.completed"||event.type==="checkout.session.async_payment_succeeded") && session.payment_status==="paid") status="paid";
    else if(event.type==="checkout.session.async_payment_failed") status="failed";
    else if(event.type==="checkout.session.expired") status="expired";
    const {error}=await db.from("running_event_payments").update({
      status,
      ...(status==="paid" ? {paid_at:new Date().toISOString(),stripe_payment_intent_id:typeof session.payment_intent==="string"?session.payment_intent:session.payment_intent?.id||null} : {})
    }).eq("id",orderId).eq("stripe_checkout_session_id",session.id).neq("status","paid");
    if(error) throw new Error("Payment update failed");
    return NextResponse.json({received:true});
  }catch{return NextResponse.json({error:"Race webhook failed"},{status:500});}
}
