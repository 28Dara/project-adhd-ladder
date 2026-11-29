export const maxCardTitleLength = 20

export function normalizeCardTitle(title: string): string {
  return title.trim().replace(/^./u, (first) => first.toUpperCase())
}
