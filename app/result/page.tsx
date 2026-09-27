"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ResultView } from "@/components/ResultView";
import { trackEvent } from "@/lib/analytics";
import type { DiagnosisView } from "@/lib/types";

function isDiagnosisView(value: unknown): value is DiagnosisView {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const diagnosis = value as Record<string, unknown>;
  const numericKeys = [
    "downPayment",
    "recommendedBudgetMin",
    "recommendedBudgetMax",
    "monthlyMortgagePayment",
    "estimatedPropertyTaxMonthly",
    "estimatedMaintenanceMonthly",
    "effectiveHousingCostMonthly",
    "grossMonthlyIncome",
    "monthlyFixedCosts",
    "repaymentYears",
    "improvementMonthlyAmount",
    "improvementAnnualAmount",
    "improvementTermAmount",
    "mortgageRiskScore",
    "fixedCostReductionScore",
    "householdImprovementScore",
    "retirementRiskScore",
    "educationCostRiskScore",
    "totalScore"
  ];
  const scenariosAreValid =
    Array.isArray(diagnosis.interestScenarios) &&
    diagnosis.interestScenarios.length === 4 &&
    diagnosis.interestScenarios.every((scenario) => {
      if (typeof scenario !== "object" || scenario === null) return false;
      const item = scenario as Record<string, unknown>;
      return ["rateIncrease", "annualRate", "monthlyPayment", "monthlyIncrease"].every((key) =>
        Number.isFinite(item[key])
      );
    });

  return (
    numericKeys.every((key) => Number.isFinite(diagnosis[key])) &&
    (diagnosis.repaymentBurdenRate === null || Number.isFinite(diagnosis.repaymentBurdenRate)) &&
    (diagnosis.monthlyHouseholdSurplus === null || Number.isFinite(diagnosis.monthlyHouseholdSurplus)) &&
    scenariosAreValid &&
    Array.isArray(diagnosis.warnings) && diagnosis.warnings.every((item) => typeof item === "string") &&
    Array.isArray(diagnosis.nextSteps) && diagnosis.nextSteps.every((item) => typeof item === "string") &&
    typeof diagnosis.diagnosisComment === "string"
  );
}

export default function ResultPage() {
  const [diagnosis, setDiagnosis] = useState<DiagnosisView | null | undefined>(undefined);

  useEffect(() => {
    let nextDiagnosis: DiagnosisView | null = null;

    try {
      const raw = sessionStorage.getItem("latestDiagnosis");
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isDiagnosisView(parsed)) {
          nextDiagnosis = parsed;
          const trackingKey = `resultViewTracked:${parsed.id ?? "local"}`;
          if (!sessionStorage.getItem(trackingKey)) {
            sessionStorage.setItem(trackingKey, "1");
            trackEvent("result_view", {
              diagnosisRef: parsed.id,
              metadata: { version: "budget-v1" }
            });
          }
        } else {
          sessionStorage.removeItem("latestDiagnosis");
        }
      }
    } catch {
      nextDiagnosis = null;
    }

    // sessionStorage is browser-only, so the hydrated result is resolved after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDiagnosis(nextDiagnosis);
  }, []);

  if (diagnosis === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink px-4 text-white">
        <p aria-live="polite" className="text-sm text-white/60">結果を読み込んでいます…</p>
      </main>
    );
  }

  if (!diagnosis) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink px-4 text-white">
        <div className="lux-card max-w-md p-6 text-center">
          <p className="text-lg font-bold">診断結果が見つかりません</p>
          <p className="mt-2 text-sm leading-6 text-white/60">もう一度入力すると、最新のシミュレーション結果を確認できます。</p>
          <Link href="/" className="gold-button mt-5">診断フォームへ戻る</Link>
        </div>
      </main>
    );
  }

  return <ResultView diagnosis={diagnosis} />;
}
