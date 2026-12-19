"use client";
import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/600.css";
import "@fontsource/montserrat/700.css";
import "@fontsource/montserrat/800-italic.css";
import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import styles from "./coach-chat.module.css";

export default function CoachChatScreen({children,demo=false}: {children:ReactNode;demo?:boolean}) {
  const screen=useRef<HTMLElement>(null);
  useEffect(()=>{
    const viewport=window.visualViewport;
    if(!viewport)return;
    const resize=()=>{const node=screen.current;if(!node)return;
      if(window.innerHeight-viewport.height>100) node.style.setProperty("--chat-visible-height",`${Math.round(viewport.height)}px`);
      else node.style.removeProperty("--chat-visible-height");
    };
    resize();viewport.addEventListener("resize",resize);window.addEventListener("resize",resize);
    return ()=>{viewport.removeEventListener("resize",resize);window.removeEventListener("resize",resize)};
  },[]);
  return <main className={styles.screen} ref={screen}>
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link className={styles.back} href={demo?"/performance-ai/subscribe":"/performance-ai"} aria-label="Voltar"><ArrowLeft size={22} strokeWidth={1.8}/></Link>
        <div className={styles.wordmark}>ASHLAI<span>.</span><small>COACH</small></div>
      </div>
    </header>
    {demo && <p className={styles.demo}>Demonstração visual · nenhuma solicitação enviada à IA</p>}
    <div className={styles.content}>{children}</div>
  </main>;
}
