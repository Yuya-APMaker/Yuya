# 家づくりお金診断

住宅購入予定者向けに、家計・住宅ローン・固定費・将来資金の不安を診断し、FP無料相談へ誘導するMVPアプリです。

## 技術スタック

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase
- OpenAI Responses API

## セットアップ

```bash
npm install
cp .env.example .env.local
npm run dev
```

`.env.local` に以下を設定してください。

```bash
OPENAI_API_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_FP_BOOKING_URL=https://x.gd/LCg9E
```

`OPENAI_API_KEY` が未設定の場合、診断コメントはルールベースの固定コメントにフォールバックします。

Supabaseを使う場合は、`supabase/schema.sql` をSupabase SQL Editorで実行してください。`SUPABASE_SERVICE_ROLE_KEY` はサーバーサイドのみで利用します。

## 画面

- `/` 診断フォーム
- `/result` 診断結果
- `/admin` 診断者一覧
- `/admin/[id]` 診断詳細
- `/api/admin/diagnoses/csv` CSV出力

## 開発コマンド

```bash
npm run dev
npm run typecheck
npm run lint
```

## 将来拡張メモ

診断計算、OpenAIコメント生成、Supabase保存を `lib/` に分離しています。LINE連携、メール配信、予約管理、面談完了管理、成約管理、紹介管理、FP担当者管理は、診断IDを軸に別テーブルやWebhook処理を追加しやすい構成です。
