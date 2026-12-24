import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextField } from "@/components/ui/TextField";

// Layout only. Signing in is wired up in the integration step.
export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm items-center p-4">
      <Card className="w-full space-y-4">
        <h1 className="text-2xl font-bold">เข้าสู่ระบบ AunjaiOS</h1>
        <TextField label="อีเมล" type="email" autoComplete="email" />
        <TextField label="รหัสผ่าน" type="password" autoComplete="current-password" />
        <Button className="w-full" disabled>เข้าสู่ระบบ</Button>
      </Card>
    </main>
  );
}
