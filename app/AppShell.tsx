"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { SPORTS_V2_ADMIN_EMAIL, isSportsV2PreviewEnabled } from "@/lib/features/sports-v2-preview";
import SportsV2Navbar from "@/components/sports-v2/SportsV2Navbar";
import { CoachV2NavigationContext } from "@/lib/features/coach-navigation";
import BottomNavbar from "@/components/BottomNavbar";
import Header from "@/components/Header";
import RouteLoading from "@/components/RouteLoading";
import CapacitorAndroidFix from "./CapacitorAndroidFix";
import CapacitorDeepLinkHandler from "./CapacitorDeepLinkHandler";

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [previewMode, setPreviewMode] = useState<boolean | null>(null);
  const isSportsV2 = pathname === "/sports-v2" || pathname.startsWith("/sports-v2/");
  const isCoachDemo = pathname === "/coach-chat-demo";
  const isNewCheckout = pathname === "/performance-ai/subscribe/checkout";
  useEffect(() => {
    let alive = true;
    let revision = 0;
    let scheduled: ReturnType<typeof setTimeout> | undefined;
    async function resolveMode() {
      const current = ++revision;
      let timeout: ReturnType<typeof setTimeout> | undefined;
      const work = async () => {
        const { data: { session } } = await supabaseBrowser.auth.getSession();
        if (session?.user?.email?.toLowerCase() !== SPORTS_V2_ADMIN_EMAIL) return false;
        const { data: { user }, error } = await supabaseBrowser.auth.getUser();
        return !error && await isSportsV2PreviewEnabled(supabaseBrowser, user);
      };
      try {
        const enabled = await Promise.race([work(), new Promise<boolean>(resolve => {
          timeout = setTimeout(() => resolve(false), 6000);
        })]);
        if (alive && current === revision) setPreviewMode(enabled);
      } catch {
        if (alive && current === revision) setPreviewMode(false);
      } finally {
        if (timeout) clearTimeout(timeout);
      }
    }
    void resolveMode();
    const { data: { subscription } } = supabaseBrowser.auth.onAuthStateChange((event, session) => {
      if (scheduled) clearTimeout(scheduled);
      revision++;
      if (!session || session.user.email?.toLowerCase() !== SPORTS_V2_ADMIN_EMAIL) {
        setPreviewMode(false);
        return;
      }
      if (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "USER_UPDATED") {
        setPreviewMode(null);
      }
      scheduled = setTimeout(() => { void resolveMode(); }, 0);
    });
    return () => { alive = false; revision++; if (scheduled) clearTimeout(scheduled); subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (previewMode === null) return;
    if (previewMode && pathname === "/intro") router.replace("/sports-v2");
    if (!previewMode && (isSportsV2 || isCoachDemo)) router.replace("/intro");
    if (!previewMode && isNewCheckout) router.replace("/performance-ai/subscribe");
  }, [previewMode, pathname, isSportsV2, isCoachDemo, isNewCheckout, router]);

  const isPerformanceAI =
    pathname === "/performance-ai" ||
    pathname.startsWith("/performance-ai/");

  useEffect(() => {
    const background = isPerformanceAI || isCoachDemo
      ? "#050506"
      : "#ffffff";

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

  const protectedPage = isSportsV2 || isCoachDemo || isNewCheckout;
  const waiting = (previewMode === null && (protectedPage || pathname === "/intro" || isPerformanceAI))
    || (previewMode === false && protectedPage) || (previewMode === true && pathname === "/intro");
  const coachNav = previewMode === true && (isPerformanceAI || isCoachDemo);

  return (
    <>
      <RouteLoading />
      <CapacitorAndroidFix />
      <CapacitorDeepLinkHandler />

      {showHeader && <Header />}

      <CoachV2NavigationContext.Provider value={previewMode === true}>
        {waiting ? <main style={{ padding: 24, textAlign: "center", color: isPerformanceAI || isCoachDemo ? "#fff" : "#333" }}>Carregando...</main> : children}
      </CoachV2NavigationContext.Provider>

      {!hideBottomNav && !waiting && (coachNav ? <SportsV2Navbar coachAppearance /> : <BottomNavbar />)}
    </>
  );
}

