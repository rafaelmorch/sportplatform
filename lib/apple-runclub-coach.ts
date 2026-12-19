import type { SupabaseClient } from "@supabase/supabase-js";
import { APPLE_RUN_CLUB_COMMUNITY_ID, APPLE_RUN_CLUB_PRODUCT_ID } from "@/lib/apple-iap-coach-v2-products";

const fields = "user_id,status,subscription_status,current_period_end,apple_product_id,apple_transaction_id,apple_original_transaction_id,apple_environment,apple_app_account_token";

export async function findLegacyRunClubTransaction(db: SupabaseClient, original: string, environment: string) {
  const { data, error } = await db.from("app_membership_requests").select(fields)
    .eq("community_id", APPLE_RUN_CLUB_COMMUNITY_ID)
    .eq("payment_provider", "apple").eq("apple_product_id", APPLE_RUN_CLUB_PRODUCT_ID)
    .eq("apple_original_transaction_id", original).eq("apple_environment", environment).maybeSingle();
  if (error) throw error;
  return data;
}

export async function appleTransactionWasRevoked(db: SupabaseClient, transactionId: string) {
  const { data, error } = await db.rpc("apple_iap_transaction_was_revoked", { p_transaction_id: transactionId });
  if (error) throw error;
  return data === true;
}

// The old notification RPC updates the community row first when both rows
// exist. Synchronize the matching Coach entitlement from that verified row.
// Never create a second billing transaction or extend access from an old event.
export async function syncExistingRunClubCoach(db: SupabaseClient, original: string, environment: string) {
  const member = await findLegacyRunClubTransaction(db, original, environment);
  if (!member || !member.apple_transaction_id || !member.current_period_end ||
      member.apple_app_account_token !== member.user_id) return;
  const { data: coach, error: readError } = await db.from("performance_ai_subscriptions")
    .select("id,user_id,status,current_period_end,apple_transaction_id,apple_app_account_token")
    .eq("apple_original_transaction_id", original)
    .eq("apple_product_id", APPLE_RUN_CLUB_PRODUCT_ID)
    .eq("apple_environment", environment).maybeSingle();
  if (readError) throw readError;
  if (!coach) return;
  if (coach.user_id !== member.user_id || coach.apple_app_account_token !== member.user_id) throw new Error("Apple subscription owner mismatch");
  const memberExpiry = Date.parse(member.current_period_end);
  const coachExpiry = coach.current_period_end ? Date.parse(coach.current_period_end) : 0;
  if (!Number.isFinite(memberExpiry) || coachExpiry > memberExpiry) return;
  const revoked = await appleTransactionWasRevoked(db, member.apple_transaction_id);
  const active = !revoked && member.status === "active" && member.subscription_status === "active" && memberExpiry > Date.now();
  if (active && (coach.status === "revoked" || coach.status === "refunded") &&
      coach.apple_transaction_id === member.apple_transaction_id) return;
  const nextStatus = active ? "active" : revoked || member.status === "revoked" || member.status === "refunded" ? "revoked" : "expired";
  if (coach.status === nextStatus && coach.apple_transaction_id === member.apple_transaction_id && coachExpiry === memberExpiry) return;
  // Compare and swap: a concurrent restore/renewal cannot be overwritten. A failed
  // CAS is returned as a retryable notification instead of clobbering newer data.
  let update = db.from("performance_ai_subscriptions").update({
    status: nextStatus, current_period_end: member.current_period_end,
    apple_transaction_id: member.apple_transaction_id, updated_at: new Date().toISOString(),
  }).eq("id", coach.id).eq("user_id", member.user_id)
    .eq("apple_app_account_token", member.user_id).eq("status", coach.status);
  update = coach.apple_transaction_id ? update.eq("apple_transaction_id", coach.apple_transaction_id) : update.is("apple_transaction_id", null);
  update = coach.current_period_end ? update.eq("current_period_end", coach.current_period_end) : update.is("current_period_end", null);
  const { data: updated, error: updateError } = await update.select("id");
  if (updateError || updated?.length !== 1) throw updateError ?? new Error("Concurrent subscription change; retry");
}
