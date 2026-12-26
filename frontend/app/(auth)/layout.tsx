import Image from "next/image";

// Same centred column on phone and desktop: logo, name, then the form card.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 px-4 py-6">
      <header className="flex flex-col items-center gap-0">
        <Image src="/logo.png" alt="" width={144} height={144} priority className="rounded-full" />
        <p className="text-3xl text-yellow font-days-one">Aunjai OS</p>
      </header>
      <div className="w-full max-w-md rounded-xl border border-line bg-white p-6">{children}</div>
    </main>
  );
}