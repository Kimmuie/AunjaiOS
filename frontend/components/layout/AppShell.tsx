"use client";

import { ArrowLeft, ChevronRight, Menu, User as UserIcon, ListSortAscending, PanelLeft } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { UserCard } from "@/components/layout/UserCard";
import { cn } from "@/lib/cn";
import { officeNav, technicianNav } from "@/lib/nav";
import { authed, type User } from "@/lib/session";
import { usePageHeader } from "@/lib/pageHeader";
import type { CommissionDay } from "@/components/commissions/types";
import { today } from "@/components/jobs/types";
import { isNewlyExpired, type Promotion } from "@/components/promotions/types";

// Phones have no user card, so office roles get this as a normal menu item.
const profileItem = { href: "/profile", label: "จัดการโปรไฟล์", icon: UserIcon };

const subPages: Record<string, { title: string; subtitle: string; back: string }> = {
  "/technician/team/sop": { title: "Aunjai Tech", subtitle: "มาตรฐานงานบริการ", back: "/technician/team" },
  "/technician/jobs/calendar": { title: "Calendar View", subtitle: "ปฏิทินงาน", back: "/technician/jobs" },
};
const SEEN_JOBS = "aunjai.seenEdits"; // problems and leader edits this browser has already shown
const COLLAPSED = "aunjai.sidebar";

/** localStorage can be blocked, and does not exist while the server renders. */
const stored = (key: string) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const store = (key: string, value: string) => {
  try { localStorage.setItem(key, value); } catch { /* only a convenience */ }
};

/** Signed-in frame: drop-down menu on phones, sidebar on desktop. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User>();
  const [dots, setDots] = useState<Record<string, boolean>>({}); // menu href -> show a red dot
  const [collapsed, setCollapsed] = useState(() => stored(COLLAPSED) === "1"); // desktop: icons only
  const [open, setOpen] = useState(false);
  const header = usePageHeader(); // set by pages whose title depends on their data

  useEffect(() => {
  const load = () => authed<User>("/auth/me").then(setUser, () => router.replace("/login"));
  load();
  window.addEventListener("user-updated", load);
  return () => window.removeEventListener("user-updated", load);
}, [router]);

  // Red dots: checked on every page change, after saving anything, and once a minute.
  useEffect(() => {
    if (!user || user.role === "Technician") return;
    const show = (href: string, on: boolean) => setDots((d) => ({ ...d, [href]: on }));
    const ignore = () => {}; // a failed check keeps the last answer

    function check() {
      // Service: a problem today or a leader's edit not seen yet. Opening the page counts as seeing it.
      authed<{ problems: string[]; edits: string[] }>(`/jobs/alerts?date=${today()}`).then((r) => {
        const keys = [...r.problems, ...r.edits];
        if (pathname === "/jobs") store(SEEN_JOBS, JSON.stringify(keys));
        const seen: string[] = JSON.parse(stored(SEEN_JOBS) ?? "[]");
        show("/jobs", pathname !== "/jobs" && keys.some((key) => !seen.includes(key)));
      }, ignore);
      // Teams: somebody is waiting to be checked (รอตรวจสอบ).
      authed<{ totalCount: number }>("/users?role=Awaiting&pageSize=1").then((r) => show("/teams", r.totalCount > 0), ignore);
      // Commission: something from today is waiting for อนุมัติ.
      authed<CommissionDay>(`/commissions/${today()}`).then(
        (d) => show("/commissions", [...d.expenses, ...d.teams].some((card) => !card.approved)), ignore);
      authed<Promotion[]>("/promotions").then((list) => show("/promotions", list.some(isNewlyExpired)), ignore);
    }

    let timer: ReturnType<typeof setTimeout>;
    const soon = () => { clearTimeout(timer); timer = setTimeout(check, 300); }; // one check for a burst of saves
    check();
    const every = setInterval(check, 60_000);
    window.addEventListener("data-changed", soon); // sent by authed() after a save
    return () => {
      clearTimeout(timer);
      clearInterval(every);
      window.removeEventListener("data-changed", soon);
    };
  }, [user, pathname]);

  const toggleSidebar = () => {
    store(COLLAPSED, collapsed ? "0" : "1");
    setCollapsed(!collapsed);
  };

  if (!user) return (
    <>
      <p className="p-6 text-muted">กำลังโหลด…</p>
      <div hidden>{children}</div>
    </>
  );

  const nav = user.role === "Technician" ? technicianNav : officeNav;
  const title = nav.find((n) => pathname.startsWith(n.href))?.label ?? "จัดการโปรไฟล์";
  const page = header ?? subPages[pathname];
  // technicianNav already contains the profile item.
  const phoneNav = user.role === "Technician" ? nav : [...nav, profileItem];

  // compact = icons only; the name moves into a tooltip and the dot sits on the icon.
  const renderLinks = (items: typeof nav, compact = false) =>
    items.map(({ href, label, icon: Icon }) => (
      <Link key={href} href={href} onClick={() => setOpen(false)}
        title={compact ? label : undefined} aria-label={compact ? label : undefined}
        className={cn("relative flex items-center gap-3 rounded-lg py-3 transition", compact ? "justify-center" : "px-4",
          pathname === href ? "bg-yellow font-semibold text-navy" : "bg-soft text-navy md:bg-transparent md:text-white md:hover:bg-navy-light")}>
        <Icon size={20} className="shrink-0" />
        {!compact && <span className="flex-1 whitespace-nowrap">{label}</span>}
        {dots[href] && <span role="img" aria-label="มีรายการใหม่" className={cn("size-3 rounded-full bg-red", compact && "absolute top-1.5 right-2")} />}
        <ChevronRight size={18} className="md:hidden" />
      </Link>
    ));

  return (
    <div className="min-h-dvh md:flex">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-page px-5 py-3 md:hidden">
        <div className="flex min-w-0 items-center gap-3">
          {page && <Link href={page.back} aria-label="กลับ" onClick={() => setOpen(false)} className="-ml-2 p-2"><ArrowLeft /></Link>}
          <div className="min-w-0">
            <p className="truncate text-lg font-bold">{page?.title ?? "Aunjai Tech"}</p>
            <p className="text-xs text-muted">{page?.subtitle ?? title}</p>
          </div>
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
      <aside className={cn("sticky top-0 z-10 hidden h-dvh shrink-0 flex-col gap-4 bg-navy p-3 shadow-[6px_0_16px_rgba(0,0,0,0.18)] transition-[width] duration-200 md:flex",
        collapsed ? "w-18" : "w-72")}>
        <div className={cn("flex items-center gap-3 py-3", collapsed && "justify-center")}>
          <button type="button" onClick={toggleSidebar} aria-expanded={!collapsed}
            aria-label={collapsed ? "เปิดแถบเมนู" : "ปิดแถบเมนู"} title={collapsed ? "เปิดแถบเมนู" : "ปิดแถบเมนู"}
            className="cursor-pointer rounded-lg p-3 text-yellow hover:bg-navy-light">
            <PanelLeft className="text-white" size={24} />
          </button>
          {!collapsed && <p className="text-2xl font-days-one whitespace-nowrap text-yellow">AUNJAI OS</p>}
        </div>
        <nav className="flex-1 space-y-1 overflow-x-hidden overflow-y-auto">{renderLinks(nav, collapsed)}</nav>
        {user.role !== "Technician" && <UserCard user={user} compact={collapsed} />}
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
    </div>
  );
}