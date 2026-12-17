import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin", "vietnamese"], variable: "--font-nunito" });

export const metadata: Metadata = {
  title: "CTS English Tutor",
  description: "Soạn giáo án và ôn luyện tiếng Anh lớp 1 đến 12",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={nunito.variable}>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
