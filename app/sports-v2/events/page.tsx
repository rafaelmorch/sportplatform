import Link from "next/link";

type EventRow = {
  id: string;
  title: string;
  date: string;
  location: string | null;
  location_name: string | null;
  price_cents: number | null;
  registration_url: string | null;
};

async function loadEvents(): Promise<EventRow[] | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const params = new URLSearchParams({
      select: "id,title,date,location,location_name,price_cents,registration_url",
      published: "eq.true",
      date: `gte.${new Date().toISOString()}`,
      order: "date.asc",
      limit: "30",
    });
    const response = await fetch(`${url}/rest/v1/app_events?${params}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!response.ok) return null;
    return (await response.json()) as EventRow[];
  } catch {
    return null;
  }
}


export default async function Events() {
  const events = await loadEvents();
  return (
    <main>
      <h1>Eventos</h1>
      <p>Um evento, duas formas de participar: presencialmente ou virtualmente.</p>
      <section style={{ display: "grid", gap: 14, marginTop: 24 }}>
        {events === null ? (
          <article className="sports-v2-card">
            <h2>Eventos indisponíveis</h2>
            <p>Não foi possível consultar a programação agora.</p>
            <Link href="/events" className="sports-v2-link">Consultar eventos no aplicativo atual</Link>
          </article>
        ) : events.length === 0 ? (
          <article className="sports-v2-card">
            <h2>Em breve</h2>
            <p>Não há eventos publicados no cadastro neste momento.</p>
            <p style={{ color: "#64748b" }}>Plataforma Sports Run 2027 · 3 de janeiro · 8h30 · Lakeside Village. Evento em preparação; inscrição ainda não disponível nesta prévia.</p>
          </article>
        ) : events.map((event) => (
          <article key={event.id} className="sports-v2-card">
            <p style={{ color: "#1e3a8a", fontWeight: 700 }}>
              {new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/New_York" }).format(new Date(event.date))}
            </p>
            <h2>{event.title}</h2>
            <p>{event.location_name || event.location || "Local a confirmar"}</p>
            {event.price_cents != null && (
              <p style={{ fontWeight: 700 }}>US$ {(event.price_cents / 100).toFixed(2)}</p>
            )}
            {event.registration_url?.startsWith("https://") ? (
              <a href={event.registration_url} target="_blank" rel="noopener noreferrer" className="sports-v2-primary">
                Inscrever-se no site do evento
              </a>
            ) : (
              <Link href="/events" className="sports-v2-primary">
                Consultar inscrição no aplicativo atual
              </Link>
            )}
          </article>
        ))}
      </section>
      <section style={{ marginTop: 28 }}>
        <h2>Como funciona a participação virtual?</h2>
        <p>O registro de atividades e a validação da corrida serão integrados antes do lançamento. A inscrição, por si só, não confirma a conclusão do percurso.</p>
      </section>
    </main>
  );
}
