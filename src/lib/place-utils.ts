export function normalizePlaceName(name: string): string {
  return name
    .normalize('NFKD')
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function dedupePlacesByNormalizedName<T extends { name: string }>(places: T[]): T[] {
  const seen = new Set<string>();
  return places.filter((place) => {
    const key = normalizePlaceName(place.name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
