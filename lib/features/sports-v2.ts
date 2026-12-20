import type { SupabaseClient } from "@supabase/supabase-js";

export const SPORTS_V2_FLAG = "sports_platform_v2";
export const SPORTS_V2_GLOBAL_CACHE = "sports-v2-global-mode";
export const SPORTS_V2_GLOBAL_CHANGED_EVENT = "sports-v2-global-changed";

export async function readSportsV2GlobalFlag(supabase: SupabaseClient): Promise<boolean> {
  const { data, error } = await supabase.from("app_feature_flags").select("enabled").eq("key", SPORTS_V2_FLAG).single();
  if (error) throw error;
  return data?.enabled === true;
}
export async function isSportsV2Enabled(supabase: SupabaseClient): Promise<boolean> {
  try { return await readSportsV2GlobalFlag(supabase); }
  catch { return false; }
}

// Public display preference only; no authorization is derived from local storage.
export function getCachedSportsV2GlobalFlag(): boolean | null {
  try {
    if (typeof window === "undefined") return null;
    const value = window.localStorage.getItem(SPORTS_V2_GLOBAL_CACHE);
    return value === "v2" ? true : value === "legacy" ? false : null;
  } catch { return null; }
}
export function cacheSportsV2GlobalFlag(enabled: boolean) {
  try { if (typeof window !== "undefined") window.localStorage.setItem(SPORTS_V2_GLOBAL_CACHE, enabled ? "v2" : "legacy"); } catch {}
}
