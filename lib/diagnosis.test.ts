import { describe, expect, it } from "vitest";
import { calculateDiagnosis } from "./diagnosis";
import type { DiagnosisInput } from "./types";

const input: DiagnosisInput = {
  age: 32,
  householdIncome: 7_000_000,
  occupation: "会社員",
  purchaseTiming: "1年以内",
  housingBudget: 45_000_000,
  plannedLoanAmount: 40_000_000,
  annualInterestRate: 0.8,
  repaymentYears: 35,
  monthlyRent: 120_000,
  monthlyLivingExpenses: 180_000,
  lifeInsuranceStatus: "加入済み",
  lifeInsuranceCost: 12_000,
  carInsuranceStatus: "車なし",
  carInsuranceCost: 0,
  communicationCost: 18_000,
  subscriptionCost: 9_000,
  otherFixedCost: 15_000,
  savings: 2_500_000,
  futureAnxiety: "住宅ローン返済",
  freeText: "教育費も確認したい"
};

describe("calculateDiagnosis", () => {
  it("具体的な予算シミュレーションと従来スコアを同時に返す", () => {
    const result = calculateDiagnosis(input);

    expect(result.monthlyMortgagePayment).toBeGreaterThan(0);
    expect(result.effectiveHousingCostMonthly).toBeGreaterThan(result.monthlyMortgagePayment);
    expect(result.interestScenarios).toHaveLength(4);
    expect(result.totalScore).toBeGreaterThanOrEqual(0);
    expect(result.totalScore).toBeLessThanOrEqual(100);
  });

  it("年収0円・借入ありを低リスクとして扱わない", () => {
    const result = calculateDiagnosis({ ...input, householdIncome: 0 });

    expect(result.repaymentBurdenRate).toBeNull();
    expect(result.monthlyHouseholdSurplus).toBeNull();
    expect(result.mortgageRiskScore).toBe(100);
    expect(result.warnings.some((warning) => warning.includes("世帯年収が0円"))).toBe(true);
  });
});
