import { useEffect, useRef } from "react";
import { authed } from "@/lib/session";

const EVERY = 10_000; // ms

/** Calls reload when somebody else has changed a job. It asks the server for a short version text,
 *  so the big job lists are only downloaded again when there is something new.
 *  Nothing is asked while the app is in the background; coming back asks at once. */
export function useJobChanges(reload: () => void) {
  const latest = useRef(reload);
  useEffect(() => { latest.current = reload; });

  useEffect(() => {
    let seen: string | undefined;
    let busy = false;
    async function check() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const { version } = await authed<{ version: string }>("/jobs/version");
        if (seen !== undefined && seen !== version) latest.current();
        seen = version;
      } catch {
        // offline for a moment: try again next time, without bothering the user
      }
      busy = false;
    }

    check();
    const timer = setInterval(check, EVERY);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
}
