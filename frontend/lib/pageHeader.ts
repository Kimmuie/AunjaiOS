import { useEffect, useSyncExternalStore } from "react";

// Lets a page put its own title and back arrow in the phone header, which belongs to AppShell.
export type PageHeader = { title: string; subtitle: string; back: string };

let current: PageHeader | null = null;
const listeners = new Set<() => void>();
const set = (next: PageHeader | null) => {
  current = next;
  listeners.forEach((changed) => changed());
};
const subscribe = (changed: () => void) => {
  listeners.add(changed);
  return () => { listeners.delete(changed); };
};

/** For AppShell. */
export const usePageHeader = () => useSyncExternalStore(subscribe, () => current, () => null);

/** For a page. Cleared when the page is left. */
export function useSetPageHeader(title: string, subtitle: string, back: string) {
  useEffect(() => {
    set({ title, subtitle, back });
    return () => set(null);
  }, [title, subtitle, back]);
}
