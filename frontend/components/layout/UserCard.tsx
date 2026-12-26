import { User as UserIcon } from "lucide-react";
import Link from "next/link";
import type { User } from "@/lib/session";

const roleLabel: Record<string, string> = {
  Owner: "เจ้าของกิจการ",
  Admin: "ผู้ดูแลระบบ",
  Technician: "ช่างเทคนิค",
};

/** Bottom of the menu: who is signed in. Opens the profile page. */
export function UserCard({ user, onClick }: { user: User; onClick?: () => void }) {
  return (
    <Link href="/profile" onClick={onClick} className="hidden md:flex items-center gap-3 rounded-lg hover:bg-navy-light px-3 py-1 text-white transition ">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white">
        <UserIcon size={20} />
      </span>
      <span className="min-w-0 gap-0 flex flex-col">
        <span className="block truncate">{user.fullName}</span>
        <span className="block truncate text-xs text-yellow">{roleLabel[user.role] ?? user.role}</span>
      </span>
    </Link>
  );
}
