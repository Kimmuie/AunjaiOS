import { BadgeDollarSign, ClipboardList, Contact, HardHat, LayoutDashboard, Medal, User, Users, Wallet, Wrench } from "lucide-react";

export const officeNav = [
  { href: "/jobs", label: "จัดการงานบริการ", icon: Wrench },
  { href: "/teams", label: "จัดการทีมช่าง", icon: HardHat },
  { href: "/commissions", label: "จัดการค่าคอมมิชชั่น", icon: BadgeDollarSign },
  { href: "/promotions", label: "จัดการโปรโมชั่น", icon: Medal },
  { href: "/dashboard", label: "แดชบอร์ดภาพรวม", icon: LayoutDashboard },
  { href: "/finance", label: "บัญชีค่าใช้จ่าย", icon: Wallet },
  { href: "/customers", label: "ฐานข้อมูลลูกค้า", icon: Contact },
  { href: "/settings", label: "ตั้งค่าข้อมูลระบบ", icon: ClipboardList },
];

export const technicianNav = [
  { href: "/technician/jobs", label: "รายการงานบริการ", icon: Wrench },
  { href: "/technician/team", label: "จัดการทีมช่าง", icon: Users },
  { href: "/profile", label: "จัดการโปรไฟล์", icon: User },
];
