"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { SPORTS_V2_ADMIN_EMAIL, isSportsV2Admin, readSportsV2PreviewPreference, lastSportsV2ModeWasEnabled, rememberSportsV2Mode } from "@/lib/features/sports-v2-preview";
import SportsV2Navbar from "@/components/sports-v2/SportsV2Navbar";
import { CoachV2NavigationContext } from "@/lib/features/coach-navigation";
import BottomNavbar from "@/components/BottomNavbar";
import Header from "@/components/Header";
import RouteLoading from "@/components/RouteLoading";
import CapacitorAndroidFix from "./CapacitorAndroidFix";
import CapacitorDeepLinkHandler from "./CapacitorDeepLinkHandler";

type Mode = "checking" | "signed-out" | "legacy" | "v2" | "unavailable";

// These are entry points used by the old home, saved links and OAuth callbacks.
// Re-read the session when arriving here even if auth notifications were missed.
const LEGACY_DESTINATIONS: Record<string, string> = {
  "/intro": "/sports-v2",
  "/events": "/sports-v2/events",
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isSportsV2 = pathname === "/sports-v2" || pathname.startsWith("/sports-v2/");
  const isCoachDemo = pathname === "/coach-chat-demo";
  const isNewCheckout = pathname === "/performance-ai/subscribe/checkout";
  const isPerformanceAI = pathname === "/performance-ai" || pathname.startsWith("/performance-ai/");
  const legacyDestination = LEGACY_DESTINATIONS[pathname];
  const isLogin = pathname === "/login";
  const scope = legacyDestination || isLogin || pathname === "/" || pathname.startsWith("/mobile/auth/") || pathname.startsWith("/auth/") ? pathname : "app";
  const [resolution, setResolution] = useState<{ scope: string; mode: Mode }>({ scope: "", mode: "checking" });
  const [retry, setRetry] = useState(0);
  const mode: Mode = resolution.scope === scope ? resolution.mode : "checking";
  const protectedPage = isSportsV2 || isCoachDemo || isNewCheckout;

  useEffect(() => {
    let alive = true;
    let revision = 0;
    let scheduled: ReturnType<typeof setTimeout> | undefined;

    async function resolveMode() {
      const current = ++revision;
      let timeout: ReturnType<typeof setTimeout> | undefined;
      let candidateAdmin = lastSportsV2ModeWasEnabled();
      async function work(): Promise<Mode> {
        const { data: { session }, error: sessionError } = await supabaseBrowser.auth.getSession();
        if (sessionError) throw sessionError;
        if (!session) return "signed-out";
        candidateAdmin = session.user.email?.toLowerCase() === SPORTS_V2_ADMIN_EMAIL;
        if (!candidateAdmin) return "legacy";
        const { data: { user }, error } = await supabaseBrowser.auth.getUser();
        if (error || !user) throw error || new Error("Sessão não confirmada.");
        if (!isSportsV2Admin(user)) return "legacy";
        return await readSportsV2PreviewPreference(supabaseBrowser, user) ? "v2" : "legacy";
      }
      let resolved: Mode;
      try {
        resolved = await Promise.race([
          work(),
          new Promise<Mode>((_, reject) => { timeout = setTimeout(() => reject(new Error("Verificação demorou demais.")), 12000); }),
        ]);
      } catch {
        // A network error must never be mistaken for an administrator turning OFF the flag.
        resolved = candidateAdmin ? "unavailable" : "legacy";
      } finally {
        if (timeout) clearTimeout(timeout);
      }
      if (!alive || current !== revision) return;
      if (resolved === "v2" || resolved === "legacy") rememberSportsV2Mode(resolved === "v2");
      setResolution({ scope, mode: resolved });
    }

    function scheduleCheck(showLoading = false) {
      if (scheduled) clearTimeout(scheduled);
      revision++;
      if (showLoading) setResolution({ scope, mode: "checking" });
      // Never await a Supabase auth call inside its own auth-state callback.
      scheduled = setTimeout(() => { void resolveMode(); }, 0);
    }

    const { data: { subscription } } = supabaseBrowser.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return; // The explicit first read below owns startup.
      if (event === "SIGNED_OUT") {
        if (scheduled) clearTimeout(scheduled);
        revision++;
        setResolution({ scope, mode: "signed-out" });
        return;
      }
      if (session && session.user.email?.toLowerCase() !== SPORTS_V2_ADMIN_EMAIL) {
        if (scheduled) clearTimeout(scheduled);
        revision++;
        rememberSportsV2Mode(false);
        setResolution({ scope, mode: "legacy" });
        return;
      }
      if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "TOKEN_REFRESHED") scheduleCheck(event !== "TOKEN_REFRESHED");
    });
    const onResume = () => { if (document.visibilityState !== "hidden") scheduleCheck(); };
    window.addEventListener("focus", onResume);
    window.addEventListener("pageshow", onResume);
    document.addEventListener("visibilitychange", onResume);

    void resolveMode();
    return () => {
      alive = false; revision++;
      if (scheduled) clearTimeout(scheduled);
      subscription.unsubscribe();
      window.removeEventListener("focus", onResume);
      window.removeEventListener("pageshow", onResume);
      document.removeEventListener("visibilitychange", onResume);
    };
  }, [scope, retry]);

  const signedOutLanding = mode === "signed-out" && (protectedPage || (pathname === "/intro" && lastSportsV2ModeWasEnabled()));
  const redirect = mode === "v2" && legacyDestination ? legacyDestination
    : signedOutLanding ? "/login"
    : mode === "legacy" && (isSportsV2 || isCoachDemo) ? "/intro"
    : mode === "legacy" && isNewCheckout ? "/performance-ai/subscribe"
    : null;
  useEffect(() => {
    if (redirect) router.replace(redirect);
  }, [redirect, router]);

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

  const needsDecision = protectedPage || Boolean(legacyDestination) || isPerformanceAI;
  const waiting = Boolean(redirect) || (needsDecision && mode === "checking");
  const unavailable = needsDecision && mode === "unavailable";
  const v2Navigation = mode === "v2";

  return (
    <>
      <RouteLoading />
      <CapacitorAndroidFix />
      <CapacitorDeepLinkHandler />

      {showHeader && <Header />}

      <CoachV2NavigationContext.Provider value={v2Navigation}>
        {unavailable ? <main style={{ padding: 32, textAlign: "center", background: "#16191e", color: "#fff", minHeight: "100dvh" }}>
          <p>Não foi possível confirmar a versão escolhida. Sua preferência continua salva.</p>
          <button type="button" onClick={() => { setResolution({ scope, mode: "checking" }); setRetry(n => n + 1); }}>Tentar novamente</button>
        </main> : waiting ? <main style={{ padding: 24, textAlign: "center", color: isPerformanceAI || isCoachDemo ? "#fff" : "#333" }}>Carregando...</main> : children}
      </CoachV2NavigationContext.Provider>

      {!hideBottomNav && !waiting && !unavailable && (v2Navigation ? <SportsV2Navbar coachAppearance /> : <BottomNavbar />)}
    </>
  );
}
