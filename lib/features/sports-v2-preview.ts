import type { SupabaseClient, User } from "@supabase/supabase-js";

export const SPORTS_V2_ADMIN_EMAIL = "rmorch@platformsports.app";

export function isSportsV2Admin(user: User | null | undefined): user is User {
  return Boolean(user?.email_confirmed_at && user?.email?.toLowerCase() === SPORTS_V2_ADMIN_EMAIL);
}

export async function isSportsV2PreviewEnabled(supabase: SupabaseClient, user: User | null | undefined) {
  if (!isSportsV2Admin(user)) return false;
  const { data, error } = await supabase.from("sports_v2_preview_preferences")
    .select("enabled").eq("user_id", user.id).maybeSingle();
  return !error && data?.enabled === true;
}
