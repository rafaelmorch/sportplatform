// Published race landing and event catalog; no database changes.
export const race2027 = {
  slug: "corrida-2027",
  title: "Platform Sports Run 2027",
  date: "2027-01-03T13:30:00Z",
  venue: "Lakeside Village Park",
  city: "Windermere, FL",
  priceCents: 8990,
  registrationPath: "/events/corrida-2027#inscricao",
  detailPath: "/events/corrida-2027",
  image: "/events/million-run-medal-gold.webp",
} as const;

export type CatalogEvent = {
  id: string;
  title: string | null;
  date: string;
  address_text: string | null;
  city: string | null;
  state: string | null;
  price_cents: number | null;
  image_path: string | null;
  image_url: string | null;
};

export async function getUpcomingSportsEvents(limit = 12): Promise<CatalogEvent[] | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const params = new URLSearchParams({
      select: "id,title,date,address_text,city,state,price_cents,image_path,image_url",
      published: "eq.true",
      date: `gte.${new Date().toISOString()}`,
      order: "date.asc",
      limit: String(limit),
    });
    const res = await fetch(`${url}/rest/v1/app_events?${params}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const rows = await res.json() as CatalogEvent[];
    return rows.filter(row => !/platforma?\s+sports\s+run\s+2027/i.test(row.title ?? ""));
  } catch {
    return null;
  }
}

export function eventImage(row: CatalogEvent): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (url && row.image_path) return `${url}/storage/v1/object/public/event-images/${row.image_path.split("/").map(encodeURIComponent).join("/")}`;
  return row.image_url && /^https?:\/\//i.test(row.image_url) ? row.image_url : null;
}

export function raceIsUpcoming() {
  return Date.now() < new Date("2027-01-04T05:00:00Z").getTime();
}

export function formatSportsDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "America/New_York" }).format(new Date(date));
}
