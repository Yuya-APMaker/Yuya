import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "家づくりお金診断",
  description: "住宅購入前の家計・住宅ローン・固定費・将来資金を診断するMVPアプリ"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
