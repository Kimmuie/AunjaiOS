import Link from "next/link";

// The backend has no reset-by-email yet, so do not show a button that does nothing.
export default function ForgotPasswordPage() {
  return (
    <div className="space-y-3 text-center">
      <h1 className="text-2xl font-bold">ลืมรหัสผ่าน</h1>
      <p className="text-muted ">ระบบส่งลิงก์รีเซ็ตรหัสผ่านยังไม่เปิดใช้งาน กรุณาแจ้งหัวหน้าหรือผู้ดูแลระบบ</p>
      <Link href="/login" className="font-bold underline">กลับไปเข้าสู่ระบบ</Link>
    </div>
  );
}
