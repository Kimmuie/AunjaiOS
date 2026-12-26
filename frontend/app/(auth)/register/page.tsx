"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { register } from "@/lib/session";
import { toast } from "@/components/ui/Alert";

export default function RegisterPage() {
  const [done, setDone] = useState(false);

  async function submit(data: FormData) {
    const get = (name: string) => String(data.get(name));
    if (get("password") !== get("confirm")) return toast("รหัสผ่านทั้งสองช่องไม่ตรงกัน");
    try {
      await register({ nickname: get("nickname"), fullName: get("fullName"), email: get("email"), phone: get("phone"), password: get("password") });
      setDone(true);
    } catch (e) {
      toast((e as Error).message);
    }
  }

  if (done)
    return (
      <p className="text-center">
        ลงทะเบียนแล้ว กรุณารอผู้ดูแลอนุมัติ <Link href="/login" className="font-bold underline">เข้าสู่ระบบ</Link>
      </p>
    );

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(new FormData(e.currentTarget)); }} className="space-y-4">
      <TextField label="ชื่อเล่น" name="nickname" placeholder="ตรี" maxLength={50} required />
      <TextField label="ชื่อ - นามสกุล" name="fullName" placeholder="พลสันต์ เนตรสว่าง" autoComplete="name" required />
      <TextField label="เบอร์โทรศัพท์มือถือ" name="phone" type="tel" placeholder="0955834600" autoComplete="tel" required />
      <TextField label="อีเมลติดต่อ" name="email" type="email" placeholder="example@gmail.com" autoComplete="email" required />
      <TextField label="รหัสผ่าน" name="password" type="password" placeholder="กำหนดรหัสผ่านอย่างน้อย 8 ตัวอักษร" minLength={8} required />
      <TextField label="ยืนยันรหัสผ่าน" name="confirm" type="password" placeholder="พิมพ์รหัสผ่านอีกครั้งเพื่อยืนยัน" minLength={8} required />
      <Button type="submit" variant="dark" className="flex w-full items-center justify-center gap-2 py-3 cursor-pointer">
        ลงทะเบียนเข้าใช้งาน <ArrowRight size={18} />
      </Button>
      <p className="text-center text-sm">มีบัญชีช่างอยู่แล้ว? <Link href="/login" className="font-bold underline">เข้าสู่ระบบ</Link></p>
    </form>
  );
}