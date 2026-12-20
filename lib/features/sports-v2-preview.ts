import type { SupabaseClient, User } from "@supabase/supabase-js";

export const SPORTS_V2_ADMIN_EMAIL = "rmorch@platformsports.app";
export const SPORTS_V2_LAST_MODE_KEY = "sports-v2-last-authorized-mode";

export function isSportsV2Admin(user: User | null | undefined): user is User {
  return Boolean(user?.email_confirmed_at && user?.email?.toLowerCase() === SPORTS_V2_ADMIN_EMAIL);
}

// A non-sensitive device hint used ONLY to choose the login screen after logout.
// It never authorizes preview access; the verified account and database decide.
export function lastSportsV2ModeWasEnabled() {
  try { return typeof window !== "undefined" && window.localStorage.getItem(SPORTS_V2_LAST_MODE_KEY) === "v2"; }
  catch { return false; }
}

export function rememberSportsV2Mode(enabled: boolean) {
  try {
    if (typeof window === "undefined") return;
    if (enabled) window.localStorage.setItem(SPORTS_V2_LAST_MODE_KEY, "v2");
    else window.localStorage.removeItem(SPORTS_V2_LAST_MODE_KEY);
  } catch { /* Storage can be unavailable. The database remains authoritative. */ }
}

export async function readSportsV2PreviewPreference(supabase: SupabaseClient, user: User | null | undefined) {
  if (!isSportsV2Admin(user)) return false;
  const { data, error } = await supabase.from("sports_v2_preview_preferences")
    .select("enabled").eq("user_id", user.id).maybeSingle();
  if (error) throw error;
  return data?.enabled === true;
}

export async function isSportsV2PreviewEnabled(supabase: SupabaseClient, user: User | null | undefined) {
  try { return await readSportsV2PreviewPreference(supabase, user); }
  catch { return false; }
}
