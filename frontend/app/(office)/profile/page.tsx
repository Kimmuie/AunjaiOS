"use client";

import { Mail, Phone, User as UserIcon, CircleCheck, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextField } from "@/components/ui/TextField";
import { authed, logout, updateMe, type User } from "@/lib/session";
import { confirmAlert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { toast } from "@/components/ui/Alert"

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

  async function pickPhoto(file?: File) {
  if (!file) return;
  const body = new FormData();
  body.append("file", file);
  try {
    const { url } = await authed<{ url: string }>("/avatars", { method: "POST", body });
    setUser((u) => u && { ...u, avatarUrl: url });
    toast("กดบันทึกเพื่อยืนยันรูปใหม่");
  } catch (e) {
    toast((e as Error).message);
  }
}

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
  updateMe(user).then(
    () => {
      window.dispatchEvent(new Event("user-updated"));
      setMessage("บันทึกแล้ว");
    },
    (e: Error) => setMessage(e.message),
  );

  return (
    <>
    <h1 className="mb-4 text-2xl font-bold hidden md:block">จัดการโปรไฟล์</h1>
    <form onSubmit={(e) => { e.preventDefault(); save(); }} className="mx-auto max-w-xl space-y-4">
      <div className="relative mx-auto size-28 cursor-pointer">
        <label className="relative mx-auto block size-28 cursor-pointer">
          <div className="size-full overflow-hidden rounded-full bg-soft">
            <Avatar key={user.avatarUrl} src={user.avatarUrl} />
          </div>
          <span className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full border-2 border-page bg-yellow text-navy shadow hover:bg-yellow-hover">
            <Plus size={18} strokeWidth={2.5} />
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png"
            aria-label="เปลี่ยนรูปโปรไฟล์"
            className="sr-only"
            onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ""; }}
          />
        </label>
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
        <TextField label="สถานะ" icon={CircleCheck} value={user.role} readOnly />
        )}
      </Card>
      
      {message ? 
      (
        <p role="status" className="px-4 py-3 text-sm font-semibold text-center">{message}</p>
      ):(
        <Button type="submit" variant="primary" className="w-full py-3">บันทึกการเปลี่ยนแปลง</Button>
      )}
      <Button variant="danger" className="w-full py-3" onClick={handleLogout}>
        ออกจากระบบ
      </Button>
    </form>
    </>
  );
}