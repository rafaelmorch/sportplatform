import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Plataforma Sports v2 rollout.
 *
 * Safe default: keep the existing experience.
 * This module does not create tables or change existing routes.
 * Expected future table:
 *   public.app_feature_flags(key text primary key, enabled boolean not null)
 *
 * Configure SELECT access through RLS before enabling rollout.
 */
export const SPORTS_V2_FLAG = "sports_platform_v2";

export async function isSportsV2Enabled(
  supabase: SupabaseClient,
): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from("app_feature_flags")
      .select("enabled")
      .eq("key", SPORTS_V2_FLAG)
      .maybeSingle();

    if (error) return false;
    return data?.enabled === true;
  } catch {
    return false;
  }
}
