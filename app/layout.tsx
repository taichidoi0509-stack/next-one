import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Next One",
  description: "次の1個だけ進めるAI実行コーチ",
  manifest: "/manifest.json",
  themeColor: "#1f1f1f",
  appleWebApp: {
    capable: true,
    title: "Next One",
    statusBarStyle: "black-translucent",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}