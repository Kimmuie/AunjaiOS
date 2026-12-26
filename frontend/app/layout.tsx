import type { Metadata } from "next";
import { AlertHost } from "@/components/ui/Alert";
import { Noto_Sans_Thai, Days_One } from "next/font/google";
import "./globals.css";

const thai = Noto_Sans_Thai({ variable: "--font-thai", subsets: ["thai", "latin"] });
const daysOne = Days_One({ variable: "--font-days-one", weight: "400", subsets: ["latin"], });
export const metadata: Metadata = { 
  title: "AunjaiOS", 
  icons: {
    icon: '/logo.png', 
  },
  description: "ระบบจัดการงานบริการแอร์" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${thai.variable} ${daysOne.variable} antialiased`}>
      <body className="min-h-dvh font-sans">{children}<AlertHost /></body>
    </html>
  );
}
