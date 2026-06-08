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
          <h1 className="mt-2 text-3xl font-bold tracking-normal text-white">診断結果</h1>
          <p className="mt-3 text-sm leading-6 text-white/65">住宅購入前の家計バランスを、リスクと改善余地から整理しました。</p>
        </div>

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

        <div className="sticky bottom-0 -mx-4 mt-6 border-t border-white/10 bg-ink/90 p-4 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
          <a className="gold-button w-full" href={bookingUrl} target="_blank" rel="noreferrer">
            無料でFPに相談する
          </a>
        </div>
      </div>
    </main>
  );
}
