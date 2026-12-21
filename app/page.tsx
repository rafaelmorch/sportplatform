"use client";
import { useContext, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CoachV2NavigationContext } from "@/lib/features/coach-navigation";

export default function Home() {
  const router = useRouter();
  const newMode = useContext(CoachV2NavigationContext);
  useEffect(() => { router.replace(newMode ? "/sports-v2/events" : "/intro"); }, [router, newMode]);
  return <main style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b" }}>Carregando...</main>;
}
