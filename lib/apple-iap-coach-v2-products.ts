export const APPLE_RUN_CLUB_COMMUNITY_ID = "a6dcbf1d-b7d3-4f70-a048-6f73bb46d1a1";
export const APPLE_RUN_CLUB_PRODUCT_ID = "com.sportsplatform.community.runclub.monthly";

export const APPLE_COMMUNITY_PRODUCTS: Record<string, string> = {
  [APPLE_RUN_CLUB_COMMUNITY_ID]: APPLE_RUN_CLUB_PRODUCT_ID,
  "5a28cc51-600b-4740-a2a4-25f6c8bf36ab": "com.sportsplatform.community.triathlon.monthly",
};

// StoreKit products belong to this app's bundle ID, not the standalone ASHLAI app.
export const APPLE_LEGACY_PERFORMANCE_AI_PRODUCT_ID = "com.sportsplatform.performanceai.subscription.monthly";
export const APPLE_PERFORMANCE_AI_PRODUCT_ID = APPLE_RUN_CLUB_PRODUCT_ID;
export const APPLE_PERFORMANCE_AI_PRODUCT_IDS = [
  APPLE_PERFORMANCE_AI_PRODUCT_ID,
  APPLE_LEGACY_PERFORMANCE_AI_PRODUCT_ID,
] as const;
export function isAppleCoachProduct(value: unknown): value is (typeof APPLE_PERFORMANCE_AI_PRODUCT_IDS)[number] {
  return typeof value === "string" && APPLE_PERFORMANCE_AI_PRODUCT_IDS.some(id => id === value);
}
