# Contributing / コントリビューションガイド

Thank you for your interest in this project. Issues and pull requests are welcome in Japanese or English.
このプロジェクトへの関心ありがとうございます。Issue・Pull Requestは日本語・英語どちらでも歓迎します。

## 開発の始め方

```bash
npm install
cp .env.example .env.local
npm run dev
```

Node.js 20.9 以上が必要です。Supabase と OpenAI は任意で、未設定でもローカルで結果表示まで確認できます。

## 変更を送る前に

以下がすべて通ることを確認してください（CIでも同じ検証を実行します）。

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## このプロジェクトの約束事

- **数値計算は決定論的に**: 住宅ローンや家計の数値は `lib/budget.ts` 等のTypeScriptコードで計算し、AI（LLM）には計算させません。計算ロジックを変更する場合は、対応するunit testの追加・更新を必須とします。
- **仮定は明示する**: 固定資産税（購入価格の年0.7%）や修繕費（年0.5%）のような計算上の仮定は、READMEと画面の両方で明示します。実額や審査結果を保証する表現は入れません。
- **個人情報を増やさない**: 家計金額や自由記述を計測イベントへ保存しません。新しい保存項目を追加する場合は、Issueで事前に相談してください。
- **秘密情報をコミットしない**: APIキー・パスワード・Service Role Keyは環境変数経由のみ。`.env` はコミット禁止です。

## Issueの立て方

- バグ報告: 再現手順、期待した結果、実際の結果、環境（ブラウザ/OS）を書いてください
- 機能提案: 解決したい課題と、想定する利用者を書いてください
- 計算ロジックへの指摘: 入力値と、根拠となる計算式・出典を添えてください

## ライセンス

コントリビューションは [MIT License](LICENSE) のもとで公開されることに同意したものとみなします。
