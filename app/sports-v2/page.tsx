import Link from "next/link";
import { ArrowRight, ChartNoAxesColumnIncreasing, Users, Watch, Dumbbell } from "lucide-react";
import { getUpcomingSportsEvents, raceIsUpcoming } from "@/lib/sports-v2-events";
import RaceRegistrationCard from "@/components/sports-v2/RaceRegistrationCard";
import CatalogEventCard from "@/components/sports-v2/CatalogEventCard";

export default async function SportsHome() {
  const events = await getUpcomingSportsEvents(6);
  const featured = raceIsUpcoming();
  return (
    <main className="sports-v2-home">
      <div className="sports-v2-page-heading">
        <div><h1>Próximo desafio</h1><p>Escolha sua corrida. Conquiste sua medalha.</p></div>
        <Link href="/sports-v2/events" className="sports-v2-link">Ver agenda <ArrowRight size={16} /></Link>
      </div>
      {featured && <RaceRegistrationCard />}
      {events && events.length > 0 && (
        <section className="sports-v2-section">
          <div className="sports-v2-section-heading"><h2>{featured ? "Mais eventos" : "Próximos eventos"}</h2><Link href="/sports-v2/events" className="sports-v2-link">Ver todos <ArrowRight size={15} /></Link></div>
          <div className="sports-v2-event-list">{events.slice(0, 3).map(event => <CatalogEventCard key={event.id} event={event} />)}</div>
        </section>
      )}
      {!featured && (!events || events.length === 0) && <section className="sports-v2-card"><p>{events ? "Novos eventos em breve." : "Não foi possível consultar os eventos agora."}</p></section>}
      {featured && events === null && <p className="sports-v2-small-note">Os demais eventos estão temporariamente indisponíveis.</p>}
      <section className="sports-v2-home-community sports-v2-dark-only" aria-label="Sua comunidade">
        <h2>Sua comunidade</h2>
        <Link href="/sports-v2/community" className="sports-v2-community-feature">
          <span className="sports-v2-community-photo" aria-hidden="true" />
          <span className="sports-v2-community-feature-text">
            <strong>Corra junto.</strong>
            <small>Feed, treinos e Training Plan</small>
            <span className="sports-v2-community-access">Ver Run Club <ArrowRight size={16} aria-hidden="true"/></span>
          </span>
        </Link>
      </section>
      <section className="sports-v2-section">
        <div className="sports-v2-section-heading"><h2>Sua experiência</h2></div>
        <div className="sports-v2-quick-grid">
          <Link href="/sports-v2/ranking" className="sports-v2-quick-card">
            <span className="sports-v2-icon-box tone-green"><ChartNoAxesColumnIncreasing size={23} strokeWidth={1.7} /></span><div><strong>Ranking</strong><small>Acompanhe seus pontos</small></div><ArrowRight size={17} className="sports-v2-quick-arrow" />
          </Link>
          <Link href="/sports-v2/community" className="sports-v2-quick-card sports-v2-light-community-shortcut">
            <span className="sports-v2-icon-box tone-blue"><Users size={23} strokeWidth={1.7} /></span><div><strong>Comunidade</strong><small>Run Club · feed</small></div><ArrowRight size={17} className="sports-v2-quick-arrow" />
          </Link>
          <Link href="/integrations" className="sports-v2-quick-card">
            <span className="sports-v2-icon-box tone-blue"><Watch size={23} strokeWidth={1.7} /></span><div><strong>Meus dispositivos</strong><small>Conecte seu relógio</small></div><ArrowRight size={17} className="sports-v2-quick-arrow" />
          </Link>
          <Link href="/performance-ai" className="sports-v2-quick-card">
            <span className="sports-v2-icon-box tone-gold"><Dumbbell size={23} strokeWidth={1.7} /></span><div><strong>ASHLAI Coach</strong><small>Seu plano de corrida</small></div><ArrowRight size={17} className="sports-v2-quick-arrow" />
          </Link>
        </div>
      </section>
    </main>
  );
}
