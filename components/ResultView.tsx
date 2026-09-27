"use client";

import { useEffect, useRef } from "react";
import { ScoreBar } from "@/components/ScoreBar";
import { trackEvent } from "@/lib/analytics";
import type { DiagnosisView } from "@/lib/types";

const numberFormatter = new Intl.NumberFormat("ja-JP");
const yen = (value: number) => numberFormatter.format(Math.round(value));

function safeHttpsUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function ResultView({
  diagnosis,
  enableTracking = true
}: {
  diagnosis: DiagnosisView;
  enableTracking?: boolean;
}) {
  const bookingUrl = safeHttpsUrl(process.env.NEXT_PUBLIC_FP_BOOKING_URL || "https://x.gd/LCg9E");
  const ctaRef = useRef<HTMLElement>(null);
  const hasTrackedCtaView = useRef(false);
  const surplusIsNegative = diagnosis.monthlyHouseholdSurplus !== null && diagnosis.monthlyHouseholdSurplus < 0;

  useEffect(() => {
    if (!enableTracking || !ctaRef.current || hasTrackedCtaView.current) return;
    const trackingKey = `fpCtaViewTracked:${diagnosis.id ?? "local"}`;
    try {
      if (sessionStorage.getItem(trackingKey)) {
        hasTrackedCtaView.current = true;
        return;
      }
    } catch {
      // Tracking remains best-effort when browser storage is unavailable.
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || hasTrackedCtaView.current) return;
        hasTrackedCtaView.current = true;
        try {
          sessionStorage.setItem(trackingKey, "1");
        } catch {
          // Tracking remains best-effort when browser storage is unavailable.
        }
        trackEvent("fp_cta_view", {
          diagnosisRef: diagnosis.id,
          metadata: { placement: "detail", version: "budget-v1" }
        });
        observer.disconnect();
      },
      { threshold: 0.35 }
    );
    observer.observe(ctaRef.current);
    return () => observer.disconnect();
  }, [diagnosis.id, enableTracking]);

  function handleCtaClick() {
    if (!enableTracking) return;
    trackEvent("fp_cta_click", {
      diagnosisRef: diagnosis.id,
      metadata: { placement: "detail", version: "budget-v1" }
    });
  }

  return (
    <main className="min-h-screen bg-ink px-4 py-7 text-white sm:py-10">
      <div className="mx-auto max-w-4xl">
        <header className="mb-6">
          <p className="text-sm font-semibold text-champagne">家づくりお金診断</p>
          <h1 className="mt-2 text-3xl font-black leading-tight text-white sm:text-4xl">
            あなたの家づくり予算シミュレーション
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-white/65">
            入力いただいた収入・住宅ローン・生活費・固定費から、購入後の家計を具体的な金額で整理しました。
          </p>
        </header>

        <aside className="mb-5 rounded-xl border border-champagne/25 bg-champagne/10 p-4 text-xs leading-6 text-white/70">
          本診断は入力情報をもとにした簡易シミュレーションであり、住宅ローン審査結果や将来の家計状況を保証するものではありません。
          金融商品の推奨、融資審査、投資助言、正式なファイナンシャルプランニングを行うものではありません。
        </aside>

        <section className="lux-card overflow-hidden border-champagne/35 p-5 sm:p-7">
          <SectionLabel number="1" label="住宅予算目安" />
          <p className="mt-4 text-3xl font-black tracking-tight text-champagne sm:text-5xl">
            {yen(diagnosis.recommendedBudgetMin)}円
            <span className="mx-2 text-xl text-white/45 sm:text-3xl">〜</span>
            {yen(diagnosis.recommendedBudgetMax)}円
          </p>
          <p className="mt-4 text-xs leading-6 text-white/55">
            額面世帯年収に対する年間返済額20〜25%を目安に、入力金利・返済期間と頭金概算
            {yen(diagnosis.downPayment)}円から逆算した参考レンジです。正式な借入可能額ではありません。
          </p>
        </section>

        <section className="mt-5 grid gap-4 sm:grid-cols-2">
          <MetricCard number="2" label="月々の住宅ローン" value={`${yen(diagnosis.monthlyMortgagePayment)}円`} suffix="／月">
            入力した借入予定額を元利均等返済で計算しています。
          </MetricCard>
          <MetricCard number="3" label="実質住居費" value={`${yen(diagnosis.effectiveHousingCostMonthly)}円`} suffix="／月">
            ローンに固定資産税等と修繕費の月割概算を加えた金額です。
          </MetricCard>
        </section>

        <section className="lux-card mt-4 p-5 sm:p-6">
          <h2 className="text-sm font-bold text-white">実質住居費の内訳</h2>
          <dl className="mt-4 divide-y divide-white/10 text-sm">
            <BreakdownRow label="住宅ローン返済" value={diagnosis.monthlyMortgagePayment} />
            <BreakdownRow label="固定資産税等（月割概算）" value={diagnosis.estimatedPropertyTaxMonthly} />
            <BreakdownRow label="修繕費積立（月額目安）" value={diagnosis.estimatedMaintenanceMonthly} />
          </dl>
          <p className="mt-4 text-xs leading-6 text-white/50">
            計算上、固定資産税等は購入価格の年0.7%、修繕費は年0.5%を仮置きしています。実額は地域、物件種別、評価額、築年数等で変わります。
          </p>
        </section>

        <section className="lux-card mt-5 p-5 sm:p-6">
          <SectionLabel number="4" label="返済負担率" />
          {diagnosis.repaymentBurdenRate === null ? (
            <p className="mt-4 text-2xl font-bold text-white">算出できません</p>
          ) : (
            <p className="mt-4 text-4xl font-black text-champagne">{diagnosis.repaymentBurdenRate}%</p>
          )}
          <p className="mt-3 text-xs leading-6 text-white/55">
            年間住宅ローン返済額 ÷ 額面世帯年収で算出した比較指標です。数値だけで安全・危険を断定するものではありません。
          </p>
        </section>

        <section className="lux-card mt-5 p-5 sm:p-6">
          <SectionLabel number="5" label="金利上昇シミュレーション" />
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {diagnosis.interestScenarios.map((scenario) => (
              <div key={scenario.rateIncrease} className="rounded-lg border border-white/10 bg-black/35 p-3">
                <p className="text-xs text-white/55">
                  {scenario.rateIncrease === 0 ? "現在" : `+${scenario.rateIncrease.toFixed(1)}%`}
                </p>
                <p className="mt-1 text-sm font-bold text-champagne">年 {scenario.annualRate.toFixed(2)}%</p>
                <p className="mt-3 text-lg font-black text-white">{yen(scenario.monthlyPayment)}円</p>
                <p className="mt-1 text-[11px] text-white/45">
                  {scenario.monthlyIncrease === 0 ? "基準" : `月 +${yen(scenario.monthlyIncrease)}円`}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-6 text-white/50">借入残高が変わらない前提で、入力金利だけを上げた比較です。</p>
        </section>

        <section className="lux-card mt-5 p-5 sm:p-6">
          <SectionLabel number="6" label="購入後の月間家計余力" />
          {diagnosis.monthlyHouseholdSurplus === null ? (
            <p className="mt-4 text-2xl font-bold text-white">算出できません</p>
          ) : (
            <p className={`mt-4 text-4xl font-black ${surplusIsNegative ? "text-amber-300" : "text-champagne"}`}>
              {diagnosis.monthlyHouseholdSurplus < 0 ? "−" : ""}{yen(Math.abs(diagnosis.monthlyHouseholdSurplus))}円
              <span className="ml-1 text-sm font-medium text-white/50">／月</span>
            </p>
          )}
          <div className="mt-4 grid gap-2 text-xs text-white/60 sm:grid-cols-3">
            <SmallStat label="額面月収概算" value={`${yen(diagnosis.grossMonthlyIncome)}円`} />
            <SmallStat label="実質住居費" value={`${yen(diagnosis.effectiveHousingCostMonthly)}円`} />
            <SmallStat label="入力した固定費" value={`${yen(diagnosis.monthlyFixedCosts)}円`} />
          </div>
          <p className="mt-4 text-xs leading-6 text-white/50">
            額面月収 − 実質住居費 − 入力した生活費・固定費の参考値です。税金・社会保険料を差し引いていないため、実際の手取りベースの余力はこの金額より小さくなります。
          </p>
        </section>

        <section className="lux-card mt-5 p-5 sm:p-6">
          <SectionLabel number="7" label="家計改善シミュレーション" />
          <p className="mt-3 text-sm leading-7 text-white/70">
            通信費・サブスク・保険・その他固定費を合計で10%見直せた場合の例です。実際に削減できることを保証するものではありません。
          </p>
          <div className="mt-5 grid grid-cols-3 gap-2">
            <SmallStat label="1か月" value={`${yen(diagnosis.improvementMonthlyAmount)}円`} emphasis />
            <SmallStat label="1年間" value={`${yen(diagnosis.improvementAnnualAmount)}円`} emphasis />
            <SmallStat label={`${diagnosis.repaymentYears}年間`} value={`${yen(diagnosis.improvementTermAmount)}円`} emphasis />
          </div>
        </section>

        <section className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="lux-card p-5 sm:p-6">
            <SectionLabel number="8" label="注意ポイント" />
            <ul className="mt-4 space-y-3 text-sm leading-6 text-white/75">
              {diagnosis.warnings.map((warning) => (
                <li key={warning} className="border-l-2 border-champagne/45 pl-3">{warning}</li>
              ))}
            </ul>
          </div>
          <div className="lux-card p-5 sm:p-6">
            <SectionLabel number="9" label="今後必要な準備" />
            <ol className="mt-4 space-y-3 text-sm leading-6 text-white/75">
              {diagnosis.nextSteps.map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs text-champagne">{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="lux-card mt-5 p-5 sm:p-6">
          <h2 className="text-lg font-bold">入力内容に基づく確認ポイント</h2>
          <p className="mt-4 text-sm leading-7 text-white/75">{diagnosis.diagnosisComment}</p>
          <p className="mt-3 text-xs leading-5 text-white/45">文章はルールベース、または設定時のみAIで整理します。金額計算はすべて同じ決定論的ロジックです。</p>
        </section>

        <details className="lux-card mt-5 p-5">
          <summary className="cursor-pointer text-sm font-bold text-white/75">従来の診断スコアも確認する</summary>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <ScoreBar label="総合スコア" score={diagnosis.totalScore} tone="total" />
            <ScoreBar label="住宅ローンリスク" score={diagnosis.mortgageRiskScore} />
            <ScoreBar label="固定費削減余地" score={diagnosis.fixedCostReductionScore} />
            <ScoreBar label="家計改善余地" score={diagnosis.householdImprovementScore} />
            <ScoreBar label="老後資金リスク" score={diagnosis.retirementRiskScore} />
            <ScoreBar label="教育費リスク" score={diagnosis.educationCostRiskScore} />
          </div>
          <p className="mt-4 text-xs leading-5 text-white/45">スコアは補助指標です。購入判断では上の具体的な金額と前提条件を優先してください。</p>
        </details>

        <section ref={ctaRef} className="mt-7 rounded-xl border border-champagne/40 bg-gradient-to-b from-champagne/15 to-panel p-5 shadow-glow sm:p-8">
          <p className="text-sm font-semibold text-champagne">もっと詳しく家づくり予算を確認したい方へ</p>
          <h2 className="mt-2 text-2xl font-black leading-tight text-white">今回の結果を、実際の購入計画まで掘り下げる</h2>
          <p className="mt-4 text-sm leading-7 text-white/70">
            この診断は簡易シミュレーションです。実際の住宅購入では、住宅ローン金利、教育費、保険、固定資産税、修繕費、老後資金も含めて考える必要があります。
          </p>
          <p className="mt-3 text-sm leading-7 text-white/70">
            希望する方は、今回の診断結果をもとに、FPとの無料相談でより詳しい家づくり予算を確認できます。
          </p>
          {bookingUrl ? (
            <a
              className="gold-button mt-6 w-full"
              href={bookingUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleCtaClick}
            >
              無料で詳しい予算を確認する
            </a>
          ) : (
            <p className="mt-6 rounded-lg border border-white/10 bg-black/30 p-4 text-sm text-white/60">現在、相談ページを準備中です。</p>
          )}
          <p className="mt-3 text-center text-xs leading-5 text-white/50">ボタンの先はFPとの無料相談予約ページです。</p>
        </section>

        <p className="mx-auto mt-6 max-w-3xl text-center text-[11px] leading-5 text-white/35">
          表示結果は概算です。契約・借入・金融商品選択などの最終判断は、金融機関や有資格者へ個別にご確認ください。
        </p>
      </div>
    </main>
  );
}

function SectionLabel({ number, label }: { number: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-champagne text-xs font-black text-black">{number}</span>
      <h2 className="text-sm font-bold text-white/80">{label}</h2>
    </div>
  );
}

function MetricCard({ number, label, value, suffix, children }: { number: string; label: string; value: string; suffix: string; children: React.ReactNode }) {
  return (
    <article className="lux-card p-5 sm:p-6">
      <SectionLabel number={number} label={label} />
      <p className="mt-4 text-3xl font-black text-champagne">{value}<span className="ml-1 text-xs font-medium text-white/45">{suffix}</span></p>
      <p className="mt-3 text-xs leading-6 text-white/50">{children}</p>
    </article>
  );
}

function BreakdownRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <dt className="text-white/60">{label}</dt>
      <dd className="font-bold text-white">{yen(value)}円</dd>
    </div>
  );
}

function SmallStat({ label, value, emphasis = false }: { label: string; value: string; emphasis?: boolean }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/30 p-3 text-center">
      <p className="text-[11px] leading-4 text-white/50">{label}</p>
      <p className={`mt-1 break-words font-bold ${emphasis ? "text-sm text-champagne sm:text-lg" : "text-sm text-white"}`}>{value}</p>
    </div>
  );
}
