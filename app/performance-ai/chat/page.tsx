"use client";
import { useContext } from "react";
import { CoachV2NavigationContext } from "@/lib/features/coach-navigation";
import Legacy from "./LegacyChatPage";
import Updated from "./CoachChatPageV2";
export default function Page() { return useContext(CoachV2NavigationContext) ? <Updated /> : <Legacy />; }
