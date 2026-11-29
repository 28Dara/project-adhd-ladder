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

export function databaseAccountDate(timeZone: string) {
  return {
    $dateToString: { date: '$$NOW', format: '%Y-%m-%d', timezone: timeZone },
  }
}

export function databaseAccountMidnight(date: string, timeZone: string) {
  return {
    $dateFromString: {
      dateString: date,
      format: '%Y-%m-%d',
      timezone: timeZone,
    },
  }
}
