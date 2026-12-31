import { authed } from "@/lib/session";

/** The API sends at most 100 rows per page, so keep asking until we have them all. */
export async function fetchAll<T>(path: string) {
  const all: T[] = [];
  for (let page = 1; ; page++) {
    const r = await authed<{ items: T[]; totalCount: number }>(`${path}?page=${page}&pageSize=100`);
    all.push(...r.items);
    if (r.items.length === 0 || all.length >= r.totalCount) return all;
  }
}
