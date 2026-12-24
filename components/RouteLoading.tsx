"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import BrandLoading from "./BrandLoading";

export default function RouteLoading() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const failsafe = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const href = link.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      const destination = new URL(href, window.location.origin);
      if (destination.pathname === window.location.pathname) return;

      setLoading(true);
      if (failsafe.current) clearTimeout(failsafe.current);
      failsafe.current = setTimeout(() => setLoading(false), 12000);
    };

    document.addEventListener("click", handleClick);
    return () => {
      document.removeEventListener("click", handleClick);
      if (failsafe.current) clearTimeout(failsafe.current);
    };
  }, []);

  useEffect(() => {
    if (failsafe.current) clearTimeout(failsafe.current);
    const timer = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(timer);
  }, [pathname]);

  return loading ? <BrandLoading routeOverlay /> : null;
}
