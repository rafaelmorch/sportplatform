import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { APPLE_RUN_CLUB_COMMUNITY_ID, APPLE_RUN_CLUB_PRODUCT_ID } from "@/lib/apple-iap-products";

export async function POST(req: Request) {
  if (process.env.VERCEL_ENV === "preview") return NextResponse.json({ error: "Pagamento desativado na prévia." }, { status: 403 });
  try {
    const stripeSecretKey =
      process.env.STRIPE_SECRET_KEY?.trim();

    const priceId =
      process.env.STRIPE_PERFORMANCE_AI_PRICE_ID?.trim();

    const supabaseUrl =
      process.env.SUPABASE_URL?.trim();

    const supabaseServiceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!stripeSecretKey) {
      return NextResponse.json(
        { error: "Missing STRIPE_SECRET_KEY." },
        { status: 500 }
      );
    }

    if (!priceId) {
      return NextResponse.json(
        {
          error:
            "Missing STRIPE_PERFORMANCE_AI_PRICE_ID.",
        },
        { status: 500 }
      );
    }

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return NextResponse.json(
        {
          error:
            "Missing Supabase server configuration.",
        },
        { status: 500 }
      );
    }

    const authorization =
      req.headers.get("authorization") ?? "";

    const accessToken =
      authorization.startsWith("Bearer ")
        ? authorization.slice(7).trim()
        : "";

    if (!accessToken) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const supabase = createClient(
      supabaseUrl,
      supabaseServiceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const {
      data: authData,
      error: authError,
    } = await supabase.auth.getUser(accessToken);

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Invalid or expired session." },
        { status: 401 }
      );
    }

    const user = authData.user;

    const { data: existingSubscription, error: subscriptionError } =
      await supabase
        .from("performance_ai_subscriptions")
        .select(
          "id, status, stripe_customer_id, stripe_subscription_id"
        )
        .eq("user_id", user.id)
        .in("status", [
          "active",
          "trialing",
          "past_due",
          "incomplete",
        ])
        .order("created_at", {
          ascending: false,
        })
        .limit(1)
        .maybeSingle();

    if (subscriptionError) return NextResponse.json({ error: "Não foi possível verificar a assinatura." }, { status: 503 });
    const { data: existingRunClub, error: runClubError } = await supabase.from("app_membership_requests").select("id")
      .eq("user_id", user.id).eq("community_id", APPLE_RUN_CLUB_COMMUNITY_ID).eq("payment_provider", "apple")
      .eq("apple_product_id", APPLE_RUN_CLUB_PRODUCT_ID).eq("status", "active").eq("subscription_status", "active")
      .gt("current_period_end", new Date().toISOString()).limit(1).maybeSingle();
    if (runClubError) return NextResponse.json({ error: "Não foi possível verificar a assinatura." }, { status: 503 });
    if (existingRunClub) return NextResponse.json({ error: "Você já possui uma assinatura Run Club. Restaure-a no app iOS antes de contratar outro plano." }, { status: 409 });

    if (existingSubscription && ["active", "trialing", "past_due", "incomplete"].includes(existingSubscription.status)) {
      return NextResponse.json(
        {
          error:
            "Você já possui uma assinatura ativa do Performance AI Coach.",
        },
        { status: 409 }
      );
    }

    const stripe = new Stripe(stripeSecretKey);

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      "https://www.sportsplatform.app";

    const session =
      await stripe.checkout.sessions.create({
        mode: "subscription",

        payment_method_types: ["card"],

        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],

        success_url:
          `${appUrl}/mobile/stripe/success` +
          "?destination=%2Fperformance-ai%2Fhealth&payment=success&session_id={CHECKOUT_SESSION_ID}",

        cancel_url:
          `${appUrl}/mobile/stripe/cancel` +
          "?destination=%2Fperformance-ai%2Fsubscribe&payment=cancelled",

        client_reference_id: user.id,

        customer_email:
          existingSubscription?.stripe_customer_id
            ? undefined
            : user.email ?? undefined,

        customer:
          existingSubscription?.stripe_customer_id ??
          undefined,

        metadata: {
          product: "performance_ai",
          user_id: user.id,
        },

        subscription_data: {
          metadata: {
            product: "performance_ai",
            user_id: user.id,
          },
        },

        allow_promotion_codes: false,
      });

    if (!session.url) {
      return NextResponse.json(
        {
          error:
            "O Stripe não retornou a URL do checkout.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      url: session.url,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Unexpected checkout error.";

    console.error(
      "Performance AI checkout error:",
      message
    );

    return NextResponse.json(
      {
        error:
          "Não foi possível iniciar o pagamento do Performance AI Coach.",
      },
      { status: 500 }
    );
  }
}



