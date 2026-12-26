"use client";

import { Mail, Phone, User as UserIcon, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextField } from "@/components/ui/TextField";
import { authed, logout, updateMe, type User } from "@/lib/session";
import { confirmAlert } from "@/components/ui/Alert";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User>();
  const [message, setMessage] = useState("");

  useEffect(() => {
    authed<User>("/auth/me").then(setUser, (e: Error) => setMessage(e.message));
  }, []);

  useEffect(() => {
  if (!message) return;
    const timer = setTimeout(() => setMessage(""), 2000);
    return () => clearTimeout(timer);
  }, [message]);

  if (!user) return <p className="text-muted">{message || "กำลังโหลด…"}</p>;

  async function handleLogout() {
    const ok = await confirmAlert({
      title: "ออกจากระบบ?",
      description: "คุณต้องเข้าสู่ระบบใหม่เพื่อใช้งานต่อ",
      confirmText: "ยืนยัน",
    });
    if (!ok) return;
    await logout(); 
    router.replace("/login");
  }

  const save = () =>
    updateMe(user).then(() => setMessage("บันทึกแล้ว"), (e: Error) => setMessage(e.message));

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} className="mx-auto max-w-xl space-y-4">
      <div className="mx-auto flex size-28 items-center justify-center overflow-hidden rounded-xl bg-soft">
        {user.avatarUrl
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={user.avatarUrl} alt="" className="size-full object-cover" />
          : <UserIcon size={48} />}
      </div>
      <Card className="space-y-4">
        {user.role !== "Owner" && (
          <TextField label="ชื่อเล่น" maxLength={50} required value={user.nickname ?? ""}
            onChange={(e) => setUser({ ...user, nickname: e.target.value })} />
        )}
        <TextField label="ชื่อ - นามสกุล" required value={user.fullName}
          onChange={(e) => setUser({ ...user, fullName: e.target.value })} />
        <TextField label="เบอร์โทรศัพท์มือถือ" type="tel" required value={user.phone}
          onChange={(e) => setUser({ ...user, phone: e.target.value })} />
        <TextField label="อีเมลติดต่อ" icon={Mail} value={user.email} readOnly />
        {user.role !== "Owner" && (
        <TextField label="สถานะ" icon={ShieldCheck} value={user.role} readOnly />
        )}
      </Card>
      
      {message ? 
      (
        <p role="status" className="px-4 py-3 text-sm font-semibold text-center">{message}</p>
      ):(
        <Button type="submit" variant="dark" className="w-full py-3">บันทึกการเปลี่ยนแปลง</Button>
      )}
      <Button variant="danger" className="w-full py-3" onClick={handleLogout}>
        ออกจากระบบ
      </Button>
    </form>
  );
}