"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { officeNav } from "@/lib/nav";

export function Sidebar() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto bg-navy p-3 text-sm text-white md:w-64 md:shrink-0 md:flex-col">
      <p className="hidden px-3 py-2 text-lg font-bold md:block">AunjaiOS</p>
      {officeNav.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={cn("whitespace-nowrap rounded-lg px-3 py-2",
            pathname === href ? "bg-yellow font-semibold text-navy" : "hover:bg-navy-light")}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
