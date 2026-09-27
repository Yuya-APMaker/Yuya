import { describe, expect, it } from "vitest";
import { InputValidationError, parseDiagnosisInput } from "./validation";

const validBody = {
  age: "32",
  householdIncome: "7000000",
  occupation: "会社員",
  purchaseTiming: "1年以内",
  housingBudget: "45000000",
  plannedLoanAmount: "40000000",
  monthlyRent: "120000",
  lifeInsuranceStatus: "加入済み",
  carInsuranceStatus: "車なし",
  communicationCost: "18000",
  subscriptionCost: "9000",
  savings: "2500000",
  futureAnxiety: "住宅ローン返済",
  freeText: "教育費も確認したい",
  annualInterestRate: "0.8",
  repaymentYears: "35",
  monthlyLivingExpenses: "180000",
  lifeInsuranceCost: "12000",
  carInsuranceCost: "0",
  otherFixedCost: "15000"
};

describe("parseDiagnosisInput", () => {
  it("フォーム文字列を安全な数値へ変換する", () => {
    expect(parseDiagnosisInput(validBody)).toMatchObject({
      age: 32,
      householdIncome: 7_000_000,
      annualInterestRate: 0.8,
      repaymentYears: 35,
      monthlyLivingExpenses: 180_000
    });
  });

  it("旧フォームpayloadでは新規項目へ後方互換の初期値を使う", () => {
    const legacyBody = { ...validBody } as Record<string, unknown>;
    for (const key of [
      "annualInterestRate",
      "repaymentYears",
      "monthlyLivingExpenses",
      "lifeInsuranceCost",
      "carInsuranceCost",
      "otherFixedCost"
    ]) {
      delete legacyBody[key];
    }

    expect(parseDiagnosisInput(legacyBody)).toMatchObject({
      annualInterestRate: 0.8,
      repaymentYears: 35,
      monthlyLivingExpenses: 0,
      lifeInsuranceCost: 0,
      carInsuranceCost: 0,
      otherFixedCost: 0
    });
  });

  it("年収0円を有効な境界値として受け入れる", () => {
    expect(parseDiagnosisInput({ ...validBody, householdIncome: 0 }).householdIncome).toBe(0);
  });

  it.each([1, 50])("返済期間の境界値%d年を受け入れる", (repaymentYears) => {
    expect(parseDiagnosisInput({ ...validBody, repaymentYears }).repaymentYears).toBe(repaymentYears);
  });

  it.each([0, 51, 1.5])("不正な返済期間%s年を拒否する", (repaymentYears) => {
    expect(() => parseDiagnosisInput({ ...validBody, repaymentYears })).toThrow(InputValidationError);
  });

  it.each([
    ["age", ""],
    ["householdIncome", "not-a-number"],
    ["plannedLoanAmount", -1],
    ["annualInterestRate", 20.1],
    ["occupation", ""],
    ["purchaseTiming", "明日"]
  ])("%sの未入力・不正値を拒否する", (field, value) => {
    expect(() => parseDiagnosisInput({ ...validBody, [field]: value })).toThrow(InputValidationError);
  });

  it("過度に長い自由記述を拒否する", () => {
    expect(() => parseDiagnosisInput({ ...validBody, freeText: "あ".repeat(2_001) })).toThrow(
      InputValidationError
    );
  });
});
