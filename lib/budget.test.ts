import { describe, expect, it } from "vitest";
import {
  BUDGET_LIMITS,
  calculateBudgetSimulation,
  calculateMonthlyMortgagePayment,
  type BudgetCalculationInput
} from "./budget";

const standardInput: BudgetCalculationInput = {
  householdIncome: 7_000_000,
  housingBudget: 45_000_000,
  plannedLoanAmount: 40_000_000,
  annualInterestRate: 0.8,
  repaymentYears: 35,
  monthlyLivingExpenses: 200_000,
  communicationCost: 18_000,
  subscriptionCost: 9_000,
  lifeInsuranceCost: 15_000,
  carInsuranceCost: 7_000,
  otherFixedCost: 10_000
};

describe("calculateMonthlyMortgagePayment", () => {
  it("元利均等返済の月額を計算する", () => {
    expect(calculateMonthlyMortgagePayment(40_000_000, 0.8, 35)).toBe(109_224);
  });

  it("金利0%では元金を返済回数で均等割りする", () => {
    expect(calculateMonthlyMortgagePayment(42_000_000, 0, 35)).toBe(100_000);
  });

  it("借入0円では返済額を0円にする", () => {
    expect(calculateMonthlyMortgagePayment(0, 20, 50)).toBe(0);
  });

  it.each([1, 50])("返済期間の境界値%d年を受け入れる", (repaymentYears) => {
    expect(calculateMonthlyMortgagePayment(12_000_000, 1, repaymentYears)).toBeGreaterThan(0);
  });

  it.each([0, 51, 1.5])("不正な返済期間%s年を拒否する", (repaymentYears) => {
    expect(() => calculateMonthlyMortgagePayment(12_000_000, 1, repaymentYears)).toThrow();
  });

  it.each([
    [Number.NaN, 1, 35],
    [Number.POSITIVE_INFINITY, 1, 35],
    [-1, 1, 35],
    [BUDGET_LIMITS.housingAmount + 1, 1, 35],
    [12_000_000, -0.01, 35],
    [12_000_000, 20.01, 35]
  ])("finite・非負・上限の制約に違反する値を拒否する", (principal, rate, years) => {
    expect(() => calculateMonthlyMortgagePayment(principal, rate, years)).toThrow();
  });
});

describe("calculateBudgetSimulation", () => {
  it("通常ケースの予算、住居費、負担率、余力、改善シナリオを算出する", () => {
    const result = calculateBudgetSimulation(standardInput);

    expect(result).toMatchObject({
      downPayment: 5_000_000,
      recommendedBudgetMin: 47_700_000,
      recommendedBudgetMax: 58_400_000,
      monthlyMortgagePayment: 109_224,
      estimatedPropertyTaxMonthly: 26_000,
      estimatedMaintenanceMonthly: 19_000,
      effectiveHousingCostMonthly: 154_224,
      repaymentBurdenRate: 18.7,
      grossMonthlyIncome: 583_333,
      monthlyFixedCosts: 59_000,
      monthlyHouseholdSurplus: 170_109,
      improvementMonthlyAmount: 5_900,
      improvementAnnualAmount: 70_800,
      improvementTermAmount: 2_478_000
    });
  });

  it("現在、+0.5%、+1.0%、+2.0%の金利上昇を比較する", () => {
    const result = calculateBudgetSimulation(standardInput);

    expect(result.interestScenarios).toEqual([
      { rateIncrease: 0, annualRate: 0.8, monthlyPayment: 109_224, monthlyIncrease: 0 },
      { rateIncrease: 0.5, annualRate: 1.3, monthlyPayment: 118_593, monthlyIncrease: 9_369 },
      { rateIncrease: 1, annualRate: 1.8, monthlyPayment: 128_437, monthlyIncrease: 19_213 },
      { rateIncrease: 2, annualRate: 2.8, monthlyPayment: 149_510, monthlyIncrease: 40_286 }
    ]);
  });

  it("借入0円でも購入価格に基づく税・修繕の概算を残す", () => {
    const result = calculateBudgetSimulation({
      ...standardInput,
      housingBudget: 10_000_000,
      plannedLoanAmount: 0
    });

    expect(result.downPayment).toBe(10_000_000);
    expect(result.monthlyMortgagePayment).toBe(0);
    expect(result.estimatedPropertyTaxMonthly).toBe(6_000);
    expect(result.estimatedMaintenanceMonthly).toBe(4_000);
    expect(result.repaymentBurdenRate).toBe(0);
    expect(result.interestScenarios.every((scenario) => scenario.monthlyPayment === 0)).toBe(true);
  });

  it("年収0円では負担率と家計余力を算出不能にする", () => {
    const result = calculateBudgetSimulation({
      ...standardInput,
      householdIncome: 0
    });

    expect(result.grossMonthlyIncome).toBe(0);
    expect(result.repaymentBurdenRate).toBeNull();
    expect(result.monthlyHouseholdSurplus).toBeNull();
    expect(result.recommendedBudgetMin).toBe(result.downPayment);
    expect(result.recommendedBudgetMax).toBe(result.downPayment);
  });

  it("極端に高い借入では高い負担率と負の家計余力を返す", () => {
    const result = calculateBudgetSimulation({
      ...standardInput,
      householdIncome: 3_000_000,
      housingBudget: 200_000_000,
      plannedLoanAmount: 200_000_000,
      annualInterestRate: 5
    });

    expect(result.repaymentBurdenRate).not.toBeNull();
    expect(result.repaymentBurdenRate!).toBeGreaterThan(100);
    expect(result.monthlyHouseholdSurplus).not.toBeNull();
    expect(result.monthlyHouseholdSurplus!).toBeLessThan(0);
  });

  it("支出が少ないケースでは正の家計余力を返す", () => {
    expect(calculateBudgetSimulation(standardInput).monthlyHouseholdSurplus).toBeGreaterThan(0);
  });

  it("支出が大きいケースでは負の家計余力を返す", () => {
    const result = calculateBudgetSimulation({
      ...standardInput,
      monthlyLivingExpenses: 500_000
    });

    expect(result.monthlyHouseholdSurplus).toBeLessThan(0);
  });

  it.each([1, 50])("返済期間境界値%d年で全体計算できる", (repaymentYears) => {
    expect(
      calculateBudgetSimulation({ ...standardInput, repaymentYears }).monthlyMortgagePayment
    ).toBeGreaterThan(0);
  });

  it.each([0, 51, 1.5])("不正な返済期間%s年を拒否する", (repaymentYears) => {
    expect(() => calculateBudgetSimulation({ ...standardInput, repaymentYears })).toThrow();
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -1, 20.01])(
    "不正な入力金利%s%%を拒否する",
    (annualInterestRate) => {
      expect(() =>
        calculateBudgetSimulation({ ...standardInput, annualInterestRate })
      ).toThrow();
    }
  );

  it.each([
    ["householdIncome", Number.NaN],
    ["housingBudget", Number.POSITIVE_INFINITY],
    ["plannedLoanAmount", -1],
    ["monthlyLivingExpenses", BUDGET_LIMITS.monthlyExpense + 1]
  ] as const)("%sの不正値を拒否する", (key, value) => {
    expect(() => calculateBudgetSimulation({ ...standardInput, [key]: value })).toThrow();
  });
});
