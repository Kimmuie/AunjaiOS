"use client";

import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "@/components/ui/Alert";
import { authed } from "@/lib/session";

export type Place = { id: string; placeName: string; googleMapsUrl: string | null; label: string | null; lat: number | null; lng: number | null; isDefault: boolean };
export type Customer = {
  id: string; code: string; name: string; type: "Individual" | "Company"; taxId: string | null; companyAddress: string | null;
  contactPhone: string; lineId: string | null; facebook: string | null; notes: string | null; serviceCount: number; places: Place[];
};
export const typeLabel = { Individual: "บุคคลธรรมดา", Company: "บริษัท" };

// Thai text is left readable: percent-encoding it would make the URL several times longer.
export const mapsUrl = (address: string) => address.trim()
  ? `https://www.google.com/maps/search/?api=1&query=${address.trim().replace(/[%&#?+=]/g, encodeURIComponent).replace(/\s+/g, "+")}`
  : "";

/** Reads coordinates from a long Google Maps link. !3d!4d is the pin, @ is only the map centre. */
export function coordinates(url: string) {
  const m = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)
    ?? url.match(/(?:@|q=|query=|\/search\/)(-?\d{1,2}\.\d+),\+?\s*(-?\d{1,3}\.\d+)/);
  return m ? { lat: Number(m[1]), lng: Number(m[2]) } : null;
}

// Short links hold no location, and the browser may not follow them, so the backend does.
const isShortLink = (url: string) => /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//.test(url);

/** What the map should show for a URL, or null when it cannot be read. */
function mapQuery(url: string) {
  try {
    const u = new URL(url);
    if (!/(^|\.)google\.[a-z]+(\.[a-z]+)?$/.test(u.hostname)) return null;
    const at = coordinates(url);
    if (at) return `${at.lat},${at.lng}`;
    const q = u.searchParams.get("query") ?? u.searchParams.get("q");
    if (q) return q;
    const place = u.pathname.match(/\/maps\/(?:place|search)\/([^/@]+)/);
    return place ? decodeURIComponent(place[1].replace(/\+/g, " ")) : null;
  } catch {
    return null;
  }
}

export function MapCard({ address, url }: { address: string; url: string }) {
  const link = url.trim();
  const [resolved, setResolved] = useState<{ from: string; to: string | null }>();

  useEffect(() => {
    if (!isShortLink(link)) return;
    let stale = false; // ignore the answer if the link changed while waiting
    const timer = setTimeout(() => {
      authed<{ url: string }>(`/maps/resolve?url=${encodeURIComponent(link)}`)
        .then((res) => { if (!stale) setResolved({ from: link, to: res.url }); })
        .catch(() => {
          if (stale) return;
          setResolved({ from: link, to: null });
          toast("เปิดลิงก์ Google Maps ไม่สำเร็จ");
        });
    }, 500);
    return () => { stale = true; clearTimeout(timer); };
  }, [link]);

  // The URL wins over the address. undefined = still loading, null = cannot be read.
  let target: string | null | undefined = address.trim();
  if (isShortLink(link)) {
    if (resolved?.from !== link) target = undefined;
    else target = resolved.to ? mapQuery(resolved.to) : null;
  } else if (link) target = mapQuery(link);

  const [query, setQuery] = useState(target);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(target), 800);
    return () => clearTimeout(timer);
  }, [target]);

  return (
    <div className="relative h-32 overflow-hidden rounded-lg border border-line bg-page text-xs">
      {query ? (
        <iframe title="แผนที่" loading="lazy" className="absolute inset-x-0 bottom-0 h-[calc(100%+2.5rem)] w-full"
          src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&z=16&output=embed`} />
      ) : (
        <p className="flex h-full items-center justify-center text-muted">
          {query === undefined ? "กำลังโหลดแผนที่…" : query === null ? "หาพิกัดไม่พบ" : "กรอกที่อยู่เพื่อแสดงแผนที่"}
        </p>
      )}
      {/^https?:\/\//.test(url) && (
        <a href={url} target="_blank" rel="noreferrer"
          className="absolute right-2 top-2 flex items-center gap-1 rounded-md border border-line bg-white px-2 py-1 font-bold shadow">
          <ExternalLink size={12} />Google Maps
        </a>
      )}
    </div>
  );
}