"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { readSportsV2GlobalFlag, cacheSportsV2GlobalFlag, getCachedSportsV2GlobalFlag, SPORTS_V2_GLOBAL_CHANGED_EVENT } from "@/lib/features/sports-v2";
import SportsV2Navbar from "@/components/sports-v2/SportsV2Navbar";
import { CoachV2NavigationContext } from "@/lib/features/coach-navigation";
import BottomNavbar from "@/components/BottomNavbar";
import Header from "@/components/Header";
import RouteLoading from "@/components/RouteLoading";
import CapacitorAndroidFix from "./CapacitorAndroidFix";
import CapacitorDeepLinkHandler from "./CapacitorDeepLinkHandler";

const LEGACY_DESTINATIONS: Record<string, string> = {
  "/intro": "/sports-v2/events",
  "/events": "/sports-v2/events",
  "/feed": "/sports-v2/community/inside",
  "/groups": "/sports-v2/community",
  "/activities": "/sports-v2/community/inside?tab=trainings",
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isSportsV2 = pathname === "/sports-v2" || pathname.startsWith("/sports-v2/");
  const isCoachDemo = pathname === "/coach-chat-demo";
  const isNewCheckout = pathname === "/performance-ai/subscribe/checkout";
  const isPerformanceAI = pathname === "/performance-ai" || pathname.startsWith("/performance-ai/");
  const legacyDestination = LEGACY_DESTINATIONS[pathname];
  const [globalEnabled, setGlobalEnabled] = useState<boolean | null>(null);
  const protectedPage = isSportsV2 || isCoachDemo || isNewCheckout;

  useEffect(() => {
    let alive = true;
    let generation = 0;
    async function refresh() {
      const current = ++generation;
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const enabled = await Promise.race([
          readSportsV2GlobalFlag(supabaseBrowser),
          new Promise<boolean>((_, reject) => { timer = setTimeout(() => reject(new Error("Version check timed out")), 6000); }),
        ]);
        if (!alive || current !== generation) return;
        cacheSportsV2GlobalFlag(enabled);
        setGlobalEnabled(enabled);
      } catch {
        if (!alive || current !== generation) return;
        // A failed refresh is NOT a global mode change. Use the last confirmed
        // public UI choice only for presentation; private APIs verify access.
        setGlobalEnabled(previous => previous ?? getCachedSportsV2GlobalFlag() ?? false);
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    const onResume = () => { if (document.visibilityState !== "hidden") void refresh(); };
    window.addEventListener("focus", onResume);
    window.addEventListener("pageshow", onResume);
    window.addEventListener(SPORTS_V2_GLOBAL_CHANGED_EVENT, onResume);
    document.addEventListener("visibilitychange", onResume);
    const timer = setInterval(onResume, 30000);
    void refresh();
    return () => {
      alive = false; generation++;
      clearInterval(timer);
      window.removeEventListener("focus", onResume);
      window.removeEventListener("pageshow", onResume);
      window.removeEventListener(SPORTS_V2_GLOBAL_CHANGED_EVENT, onResume);
      document.removeEventListener("visibilitychange", onResume);
    };
  }, []);

  const redirect = globalEnabled === true && legacyDestination ? legacyDestination
    : globalEnabled === false && (isSportsV2 || isCoachDemo) ? "/intro"
    : globalEnabled === false && isNewCheckout ? "/performance-ai/subscribe"
    : null;
  useEffect(() => { if (redirect) router.replace(redirect); }, [redirect, router]);

  useEffect(() => {
    const background = isPerformanceAI || isCoachDemo ? "#050506" : "#ffffff";
    document.documentElement.style.background = background;
    document.body.style.background = background;
  }, [isPerformanceAI, isCoachDemo]);

  const showHeader =
    pathname === "/" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/privacy") ||
    pathname.startsWith("/terms");

  const hideBottomNav =
    pathname === "/" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/contact") ||
    pathname.startsWith("/beachtennis") ||
    pathname.startsWith("/groups/") ||
    pathname.startsWith("/activities/") ||
    pathname.startsWith("/events/") || isSportsV2;

  const needsDecision = protectedPage || Boolean(legacyDestination) || isPerformanceAI || pathname === "/login" || pathname === "/profile" || pathname === "/";
  const waiting = Boolean(redirect) || (needsDecision && globalEnabled === null);
  const v2Navigation = globalEnabled === true;

  return (
    <>
      <RouteLoading />
      <CapacitorAndroidFix />
      <CapacitorDeepLinkHandler />

      {showHeader && <Header />}

      <CoachV2NavigationContext.Provider value={v2Navigation}>
        {waiting ? <main style={{ padding: 24, textAlign: "center", color: isPerformanceAI || isCoachDemo ? "#fff" : "#333" }}>Carregando...</main> : children}
      </CoachV2NavigationContext.Provider>

      {!hideBottomNav && !waiting && (v2Navigation ? <SportsV2Navbar coachAppearance /> : <BottomNavbar />)}
    </>
  );
}
