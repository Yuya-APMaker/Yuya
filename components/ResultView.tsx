"use client";

import type { DiagnosisRecord } from "@/lib/types";
import { ScoreBar } from "@/components/ScoreBar";

const yen = (value: number) => new Intl.NumberFormat("ja-JP").format(value);

export function ResultView({ diagnosis }: { diagnosis: DiagnosisRecord }) {
  const bookingUrl = process.env.NEXT_PUBLIC_FP_BOOKING_URL || "https://x.gd/LCg9E";

  return (
    <main className="min-h-screen bg-ink px-4 py-8 text-white">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6">
          <p className="text-sm font-semibold text-champagne">家づくりお金診断</p>
          <h1 className="mt-2 text-3xl font-bold tracking-normal text-white">購入前に必ず確認したい診断結果</h1>
          <p className="mt-3 text-sm leading-6 text-white/65">住宅ローンは一度組むと長く続きます。小さな見落としが、購入後の家計負担に変わる前に確認しましょう。</p>
        </div>

        <section className="mb-5 rounded-lg border border-red-400/30 bg-red-950/25 p-5 shadow-glow">
          <p className="text-xs font-bold uppercase tracking-widest text-red-200">Important</p>
          <h2 className="mt-2 text-2xl font-black text-white">このまま購入判断を進める前に、家計とローン条件の確認が必要です</h2>
          <p className="mt-3 text-sm leading-7 text-red-50/80">
            診断スコアが高く見える場合でも、金利上昇、固定費の増加、教育費、老後資金が重なると返済余力は一気に変わります。
            住宅ローン破綻の多くは、契約前の見落としを放置したまま進めてしまうことが原因です。
          </p>
        </section>

        <section className="lux-card mb-5 p-5">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm text-white/60">総合スコア</p>
              <div className="mt-1 text-5xl font-black text-champagne">{diagnosis.totalScore}</div>
            </div>
            <p className="max-w-48 text-right text-sm leading-6 text-white/60">高いほど購入前の家計余力が安定しています。</p>
          </div>
          <div className="mt-5">
            <ScoreBar label="総合スコア" score={diagnosis.totalScore} tone="total" />
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <ScoreBar label="住宅ローンリスク" score={diagnosis.mortgageRiskScore} />
          <ScoreBar label="固定費削減余地" score={diagnosis.fixedCostReductionScore} />
          <ScoreBar label="家計改善余地" score={diagnosis.householdImprovementScore} />
          <ScoreBar label="老後資金リスク" score={diagnosis.retirementRiskScore} />
          <ScoreBar label="教育費リスク" score={diagnosis.educationCostRiskScore} />
        </section>

        <section className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="lux-card p-5">
            <p className="text-sm text-white/60">家計改善額予測</p>
            <p className="mt-2 text-3xl font-bold text-champagne">月 {yen(diagnosis.predictedHouseholdImprovementAmount)} 円</p>
          </div>
          <div className="lux-card p-5">
            <p className="text-sm text-white/60">固定費削減額予測</p>
            <p className="mt-2 text-3xl font-bold text-champagne">月 {yen(diagnosis.predictedFixedCostReductionAmount)} 円</p>
          </div>
        </section>

        <section className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="lux-card p-5">
            <h2 className="text-lg font-bold">注意ポイント</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-white/75">
              {diagnosis.warnings.map((warning) => (
                <li key={warning} className="border-l border-champagne/50 pl-3">{warning}</li>
              ))}
            </ul>
          </div>
          <div className="lux-card p-5">
            <h2 className="text-lg font-bold">今後必要な準備</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-white/75">
              {diagnosis.nextSteps.map((step) => (
                <li key={step} className="border-l border-champagne/50 pl-3">{step}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lux-card mt-5 p-5">
          <h2 className="text-lg font-bold">診断コメント</h2>
          <p className="mt-4 text-sm leading-7 text-white/75">{diagnosis.diagnosisComment}</p>
        </section>

        <section className="lux-card mt-5 border-champagne/40 p-5">
          <h2 className="text-lg font-bold text-champagne">無料相談で確認すべき理由</h2>
          <p className="mt-3 text-sm leading-7 text-white/75">
            住宅購入後に返済額・保険・通信費・教育費をまとめて見直すのは簡単ではありません。
            契約前の今なら、借入額、月々の返済、固定費、将来資金を調整できる余地があります。
          </p>
          <div className="mt-4 rounded-md border border-champagne/30 bg-champagne/10 p-4 text-sm leading-6 text-champagne">
            無料相談枠には限りがあります。購入判断を進める前に、早めの家計チェックをおすすめします。
          </div>
        </section>

        <div className="sticky bottom-0 -mx-4 mt-6 border-t border-white/10 bg-ink/90 p-4 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
          <a className="gold-button w-full" href={bookingUrl} target="_blank" rel="noreferrer">
            今すぐ無料でFPに相談する
          </a>
        </div>
      </div>
    </main>
  );
}
