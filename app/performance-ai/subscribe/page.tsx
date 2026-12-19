"use client";
import { useContext } from "react";
import { CoachV2NavigationContext } from "@/lib/features/coach-navigation";
import Legacy from "./LegacySubscribePage";
import Updated from "./CoachSubscribeV2";
export default function Page() { return useContext(CoachV2NavigationContext) ? <Updated /> : <Legacy />; }
