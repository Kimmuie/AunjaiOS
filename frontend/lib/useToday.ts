import { useSyncExternalStore } from "react";
import { today } from "@/components/jobs/types";

// Rechecked every minute and when you return to the app, so a page left open overnight moves to the new day.
function subscribe(changed: () => void) {
  const timer = setInterval(changed, 60_000);
  document.addEventListener("visibilitychange", changed);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", changed);
  };
}

/** Today as yyyy-mm-dd. "" on the server, which does not know the user's date. */
export const useToday = () => useSyncExternalStore(subscribe, today, () => "");
