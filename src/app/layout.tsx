import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "トキナオシ | 紙・PDF教材の解き直し管理",
  description:
    "紙やPDFの問題集で間違えた番号だけ1タップ登録。忘却曲線と連続○卒業で効率よく解き直す軽量PWA",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "トキナオシ",
  },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#2563EB",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-dvh bg-[#F8FAFC] text-[#0F172A] font-sans selection:bg-blue-100">
        <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col bg-[#F8FAFC]">
          {children}
        </div>
      </body>
    </html>
  );
}
