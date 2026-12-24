import { CalendarDays, Map as MapIcon, MonitorSmartphone } from "lucide-react";
import Link from "next/link";
import { getUpcomingSportsEvents, raceIsUpcoming, race2027, type CatalogEvent } from "@/lib/sports-v2-events";
import RaceRegistrationCard from "@/components/sports-v2/RaceRegistrationCard";
import CatalogEventCard from "@/components/sports-v2/CatalogEventCard";

type AgendaEvent = { date: string; kind: "race" } | { date: string; kind: "catalog"; event: CatalogEvent };

function monthLabel(date: string) {
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/New_York" }).format(new Date(date));
}

export default async function Events() {
  const events = await getUpcomingSportsEvents(30);
  const featured = raceIsUpcoming();
  const agenda: AgendaEvent[] = (events ?? []).map(event => ({ date: event.date, kind: "catalog", event }));
  if (featured) agenda.push({ date: race2027.date, kind: "race" });
  agenda.sort((a,b)=>new Date(a.date).getTime()-new Date(b.date).getTime());
  const months = new Map<string, AgendaEvent[]>();
  for (const event of agenda) {
    const month = monthLabel(event.date);
    months.set(month,[...(months.get(month) ?? []),event]);
  }

  return (
    <main className="sports-v2-events">
      <div className="sports-v2-page-heading sports-v2-agenda-heading"><div><h1>Agenda de desafios</h1><p>Todo mês, um novo desafio. Uma nova conquista.</p></div><CalendarDays size={28} strokeWidth={1.65}/></div>
      {agenda.length > 0 ? (
        <section className="sports-v2-agenda" aria-label="Próximos eventos">
          {Array.from(months.entries()).map(([month,entries])=>(
            <section key={month} className="sports-v2-agenda-month">
              <h2>{month}</h2>
              <div>
                {entries.map(entry=>entry.kind==="race" ? <RaceRegistrationCard key={race2027.slug} variant="agenda"/> : <CatalogEventCard key={entry.event.id} event={entry.event} variant="agenda"/>)}
              </div>
            </section>
          ))}
        </section>
      ) : <section className="sports-v2-card sports-v2-empty"><CalendarDays size={28}/><h2>{events ? "Novos eventos em breve" : "Eventos indisponíveis"}</h2><p>{events ? "Confira a programação conforme os próximos eventos forem publicados." : "Não foi possível consultar a programação agora."}</p><Link href="/events" className="sports-v2-link">Consultar eventos</Link></section>}
      {featured && events === null && <p className="sports-v2-small-note">Os demais eventos estão temporariamente indisponíveis.</p>}
      <section className="sports-v2-section">
        <div className="sports-v2-section-heading"><h2>Modalidades</h2></div>
        <div className="sports-v2-participation-list">
          <div><MapIcon size={23} strokeWidth={1.75} strokeLinecap="square" strokeLinejoin="miter"/><section><h3>Presencial</h3><p>Encontre a comunidade no local da corrida.</p></section></div>
          <div><MonitorSmartphone size={23} strokeWidth={1.75} strokeLinecap="square" strokeLinejoin="miter"/><section><h3>Virtual</h3><p>Corra onde estiver e sincronize a atividade pelo seu dispositivo.</p><Link className="sports-v2-link" href="/integrations">Conectar dispositivo →</Link></section></div>
        </div>
        <p className="sports-v2-small-note">A corrida virtual precisa ser validada. A inscrição não confirma a conclusão do percurso.</p>
      </section>
    </main>
  );
}
