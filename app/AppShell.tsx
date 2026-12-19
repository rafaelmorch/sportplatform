"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import BottomNavbar from "@/components/BottomNavbar";
import Header from "@/components/Header";
import SportsV2Navbar from "@/components/sports-v2/SportsV2Navbar";
import { CoachV2NavigationContext } from "@/lib/features/coach-navigation";
import RouteLoading from "@/components/RouteLoading";
import CapacitorAndroidFix from "./CapacitorAndroidFix";
import CapacitorDeepLinkHandler from "./CapacitorDeepLinkHandler";

export default function AppShell({
  children,
  previewCoach = false,
}: {
  children: React.ReactNode;
  previewCoach?: boolean;
}) {
  const pathname = usePathname();

  const isPerformanceAI =
    pathname === "/performance-ai" ||
    pathname.startsWith("/performance-ai/");

  const isSportsV2 = pathname === "/sports-v2" || pathname.startsWith("/sports-v2/");
  const [enteredFromV2, setEnteredFromV2] = useState(false);
  useEffect(() => {
    if (isSportsV2) {
      setEnteredFromV2(true);
      try { sessionStorage.setItem("sports-v2-coach-navigation", "1"); } catch {}
    } else if (isPerformanceAI) {
      try { setEnteredFromV2(sessionStorage.getItem("sports-v2-coach-navigation") === "1"); } catch {}
    } else {
      setEnteredFromV2(false);
      try { sessionStorage.removeItem("sports-v2-coach-navigation"); } catch {}
    }
  }, [isSportsV2, isPerformanceAI]);
  const coachDemo = previewCoach && pathname === "/coach-chat-demo";
  const useV2CoachNav = coachDemo || (isPerformanceAI && (previewCoach || enteredFromV2));

  useEffect(() => {
    const background = isPerformanceAI || coachDemo
      ? "#050506"
      : "#ffffff";

    document.documentElement.style.background = background;
    document.body.style.background = background;
  }, [isPerformanceAI, coachDemo]);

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
    pathname.startsWith("/events/") ||
    pathname === "/sports-v2" ||
    pathname.startsWith("/sports-v2/");

  return (
    <>
      <RouteLoading />
      <CapacitorAndroidFix />
      <CapacitorDeepLinkHandler />

      {showHeader && <Header />}

      <CoachV2NavigationContext.Provider value={useV2CoachNav}>
        {children}
      </CoachV2NavigationContext.Provider>

      {!hideBottomNav && (useV2CoachNav ? <SportsV2Navbar coachAppearance /> : <BottomNavbar />)}
    </>
  );
}

