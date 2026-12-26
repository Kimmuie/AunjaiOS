"use client";

import { useState } from "react";

export function Avatar({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={!src || failed ? "/blank_profile.png" : src} alt="รูปโปรไฟล์"
      onError={() => setFailed(true)} className="size-full object-cover" />
  );
}