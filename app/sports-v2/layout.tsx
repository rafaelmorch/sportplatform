import type { ReactNode } from "react";
import Link from "next/link";
import { CircleUserRound, Share2 } from "lucide-react";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/500.css";
import "@fontsource/montserrat/600.css";
import "@fontsource/montserrat/700.css";
import SportsV2Navbar from "@/components/sports-v2/SportsV2Navbar";
import "./sports-v2.css";

export default function SportsV2Layout({ children }: { children: ReactNode }) {
  return (
    <div className="sports-v2-shell">
      <header className="sports-v2-header">
        <div className="sports-v2-header-inner">
          <Link href="/sports-v2" className="sports-v2-brand" aria-label="Platform Sports — Início">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-sports-platform.png" alt="Platform Sports" width={258} height={64} />
          </Link>
          <div className="sports-v2-header-actions">
            <Link href="/sports-v2/referrals" aria-label="Minhas Indicações">
              <Share2 size={19} strokeWidth={1.8} /><span>Indicações</span>
            </Link>
            <Link href="/profile" aria-label="Meu Perfil">
              <CircleUserRound size={21} strokeWidth={1.8} /><span>Perfil</span>
            </Link>
          </div>
        </div>
      </header>
      <div className="sports-v2-content">{children}</div>
      <SportsV2Navbar />
    </div>
  );
}
