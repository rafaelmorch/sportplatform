import Link from "next/link";
import { CalendarDays, MapPin, ArrowRight } from "lucide-react";
import { type CatalogEvent, eventImage, formatSportsDate } from "@/lib/sports-v2-events";

export default function CatalogEventCard({ event, variant = "featured" }: { event: CatalogEvent; variant?: "featured" | "agenda" }) {
  const img = eventImage(event);
  const location = [event.city, event.state].filter(Boolean).join(", ") || event.address_text || "Local a confirmar";
  if (variant === "agenda") {
    const date = new Date(event.date);
    const day = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", timeZone: "America/New_York" }).format(date);
    const month = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "America/New_York" }).format(date).replace(".", "").toUpperCase();
    const time = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/New_York" }).format(date);
    return (
      <article className="sports-v2-agenda-row">
        <div className="sports-v2-agenda-date" aria-label={formatSportsDate(event.date)}><strong>{day}</strong><span>{month}</span></div>
        <div className="sports-v2-agenda-info">
          <Link href={`/events/${event.id}`} className="sports-v2-agenda-title">{event.title || "Evento esportivo"}</Link>
          <p className="sports-v2-agenda-meta"><CalendarDays size={14}/> {time} <MapPin size={14}/> {location}</p>
        </div>
        <div className="sports-v2-agenda-side">
          {event.price_cents != null && <strong>{event.price_cents === 0 ? "Gratuito" : new Intl.NumberFormat("pt-BR",{style:"currency",currency:"USD"}).format(event.price_cents/100)}</strong>}
          <Link href={`/events/${event.id}`} className="sports-v2-agenda-action">Detalhes <ArrowRight size={15}/></Link>
        </div>
      </article>
    );
  }
  return (
    <article className="sports-v2-card sports-v2-event">
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="sports-v2-event-image" src={img} alt={event.title || "Evento"} loading="lazy" />
      ) : <div className="sports-v2-event-placeholder"><CalendarDays size={30} strokeWidth={1.4} /></div>}
      <div className="sports-v2-event-body">
        <p className="sports-v2-event-meta"><CalendarDays size={14} /> {formatSportsDate(event.date)}</p>
        <h3>{event.title || "Evento esportivo"}</h3>
        <p className="sports-v2-event-meta"><MapPin size={14} /> {location}</p>
        <div className="sports-v2-event-footer">
          {event.price_cents != null && <strong>{event.price_cents === 0 ? "Gratuito" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "USD" }).format(event.price_cents / 100)}</strong>}
          <Link href={`/events/${event.id}`} className="sports-v2-link">Detalhes <ArrowRight size={16} /></Link>
        </div>
      </div>
    </article>
  );
}
