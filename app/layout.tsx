import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "家づくりお金診断｜住宅購入前の無料予算シミュレーション",
  description: "年収・住宅ローン・固定費・貯蓄から、住宅予算と購入後の家計を約3分で確認できる簡易シミュレーションです。"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
