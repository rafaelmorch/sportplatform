"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Network } from "lucide-react";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/500.css";
import "@fontsource/montserrat/600.css";
import "@fontsource/montserrat/700.css";
import "@fontsource/montserrat/800-italic.css";
import SportsV2Navbar from "@/components/sports-v2/SportsV2Navbar";
import "./sports-v2.css";
import "./sports-v2-dark.css";
import "./runclub.css";

export default function SportsV2Layout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isRunClub = pathname === "/sports-v2/community" || pathname.startsWith("/sports-v2/community/");
  return (
    <div className="sports-v2-shell" data-sports-theme="dark" data-sports-section={isRunClub ? "runclub" : undefined} data-runclub-tone={isRunClub ? "charcoal" : undefined}>
      <header className="sports-v2-header">
        <div className="sports-v2-header-inner">
          <Link href="/sports-v2/events" className="sports-v2-brand" aria-label="Platform Sports — Eventos">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-sports-platform.png" alt="Platform Sports" width={258} height={64} />
          </Link>
          <div className="sports-v2-header-actions">
            <Link href="/sports-v2/referrals" aria-label="Minhas Indicações">
              <Network size={19} strokeWidth={1.8} /><span>Indicações</span>
            </Link>
          </div>
        </div>
      </header>
      <div className="sports-v2-content">{children}</div>
      <SportsV2Navbar />
    </div>
  );
}
