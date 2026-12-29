import { User as UserIcon } from "lucide-react";
import Link from "next/link";
import type { User } from "@/lib/session";
import { Avatar } from "@/components/ui/Avatar";

const roleLabel: Record<string, string> = {
  Owner: "เจ้าของกิจการ",
  Admin: "ผู้ดูแลระบบ",
  Technician: "ช่างเทคนิค",
};

/** Bottom of the menu: who is signed in. Opens the profile page. */
export function UserCard({ user, onClick, compact }: { user: User; onClick?: () => void; compact?: boolean }) {
  return (
    <Link href="/profile" onClick={onClick} title={compact ? user.fullName : undefined} aria-label={compact ? user.fullName : undefined}
      className={`hidden md:flex items-center gap-3 rounded-lg hover:bg-navy-light py-1 text-white transition ${compact ? "justify-center" : "px-3"}`}>
      <span className="flex size-8 overflow-hidden rounded-sm " >
        {/* <UserIcon size={20} /> */}
        <Avatar key={user.avatarUrl} src={user.avatarUrl} />
      </span>
      {!compact && <span className="min-w-0 gap-0 flex flex-col">
        <span className="block truncate">{user.fullName}</span>
        <span className="block truncate text-xs text-yellow">{roleLabel[user.role] ?? user.role}</span>
      </span>}
    </Link>
  );
}