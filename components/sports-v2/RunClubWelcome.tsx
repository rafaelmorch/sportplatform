import Link from "next/link";
import { ArrowRight, MessageCircle, Footprints, CalendarCheck } from "lucide-react";

const features = [
  { icon: MessageCircle, title: "Feed", description: "Compartilhe suas conquistas" },
  { icon: Footprints, title: "Meus treinos", description: "Acompanhe sua evolução" },
  { icon: CalendarCheck, title: "Plano de treinamento", description: "Prepare seu próximo desafio" },
];

export default function RunClubWelcome({ demo = false }: { demo?: boolean }) {
  return (
    <main className="sports-v2-community sports-v2-runclub rc-welcome rc-welcome-editorial">
      <section className="rc-welcome-hero" aria-labelledby="runclub-welcome-title">
        <div className="rc-welcome-wordmark">
          <span className="rc-welcome-kicker">COMUNIDADE</span>
          <h1 id="runclub-welcome-title" aria-label="Run Club">
            <span>RUN</span><span>CLUB</span>
          </h1>
          <span className="rc-welcome-rule" aria-hidden="true" />
        </div>
        <div className="rc-welcome-image">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/sports-v2/community-editorial.webp" alt="Corredores conversando e celebrando juntos depois de um treino" width={800} height={1000} fetchPriority="high" />
        </div>
      </section>
      <section className="rc-welcome-copy" aria-labelledby="rc-intro-title">
        <h2 id="rc-intro-title">Seu ritmo. Nossa comunidade.</h2>
        <p>Compartilhe conquistas e evolua com outros corredores.</p>
        <Link href={demo ? "/sports-v2/community/demo/inside" : "/sports-v2/community/inside"} className="sports-v2-primary rc-enter">
          Entrar no Run Club <ArrowRight size={20} strokeWidth={2} />
        </Link>
      </section>
      <section className="rc-welcome-benefits" aria-label="O que você encontra no Run Club">
        <div className="rc-welcome-features">
          {features.map(({ icon: Icon, title, description }) => (
            <div key={title}>
              <Icon size={29} strokeWidth={1.7} aria-hidden="true" />
              <div><h3>{title}</h3><p>{description}</p></div>
            </div>
          ))}
        </div>
        {demo ? <small className="rc-welcome-note">Demonstração interativa, sem login.</small> : <Link href="/sports-v2/community/demo" className="rc-welcome-note">Visualizar demonstração sem login <ArrowRight size={14} /></Link>}
      </section>
    </main>
  );
}
