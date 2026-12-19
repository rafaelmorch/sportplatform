"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./coach-navigation.module.css";
import { House, CalendarDays, ChartNoAxesColumnIncreasing, Users, Dumbbell } from "lucide-react";

const tabs = [
  { label: "Início", href: "/sports-v2", icon: House },
  { label: "Eventos", href: "/sports-v2/events", icon: CalendarDays },
  { label: "Ranking", href: "/sports-v2/ranking", icon: ChartNoAxesColumnIncreasing },
  { label: "Comunidade", href: "/sports-v2/community", icon: Users },
  { label: "ASHLAI Coach", href: "/performance-ai", icon: Dumbbell, coach: true },
];

export default function SportsV2Navbar({ coachAppearance = false }: { coachAppearance?: boolean }) {
  const pathname = usePathname();
  return (
    <nav className={`sports-v2-nav${coachAppearance ? " " + styles.coachNav : ""}`} aria-label="Navegação nova versão">
      <div className="sports-v2-nav-inner">
        {tabs.map(({ label, href, icon: Icon, coach }) => {
          const active = (coachAppearance && coach && pathname === "/coach-chat-demo") || pathname === href || (href !== "/sports-v2" && pathname.startsWith(href + "/"));
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined}
              className={`sports-v2-tab${coach ? " sports-v2-tab-coach" : ""}`}>
              <Icon size={23} strokeWidth={active ? 2 : 1.65} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
