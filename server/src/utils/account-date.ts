export function accountDateKey(
  calendar: Intl.DateTimeFormat,
  instant: Date,
): string {
  const parts = calendar.formatToParts(instant)
  const [year, month, day] = ['year', 'month', 'day'].map(
    (part) => parts.find(({ type }) => type === part)?.value,
  )
  return `${year}-${month}-${day}`
}
