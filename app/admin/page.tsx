import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { DiagnosisRow } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const yen = (value: number) => new Intl.NumberFormat("ja-JP").format(value);

export default async function AdminPage() {
  const supabase = getSupabaseAdmin();
  let rows: DiagnosisRow[] = [];
  let configured = Boolean(supabase);

  if (supabase) {
    const { data, error } = await supabase
      .from("diagnoses")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) configured = false;
    rows = (data ?? []) as DiagnosisRow[];
  }

  return (
    <main className="min-h-screen bg-ink px-4 py-8 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-champagne">Admin</p>
            <h1 className="mt-2 text-3xl font-bold">診断者一覧</h1>
          </div>
          <a href="/api/admin/diagnoses/csv" className="gold-button">CSV出力</a>
        </div>

        {!configured ? (
          <div className="lux-card p-6 text-sm leading-7 text-white/70">
            Supabase環境変数が未設定、または接続できません。`.env.local` にSupabaseのURLとService Role Keyを設定すると一覧が表示されます。
          </div>
        ) : null}

        <div className="lux-card mt-4 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-white/10 bg-white/5 text-white/65">
                <tr>
                  <th className="px-4 py-3">作成日時</th>
                  <th className="px-4 py-3">年齢</th>
                  <th className="px-4 py-3">世帯年収</th>
                  <th className="px-4 py-3">住宅予算</th>
                  <th className="px-4 py-3">借入予定額</th>
                  <th className="px-4 py-3">総合スコア</th>
                  <th className="px-4 py-3">詳細</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-white/10 last:border-b-0">
                    <td className="px-4 py-3 text-white/75">{new Date(row.created_at).toLocaleString("ja-JP")}</td>
                    <td className="px-4 py-3">{row.age}</td>
                    <td className="px-4 py-3">{yen(row.household_income)}円</td>
                    <td className="px-4 py-3">{yen(row.housing_budget)}円</td>
                    <td className="px-4 py-3">{yen(row.planned_loan_amount)}円</td>
                    <td className="px-4 py-3 font-bold text-champagne">{row.total_score}</td>
                    <td className="px-4 py-3">
                      <Link className="text-champagne underline-offset-4 hover:underline" href={`/admin/${row.id}`}>確認</Link>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-white/55">診断データはまだありません。</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
        {rows.length === 500 ? (
          <p className="mt-3 text-xs text-white/50">画面には最新500件を表示しています。全件確認が必要な場合はCSVを利用してください。</p>
        ) : null}
      </div>
    </main>
  );
}
