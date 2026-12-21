# Security Policy / セキュリティポリシー

## 脆弱性の報告

セキュリティ上の問題を見つけた場合は、公開Issueには書かず、GitHubの
[Private vulnerability reporting](https://github.com/Yuya-APMaker/Yuya/security/advisories/new)
から非公開で報告してください。

報告には、影響範囲、再現手順、可能であれば修正案を含めてください。
一次返信は原則として7日以内に行います。

## 対象範囲

- 本リポジトリのコード（`main` ブランチ）
- 公開デモ環境

## 運用上の前提

- `SUPABASE_SERVICE_ROLE_KEY` と `OPENAI_API_KEY` はサーバー側でのみ参照し、`NEXT_PUBLIC_` プレフィックスを付けません
- 管理画面・管理APIはBasic認証必須で、認証情報が未設定の場合は503で閉じます
- 診断データへのアクセスはサーバールート経由のみで、ブラウザから直接読み書きできるRLS policyは作成しません
