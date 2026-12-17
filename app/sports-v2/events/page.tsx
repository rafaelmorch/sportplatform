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

const card: React.CSSProperties = {
  background: "#111827",
  padding: 22,
  borderRadius: 18,
  border: "1px solid #243248",
};

export default async function Events() {
  const events = await loadEvents();
  return (
    <main>
      <p style={{ color: "#93c5fd", fontSize: 12 }}>NOVA EXPERIÊNCIA · PRÉVIA</p>
      <h1>Eventos</h1>
      <p>Um evento, duas formas de participar: presencialmente ou virtualmente.</p>
      <section style={{ display: "grid", gap: 14, marginTop: 24 }}>
        {events === null ? (
          <article style={card}>
            <h2>Eventos indisponíveis</h2>
            <p>Não foi possível consultar a programação agora.</p>
            <Link href="/events" style={{ color: "#93c5fd" }}>Consultar eventos no aplicativo atual</Link>
          </article>
        ) : events.length === 0 ? (
          <article style={card}>
            <h2>Em breve</h2>
            <p>Não há eventos publicados no cadastro neste momento.</p>
            <p style={{ color: "#cbd5e1" }}>Plataforma Sports Run 2027 · 3 de janeiro · 8h30 · Lakeside Village. Evento em preparação; inscrição ainda não disponível nesta prévia.</p>
          </article>
        ) : events.map((event) => (
          <article key={event.id} style={card}>
            <p style={{ color: "#93c5fd", fontWeight: 700 }}>
              {new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/New_York" }).format(new Date(event.date))}
            </p>
            <h2>{event.title}</h2>
            <p>{event.location_name || event.location || "Local a confirmar"}</p>
            {event.price_cents != null && (
              <p style={{ fontWeight: 700 }}>US$ {(event.price_cents / 100).toFixed(2)}</p>
            )}
            {event.registration_url?.startsWith("https://") ? (
              <a href={event.registration_url} target="_blank" rel="noopener noreferrer" style={{ color: "#93c5fd" }}>
                Inscrever-se no site do evento
              </a>
            ) : (
              <Link href="/events" style={{ color: "#93c5fd" }}>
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
