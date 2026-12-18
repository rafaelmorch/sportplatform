import Link from "next/link";
import { CalendarDays, MapPin, ArrowRight } from "lucide-react";
import { type CatalogEvent, eventImage, formatSportsDate } from "@/lib/sports-v2-events";

export default function CatalogEventCard({ event }: { event: CatalogEvent }) {
  const img = eventImage(event);
  const location = [event.city, event.state].filter(Boolean).join(", ") || event.address_text || "Local a confirmar";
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
