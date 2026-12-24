"use client";
import { useContext, useEffect } from "react";
import { useRouter } from "next/navigation";
import BrandLoading from "@/components/BrandLoading";
import { CoachV2NavigationContext } from "@/lib/features/coach-navigation";

export default function Home() {
  const router = useRouter();
  const newMode = useContext(CoachV2NavigationContext);
  useEffect(() => { router.replace(newMode ? "/sports-v2/events" : "/intro"); }, [router, newMode]);
  return <BrandLoading />;
}
