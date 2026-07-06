import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import Nav from "@/components/shared/nav";

export const metadata: Metadata = {
  title: "礼品管理系统",
  description: "企业礼品领取与库存管理系统",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <Nav />
        <main className="flex-1">{children}</main>
        <Toaster richColors closeButton />
      </body>
    </html>
  );
}
