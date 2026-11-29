export function getDaysInLadder(firstDay: string, today: string): number {
  // UTC is used only to number calendar dates after they have been resolved locally.
  const firstOrdinal = Date.parse(`${firstDay}T00:00:00Z`)
  const todayOrdinal = Date.parse(`${today}T00:00:00Z`)
  return Math.max(0, (todayOrdinal - firstOrdinal) / 86_400_000 + 1)
}
