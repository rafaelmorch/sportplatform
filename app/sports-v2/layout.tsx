"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserRound, Network, Sun, Moon } from "lucide-react";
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
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [runClubTone,setRunClubTone] = useState<"charcoal" | "light">("charcoal");
  const displayedTheme = isRunClub ? (runClubTone === "charcoal" ? "dark" : "light") : theme;
  useEffect(() => {
    try {
      const saved = localStorage.getItem("sports-v2-appearance");
      if (saved === "light" || saved === "dark") setTheme(saved);
      const savedClubTone = localStorage.getItem("sports-v2-runclub-tone");
      if (savedClubTone === "charcoal" || savedClubTone === "light") setRunClubTone(savedClubTone);
    } catch { /* Preview theme still works without persistent storage. */ }
  }, []);
  const toggleTheme = () => {
    if(isRunClub) {
      const next = runClubTone === "charcoal" ? "light" : "charcoal";
      setRunClubTone(next);
      try { localStorage.setItem("sports-v2-runclub-tone", next); } catch { /* optional */ }
      return;
    }
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try { localStorage.setItem("sports-v2-appearance", next); } catch { /* optional */ }
  };
  return (
    <div className="sports-v2-shell" data-sports-theme={displayedTheme} data-sports-section={isRunClub?"runclub":undefined} data-runclub-tone={isRunClub?runClubTone:undefined}>
      <header className="sports-v2-header">
        <div className="sports-v2-header-inner">
          <Link href="/sports-v2" className="sports-v2-brand" aria-label="Platform Sports — Início">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-sports-platform.png" alt="Platform Sports" width={258} height={64} />
          </Link>
          <div className="sports-v2-header-actions">
            <button type="button" className="sports-v2-theme-toggle" onClick={toggleTheme}
              aria-label={displayedTheme === "dark" ? "Ativar tema claro" : (isRunClub?"Ativar tema chumbo":"Ativar tema escuro")}
              title={displayedTheme === "dark" ? "Tema claro" : (isRunClub?"Tema chumbo":"Tema escuro")}>
              {displayedTheme === "dark" ? <Sun size={19} strokeWidth={1.7}/> : <Moon size={19} strokeWidth={1.7}/>}
            </button>
            <Link href="/sports-v2/referrals" aria-label="Minhas Indicações">
              <Network size={19} strokeWidth={1.8} /><span>Indicações</span>
            </Link>
            <Link href="/profile" aria-label="Meu Perfil">
              <UserRound size={21} strokeWidth={1.8} /><span>Perfil</span>
            </Link>
          </div>
        </div>
      </header>
      <div className="sports-v2-content">{children}</div>
      <SportsV2Navbar />
    </div>
  );
}
