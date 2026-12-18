import { CalendarDays, MapPin, Globe2 } from "lucide-react";
import Link from "next/link";
import { getUpcomingSportsEvents, raceIsUpcoming } from "@/lib/sports-v2-events";
import RaceRegistrationCard from "@/components/sports-v2/RaceRegistrationCard";
import CatalogEventCard from "@/components/sports-v2/CatalogEventCard";

export default async function Events() {
  const events = await getUpcomingSportsEvents(30);
  const featured = raceIsUpcoming();
  return (
    <main>
      <div className="sports-v2-page-heading"><div><h1>Eventos</h1><p>Presencial ou virtual. Uma só comunidade.</p></div></div>
      {featured && <RaceRegistrationCard />}
      {events && events.length > 0 && <section className="sports-v2-section">
        <div className="sports-v2-section-heading"><h2>{featured ? "Mais eventos" : "Próximos eventos"}</h2></div>
        <div className="sports-v2-event-list">{events.map(event => <CatalogEventCard key={event.id} event={event} />)}</div>
      </section>}
      {!featured && (!events || events.length === 0) && <section className="sports-v2-card sports-v2-empty"><CalendarDays size={28}/><h2>{events ? "Novos eventos em breve" : "Eventos indisponíveis"}</h2><p>{events ? "Confira a programação dos próximos meses assim que ela for publicada." : "Não foi possível consultar a programação agora."}</p><Link href="/events" className="sports-v2-link">Consultar eventos</Link></section>}
      {featured && events === null && <p className="sports-v2-small-note">Os demais eventos estão temporariamente indisponíveis.</p>}
      <section className="sports-v2-section"><div className="sports-v2-section-heading"><h2>Como participar</h2></div>
        <div className="sports-v2-mode-grid">
          <article className="sports-v2-card"><div className="sports-v2-icon-box tone-green"><MapPin size={23}/></div><h3>Presencial</h3><p>Encontre a comunidade no local da corrida.</p></article>
          <article className="sports-v2-card"><div className="sports-v2-icon-box tone-blue"><Globe2 size={23}/></div><h3>Virtual</h3><p>Corra onde estiver e sincronize a atividade pelo seu dispositivo.</p><Link className="sports-v2-link" href="/integrations">Conectar dispositivo →</Link></article>
        </div>
        <p className="sports-v2-small-note">A corrida virtual precisa ser validada. A inscrição não confirma a conclusão do percurso.</p>
      </section>
    </main>
  );
}
