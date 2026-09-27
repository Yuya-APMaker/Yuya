import { describe, expect, it } from "vitest";
import { calculateDiagnosis } from "./diagnosis";
import { fromRow, toDiagnosisView, toInsertPayload } from "./mappers";
import type { DiagnosisRow } from "./supabase";
import type { DiagnosisInput } from "./types";

const legacyRow: DiagnosisRow = {
  id: "11111111-1111-4111-8111-111111111111",
  created_at: "2026-09-26T00:00:00.000Z",
  age: 32,
  household_income: 7_000_000,
  occupation: "会社員",
  purchase_timing: "1年以内",
  housing_budget: 45_000_000,
  planned_loan_amount: 40_000_000,
  monthly_rent: 120_000,
  life_insurance_status: "加入済み",
  car_insurance_status: "車なし",
  communication_cost: 18_000,
  subscription_cost: 9_000,
  savings: 2_500_000,
  future_anxiety: "教育費",
  free_text: "個人情報を含み得る自由記述",
  mortgage_risk_score: 30,
  fixed_cost_reduction_score: 40,
  household_improvement_score: 50,
  retirement_risk_score: 40,
  education_cost_risk_score: 50,
  total_score: 58,
  predicted_household_improvement_amount: 10_000,
  predicted_fixed_cost_reduction_amount: 5_000,
  warnings: ["確認事項"],
  next_steps: ["次の準備"],
  diagnosis_comment: "既存コメント"
};

describe("Supabase mapper compatibility", () => {
  it("migration前の既存行にも初期値を補って新しい結果を表示できる", () => {
    const record = fromRow(legacyRow);

    expect(record.annualInterestRate).toBe(0.8);
    expect(record.repaymentYears).toBe(35);
    expect(record.monthlyLivingExpenses).toBe(0);
    expect(record.monthlyMortgagePayment).toBeGreaterThan(0);
    expect(record.interestScenarios).toHaveLength(4);
  });

  it("migrationで追加列がNULLになった既存行にも初期値を補う", () => {
    const record = fromRow({
      ...legacyRow,
      annual_interest_rate: null,
      repayment_years: null,
      monthly_living_expenses: null,
      life_insurance_cost: null,
      car_insurance_cost: null,
      other_fixed_cost: null,
      budget_simulation: null
    });

    expect(record.annualInterestRate).toBe(0.8);
    expect(record.repaymentYears).toBe(35);
    expect(record.monthlyLivingExpenses).toBe(0);
    expect(record.monthlyMortgagePayment).toBeGreaterThan(0);
  });

  it("ブラウザへ返す結果から元の家計入力と自由記述を除外する", () => {
    const view = toDiagnosisView(fromRow(legacyRow));

    expect(view).not.toHaveProperty("householdIncome");
    expect(view).not.toHaveProperty("savings");
    expect(view).not.toHaveProperty("freeText");
    expect(view).toHaveProperty("monthlyMortgagePayment");
  });

  it("新規保存payloadへ入力列と計算スナップショットを追加する", () => {
    const input: DiagnosisInput = {
      ...fromRow(legacyRow),
      annualInterestRate: 0.8,
      repaymentYears: 35,
      monthlyLivingExpenses: 180_000,
      lifeInsuranceCost: 12_000,
      carInsuranceCost: 0,
      otherFixedCost: 15_000
    };
    const calculated = calculateDiagnosis(input);
    const payload = toInsertPayload(input, { ...calculated, diagnosisComment: "確認コメント" });

    expect(payload.annual_interest_rate).toBe(0.8);
    expect(payload.monthly_living_expenses).toBe(180_000);
    expect(payload.budget_simulation.monthlyMortgagePayment).toBeGreaterThan(0);
  });
});
