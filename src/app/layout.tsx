import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BendaharaPro — Keuangan Kelompok & RAB",
  description: "Aplikasi manajemen multi-pos tabungan, RAB, dan transparansi kas kelompok",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
