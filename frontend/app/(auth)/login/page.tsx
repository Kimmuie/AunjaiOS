"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { homeFor, login } from "@/lib/session";
import { toast } from "@/components/ui/Alert";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(data: FormData) {
    setBusy(true);
    try {
      const user = await login(String(data.get("email")), String(data.get("password")));
      router.replace(homeFor(user.role));
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(new FormData(e.currentTarget)); }} className="space-y-4">
      <TextField label="อีเมลติดต่อ" name="email" type="email" placeholder="กรอกอีเมลของคุณ" autoComplete="email" required />
      <TextField label="รหัสผ่าน" name="password" type="password" placeholder="ป้อนรหัสผ่านของคุณ" autoComplete="current-password" required />
      <Link href="/forgot-password" className="block text-right text-sm font-semibold">ลืมรหัสผ่าน?</Link>
      <Button type="submit" variant="dark" className="w-full cursor-pointer" disabled={busy}>เข้าสู่ระบบ</Button>
      <p className="text-center text-sm">
        ยังไม่มีบัญชีผู้ใช้งาน? <Link href="/register" className="font-bold">ลงทะเบียน</Link>
      </p>
    </form>
  );
}
