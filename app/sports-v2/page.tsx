import Link from "next/link";

type SportsEvent = {
  id: string;
  title: string;
  date: string;
  location: string | null;
  location_name: string | null;
  price_cents: number | null;
  image_url: string | null;
};

async function getUpcomingEvents(): Promise<SportsEvent[] | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const params = new URLSearchParams({
      select: "id,title,date,location,location_name,price_cents,image_url",
      published: "eq.true",
      date: `gte.${new Date().toISOString()}`,
      order: "date.asc",
      limit: "5",
    });
    const response = await fetch(`${url}/rest/v1/app_events?${params}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!response.ok) return null;
    return (await response.json()) as SportsEvent[];
  } catch {
    return null;
  }
}

export default async function SportsHome() {
  const events = await getUpcomingEvents();
  return (
    <main>
      <h1>Corra, participe, conquiste.</h1>
      <section style={{ marginTop: 24 }}>
        <h2>Próximos eventos</h2>
        {events === null ? (
          <p>Não foi possível carregar os eventos agora. Tente novamente mais tarde.</p>
        ) : events.length === 0 ? (
          <div className="sports-v2-card">
            <p>Nenhum evento publicado no momento.</p>
            <p style={{ color: "#64748b" }}>Os próximos eventos aparecerão aqui quando forem publicados.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 14 }}>
            {events.map((event) => (
              <article key={event.id} className="sports-v2-card sports-v2-event">
                {event.image_url && /^https?:\/\//i.test(event.image_url) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="sports-v2-event-image" src={event.image_url} alt={event.title} />
                )}
                <div className="sports-v2-event-body">
                <p className="sports-v2-muted">{new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/New_York" }).format(new Date(event.date))}</p>
                <h3>{event.title}</h3>
                <p>{event.location_name || event.location || "Local a confirmar"}</p>
                {event.price_cents != null && <p>US$ {(event.price_cents / 100).toFixed(2)}</p>}
                <Link href="/sports-v2/events" className="sports-v2-primary">Ver detalhes do evento →</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <section style={{ marginTop: 30 }}>
        <h2>Sua jornada começa aqui</h2>
        <p>Participe dos eventos, acompanhe suas conquistas e faça parte da comunidade.</p>
        <Link href="/sports-v2/ranking" className="sports-v2-link">Ver ranking</Link>
      </section>
    </main>
  );
}
