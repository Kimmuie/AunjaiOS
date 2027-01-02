/** How well a search matches the main texts of a row (customer name, code, job number). Lower comes first.
 *  0 = exact, 1 = starts with it, 2 = contains it, 3 = only found somewhere else, such as the address. */
export function searchRank(search: string, ...main: (string | null | undefined)[]) {
  const s = search.trim().toLowerCase();
  if (!s) return 0;
  return Math.min(...main.map((text) => {
    const t = (text ?? "").toLowerCase();
    return t === s ? 0 : t.startsWith(s) ? 1 : t.includes(s) ? 2 : 3;
  }));
}
