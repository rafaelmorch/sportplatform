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
      <p style={{ color: "#93c5fd", fontSize: 12 }}>NOVA EXPERIÊNCIA · PRÉVIA</p>
      <h1>Corra, participe, conquiste.</h1>
      <section style={{ marginTop: 24 }}>
        <h2>Próximos eventos</h2>
        {events === null ? (
          <p>Não foi possível carregar os eventos agora. Tente novamente mais tarde.</p>
        ) : events.length === 0 ? (
          <div style={{ background: "#111827", padding: 24, borderRadius: 18 }}>
            <p>Nenhum evento publicado no momento.</p>
            <p style={{ color: "#cbd5e1" }}>Os próximos eventos aparecerão aqui quando forem publicados.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 14 }}>
            {events.map((event) => (
              <article key={event.id} style={{ background: "linear-gradient(135deg,#123d77,#0b1224)", padding: 24, borderRadius: 20 }}>
                <p>{new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/New_York" }).format(new Date(event.date))}</p>
                <h3>{event.title}</h3>
                <p>{event.location_name || event.location || "Local a confirmar"}</p>
                {event.price_cents != null && <p>US$ {(event.price_cents / 100).toFixed(2)}</p>}
                <Link href="/sports-v2/events" style={{ color: "#fff", fontWeight: 700 }}>Ver detalhes do evento →</Link>
              </article>
            ))}
          </div>
        )}
      </section>
      <section style={{ marginTop: 30 }}>
        <h2>Sua jornada começa aqui</h2>
        <p>Participe dos eventos, acompanhe suas conquistas e faça parte da comunidade.</p>
        <Link href="/sports-v2/ranking" style={{ color: "#93c5fd" }}>Ver ranking</Link>
      </section>
    </main>
  );
}
