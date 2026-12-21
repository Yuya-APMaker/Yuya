# 家づくりお金診断

[![CI](https://github.com/Yuya-APMaker/Yuya/actions/workflows/ci.yml/badge.svg)](https://github.com/Yuya-APMaker/Yuya/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**デモ**: https://next-js-typescript-supabase-openai.vercel.app

> **English summary** — A housing-budget simulator for people in Japan who are about to buy a home. In about 3 minutes it estimates an affordable budget range from household income, monthly mortgage payments (including +0.5% / +1.0% / +2.0% rate-rise scenarios), the real monthly cost of owning (mortgage + property tax + maintenance reserves), repayment-to-income ratio, and monthly household headroom. All figures are computed deterministically in TypeScript (`lib/budget.ts`) and covered by unit tests; the optional LLM integration only rephrases text and never calculates. Built with Next.js 16, React 18, TypeScript, Tailwind CSS, and optional Supabase / OpenAI. MIT licensed — see [LICENSE](LICENSE). Issues and PRs are welcome in Japanese or English; see [CONTRIBUTING.md](CONTRIBUTING.md).

<!-- TODO: スクリーンショットを追加する場合は docs/screenshot.png を置いて下行のコメントを外す -->
<!-- ![家づくりお金診断の画面](docs/screenshot.png) -->

住宅購入前に、住宅予算・毎月の返済・購入後の家計を約3分で確認する簡易予算シミュレーションです。診断結果を主役とし、希望者だけが結果の後からFPとの無料相談へ進める構成です。

## 技術構成

- Next.js 16 App Router / React 18
- TypeScript（strict）
- Tailwind CSS
- Supabase（任意。未設定時もローカル結果を表示）
- OpenAI Responses API（任意。文章整理だけに使用）
- Vitest 5

数値計算、文章生成、DBアクセス、画面表示は分離しています。住宅ローンや家計の数値は `lib/budget.ts` で決定論的に計算し、AIには計算させません。

## 主なシミュレーション

- 額面年収に対する年間返済額20〜25%から逆算した住宅予算参考レンジ
- 元利均等返済による月額返済（年利0%にも対応）
- 住宅ローン + 固定資産税等の月割概算 + 修繕費目安による実質住居費
- 年間返済額 ÷ 額面世帯年収による返済負担率
- 入力金利、+0.5%、+1.0%、+2.0%の返済比較
- 額面月収ベースの月間家計余力
- 見直し対象固定費を10%改善できた場合の月・年・返済期間合計

固定資産税等は購入価格の年0.7%、修繕費は年0.5%を計算上の仮定として明示しています。物件ごとの実額や住宅ローン審査結果を示すものではありません。

## セットアップ

```bash
npm install
cp .env.example .env.local
npm run dev
```

環境変数:

```bash
# 任意。未設定時はルールベース文章へフォールバック
OPENAI_API_KEY=

# Supabase。SUPABASE_URLを推奨し、既存互換でNEXT_PUBLIC_SUPABASE_URLも利用可
SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# FP相談予約ページ（httpsのみ）
NEXT_PUBLIC_FP_BOOKING_URL=

# /admin、/api/admin、GET /api/diagnoses のBasic認証
ADMIN_USERNAME=
ADMIN_PASSWORD=
```

`SUPABASE_SERVICE_ROLE_KEY` と `OPENAI_API_KEY` はサーバー側からだけ参照します。`NEXT_PUBLIC_` を付けないでください。管理用認証が未設定の場合、管理画面と管理APIは503で閉じます。

## Supabase

新規環境では `supabase/schema.sql` を使用します。既存の `diagnoses` テーブルがある環境では、先に次のadditive migrationを適用してください。

```text
supabase/migrations/202609260001_budget_tool.sql
```

このmigrationは既存テーブルや既存行を削除せず、予算計算用のnullable列と `budget_simulation` を追加し、最小限のファネル計測用 `conversion_events` を新設します。両テーブルはRLSを有効化し、ブラウザから直接読み書きできるpolicyを作りません。アプリのサーバールートだけがService Roleでアクセスします。

保存する計測イベントは次の5種類です。家計金額や自由記述はイベントへ保存しません。

- `diagnosis_start`
- `diagnosis_complete`
- `result_view`
- `fp_cta_view`
- `fp_cta_click`

## OpenAIの役割

OpenAIを有効にした場合も、送信するのは選択式の関心カテゴリ、購入時期、TypeScriptで算出済みの一部指標、注意点、次の確認事項だけです。自由記述や元の家計入力一式は送信しません。文章生成が失敗した場合やAPIキーが未設定の場合は、ルールベース文章を表示します。

## 画面とAPI

- `/` 予算シミュレーション入力
- `/result` 結果表示
- `/admin` 診断者一覧（Basic認証必須）
- `/admin/[id]` 診断詳細（Basic認証必須）
- `POST /api/diagnoses` 診断実行
- `GET /api/diagnoses` 管理用一覧（Basic認証必須）
- `/api/admin/diagnoses/csv` CSV出力（Basic認証必須）
- `POST /api/events` 匿名ファネルイベント保存

POST APIには入力型・範囲・文字長検証、リクエストサイズ制限、補助的なインメモリrate limitがあります。Vercel本番で厳密な分散rate limitが必要な場合は、WAFまたは共有ストアへ置き換えてください。

## 検証

```bash
npm run test
npm run lint
npm run typecheck
npm run build
```

unit testは通常計算、金利0%、借入0円、年収0円、極端な借入、未入力・不正値、返済期間境界、金利上昇、家計余力の正負を含みます。

Next.js 16の標準Turbopackビルドは一部の制限環境でPostCSSワーカーのポート確保に失敗するため、本番ビルドは互換性を優先してwebpackを明示しています。

## コントリビューション

Issue・Pull Requestを歓迎します。手順と約束事は [CONTRIBUTING.md](CONTRIBUTING.md)、
脆弱性の報告は [SECURITY.md](SECURITY.md) を参照してください。

## 免責

本ツールの試算は、明示した仮定に基づく概算です。物件ごとの実額、住宅ローンの審査結果、
税額を保証するものではありません。実際の購入・借入の判断は、金融機関や専門家へ確認してください。

## ライセンス

[MIT License](LICENSE) のもとで公開しています。
ただし「家づくりお金診断」の名称・ロゴ・コンテンツ（文章、画像、診断文の文面）は
ライセンスの対象外です。コードを利用する場合は、名称とコンテンツを自前のものに置き換えてください。
