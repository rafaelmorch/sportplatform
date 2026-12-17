/**
 * Sports Platform V2 event-ranking rules.
 * No database writes: integrate verified participation records at launch.
 */
export const VERIFIED_EVENT_POINTS = 100;

export type VerifiedParticipation = {
  userId: string;
  eventId: string;
  validatedAt: string;
  status: "validated" | "pending" | "rejected";
};

export type RankingEntry = {
  userId: string;
  completedEvents: number;
  participationPoints: number;
  referralPoints: number;
  networkPoints: number;
  totalPoints: number;
};

export function calculateEventRanking(
  records: VerifiedParticipation[],
  startInclusive?: string,
  endExclusive?: string,
): RankingEntry[] {
  const unique = new Set<string>();
  const totals = new Map<string, number>();

  for (const record of records) {
    if (record.status !== "validated" || !record.userId || !record.eventId) continue;
    const timestamp = Date.parse(record.validatedAt);
    if (!Number.isFinite(timestamp)) continue;
    if (startInclusive && timestamp < Date.parse(startInclusive)) continue;
    if (endExclusive && timestamp >= Date.parse(endExclusive)) continue;

    const key = JSON.stringify([record.userId, record.eventId]);
    if (unique.has(key)) continue;
    unique.add(key);
    totals.set(record.userId, (totals.get(record.userId) ?? 0) + 1);
  }

  return Array.from(totals, ([userId, completedEvents]) => ({
    userId,
    completedEvents,
    participationPoints: completedEvents * VERIFIED_EVENT_POINTS,
    referralPoints: 0, // Pending approved sales-point policy.
    networkPoints: 0, // Pending approved multi-level policy.
    totalPoints: completedEvents * VERIFIED_EVENT_POINTS,
  })).sort((a, b) => b.totalPoints - a.totalPoints || a.userId.localeCompare(b.userId));
}
