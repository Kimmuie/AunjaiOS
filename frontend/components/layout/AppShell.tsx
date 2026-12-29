"use client";

import { ChevronRight, Menu, User as UserIcon, ListSortAscending } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { UserCard } from "@/components/layout/UserCard";
import { cn } from "@/lib/cn";
import { officeNav, technicianNav } from "@/lib/nav";
import { authed, type User } from "@/lib/session";
import type { CommissionDay } from "@/components/commissions/types";
import { today } from "@/components/jobs/types";

// Phones have no user card, so office roles get this as a normal menu item.
const profileItem = { href: "/profile", label: "จัดการโปรไฟล์", icon: UserIcon };

/** Signed-in frame: drop-down menu on phones, sidebar on desktop. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User>();
  const [hasProblem, setHasProblem] = useState(false);
  const [hasUnpaid, setHasUnpaid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
  const load = () => authed<User>("/auth/me").then(setUser, () => router.replace("/login"));
  load();
  window.addEventListener("user-updated", load);
  return () => window.removeEventListener("user-updated", load);
}, [router]);

  // Red dot on the jobs menu when the office has a job marked as a problem.
  useEffect(() => {
    if (!user || user.role === "Technician") return;
    authed<{ totalCount: number }>("/jobs?status=Problem").then((r) => setHasProblem(r.totalCount > 0), () => {});
  }, [user, pathname]);


  // Red dot on the commission menu while something from today is waiting for อนุมัติ.
  useEffect(() => {
    if (!user || user.role === "Technician") return;
    const check = () => authed<CommissionDay>(`/commissions/${today()}`).then(
      (d) => setHasUnpaid([...d.expenses, ...d.teams].some((card) => !card.approved)), () => {});
    check();
    window.addEventListener("commissions-updated", check); // sent by the commission page
    return () => window.removeEventListener("commissions-updated", check);
  }, [user, pathname]);

  if (!user) return (
    <>
      <p className="p-6 text-muted">กำลังโหลด…</p>
      <div hidden>{children}</div>
    </>
  );

  const nav = user.role === "Technician" ? technicianNav : officeNav;
  const title = nav.find((n) => n.href === pathname)?.label ?? "จัดการโปรไฟล์";
  // technicianNav already contains the profile item.
  const phoneNav = user.role === "Technician" ? nav : [...nav, profileItem];

  const renderLinks = (items: typeof nav) =>
    items.map(({ href, label, icon: Icon }) => (
      <Link key={href} href={href} onClick={() => setOpen(false)}
        className={cn("flex items-center gap-3 rounded-lg px-4 py-3 transition",
          pathname === href ? "bg-yellow font-semibold text-navy" : "bg-soft text-navy md:bg-transparent md:text-white md:hover:bg-navy-light")}>
        <Icon size={20} className="shrink-0" />
        <span className="flex-1">{label}</span>
        {href === "/jobs" && hasProblem && <span role="img" aria-label="มีงานที่มีปัญหา" className="size-3 rounded-full bg-red" />}
        {href === "/commissions" && hasUnpaid && <span role="img" aria-label="มีรายการรออนุมัติ" className="size-3 rounded-full bg-red" />}
        <ChevronRight size={18} className="md:hidden" />
      </Link>
    ));

  return (
    <div className="min-h-dvh md:flex">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-page px-5 py-3 md:hidden">
        <div>
          <p className="text-lg font-bold">Aunjai Tech</p>
          <p className="text-xs text-muted">{title}</p>
        </div>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="เมนู">
          {open ? <ListSortAscending className="rotate-180" /> : <Menu />}
        </button>
        {open && (
          <>
            <div className="absolute inset-x-0 top-full h-dvh bg-muted" onClick={() => setOpen(false)} />
            <nav className="absolute inset-x-0 top-full max-h-[75dvh] space-y-2 overflow-y-auto rounded-b-lg bg-page p-4 shadow-xl">
              {renderLinks(phoneNav)}
            </nav>
          </>
        )}
      </header>
      <aside className="sticky top-0 z-10 hidden h-dvh w-72 shrink-0 flex-col gap-4 bg-navy p-3 shadow-[6px_0_16px_rgba(0,0,0,0.18)] md:flex">
        <div className="flex items-center gap-3 px-2 py-3">
          <Image src="/logo.png" alt="" width={64} height={64} className="rounded-full" />
          <p className="text-2xl font-days-one text-yellow">AUNJAI OS</p>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto">{renderLinks(nav)}</nav>
        {user.role !== "Technician" && <UserCard user={user} />}
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
    </div>
  );
}