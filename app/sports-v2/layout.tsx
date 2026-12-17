import type { ReactNode } from "react";
import Link from "next/link";
const tabs = [["Início","/sports-v2"],["Eventos","/sports-v2/events"],["Ranking","/sports-v2/ranking"],["Comunidade","/sports-v2/community"],["PS AI Coach","/performance-ai"]];
export default function SportsV2Layout({children}:{children:ReactNode}) {
 return <div style={{minHeight:"100dvh",background:"#070b13",color:"#fff",fontFamily:"Montserrat,Arial,sans-serif",paddingBottom:90}}>
 <header style={{padding:"24px 18px 12px",display:"flex",justifyContent:"space-between",alignItems:"center",maxWidth:680,margin:"auto"}}><strong style={{color:"#60a5fa"}}>PLATAFORMA SPORTS</strong><div style={{display:"flex",gap:14,alignItems:"center"}}><Link href="/sports-v2/referrals" style={{color:"#93c5fd",fontSize:12}}>Minhas Indicações</Link><Link href="/profile" style={{color:"#fff",fontSize:12}}>Meu Perfil</Link></div></header>
 <div style={{maxWidth:680,margin:"auto",padding:"0 18px"}}>{children}</div>
 <nav aria-label="Navegação nova versão" style={{position:"fixed",bottom:0,left:0,right:0,background:"#111827",borderTop:"1px solid #334155",display:"flex",justifyContent:"space-around",padding:"14px 4px max(14px,env(safe-area-inset-bottom))",zIndex:90}}>{tabs.map(([name,href])=><Link key={name} href={href} style={{color:"#fff",fontSize:11,textDecoration:"none"}}>{name}</Link>)}</nav>
 </div>;
}