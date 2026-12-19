import Link from "next/link";
import {ArrowRight,MessageCircle,Activity,CalendarDays} from "lucide-react";
const features=[
 {icon:MessageCircle,title:"Conecte-se com outros corredores",description:"Compartilhe conquistas, fotos e experiências de corrida."},
 {icon:Activity,title:"Acompanhe sua evolução",description:"Reúna seus treinos e acompanhe distância, ritmo e tempo."},
 {icon:CalendarDays,title:"Treine com propósito",description:"Explore os planos de treinamento e prepare-se para seus próximos desafios."},
];
export default function RunClubWelcome({demo=false}:{demo?:boolean}){
 return <main className="sports-v2-community sports-v2-runclub rc-welcome">
  <section className="rc-welcome-hero" aria-labelledby="runclub-welcome-title">
   <div className="rc-welcome-image"><img src="/sports-v2/community-dark.webp" alt="Corredores compartilhando a experiência de uma corrida em grupo"/></div>
   <div className="rc-welcome-copy">
    <h1 id="runclub-welcome-title">Run Club<span>.</span></h1>
    <h2>Corra junto. Evolua junto.</h2>
    <p>Uma comunidade para quem ama correr. Do primeiro quilômetro à próxima linha de chegada, compartilhe sua jornada e celebre cada conquista com outros corredores.</p>
    <Link href={demo?"/sports-v2/community/demo/inside":"/sports-v2/community/inside"} className="sports-v2-primary rc-enter">Entrar na comunidade <ArrowRight size={20} strokeWidth={1.7}/></Link>
    {demo?<small className="rc-welcome-note">Demonstração interativa, sem login.</small>:<Link href="/sports-v2/community/demo" className="rc-welcome-note">Visualizar demonstração sem login <ArrowRight size={14}/></Link>}
   </div>
  </section>
  <section className="rc-welcome-benefits" aria-labelledby="rc-benefits-title">
   <h2 id="rc-benefits-title">O que você encontra no Run Club</h2>
   <div className="rc-welcome-features">{features.map(({icon:Icon,title,description})=><div key={title}><Icon size={24} strokeWidth={1.65} aria-hidden="true"/><div><h3>{title}</h3><p>{description}</p></div></div>)}</div>
  </section>
 </main>;
}
