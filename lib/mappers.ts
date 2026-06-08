import type { DiagnosisRow } from "@/lib/supabase";
import type { DiagnosisInput, DiagnosisRecord, DiagnosisResult } from "@/lib/types";

export function inputFromBody(body: Record<string, unknown>): DiagnosisInput {
  const numberValue = (key: string) => Number(body[key] ?? 0);
  const stringValue = (key: string) => String(body[key] ?? "");

  return {
    age: numberValue("age"),
    householdIncome: numberValue("householdIncome"),
    occupation: stringValue("occupation"),
    purchaseTiming: stringValue("purchaseTiming"),
    housingBudget: numberValue("housingBudget"),
    plannedLoanAmount: numberValue("plannedLoanAmount"),
    monthlyRent: numberValue("monthlyRent"),
    lifeInsuranceStatus: stringValue("lifeInsuranceStatus"),
    carInsuranceStatus: stringValue("carInsuranceStatus"),
    communicationCost: numberValue("communicationCost"),
    subscriptionCost: numberValue("subscriptionCost"),
    savings: numberValue("savings"),
    futureAnxiety: stringValue("futureAnxiety"),
    freeText: stringValue("freeText")
  };
}

export function toInsertPayload(input: DiagnosisInput, result: DiagnosisResult) {
  return {
    age: input.age,
    household_income: input.householdIncome,
    occupation: input.occupation,
    purchase_timing: input.purchaseTiming,
    housing_budget: input.housingBudget,
    planned_loan_amount: input.plannedLoanAmount,
    monthly_rent: input.monthlyRent,
    life_insurance_status: input.lifeInsuranceStatus,
    car_insurance_status: input.carInsuranceStatus,
    communication_cost: input.communicationCost,
    subscription_cost: input.subscriptionCost,
    savings: input.savings,
    future_anxiety: input.futureAnxiety,
    free_text: input.freeText,
    mortgage_risk_score: result.mortgageRiskScore,
    fixed_cost_reduction_score: result.fixedCostReductionScore,
    household_improvement_score: result.householdImprovementScore,
    retirement_risk_score: result.retirementRiskScore,
    education_cost_risk_score: result.educationCostRiskScore,
    total_score: result.totalScore,
    predicted_household_improvement_amount: result.predictedHouseholdImprovementAmount,
    predicted_fixed_cost_reduction_amount: result.predictedFixedCostReductionAmount,
    warnings: result.warnings,
    next_steps: result.nextSteps,
    diagnosis_comment: result.diagnosisComment
  };
}

export function fromRow(row: DiagnosisRow): DiagnosisRecord {
  return {
    id: row.id,
    createdAt: row.created_at,
    age: row.age,
    householdIncome: row.household_income,
    occupation: row.occupation,
    purchaseTiming: row.purchase_timing,
    housingBudget: row.housing_budget,
    plannedLoanAmount: row.planned_loan_amount,
    monthlyRent: row.monthly_rent,
    lifeInsuranceStatus: row.life_insurance_status,
    carInsuranceStatus: row.car_insurance_status,
    communicationCost: row.communication_cost,
    subscriptionCost: row.subscription_cost,
    savings: row.savings,
    futureAnxiety: row.future_anxiety,
    freeText: row.free_text,
    mortgageRiskScore: row.mortgage_risk_score,
    fixedCostReductionScore: row.fixed_cost_reduction_score,
    householdImprovementScore: row.household_improvement_score,
    retirementRiskScore: row.retirement_risk_score,
    educationCostRiskScore: row.education_cost_risk_score,
    totalScore: row.total_score,
    predictedHouseholdImprovementAmount: row.predicted_household_improvement_amount,
    predictedFixedCostReductionAmount: row.predicted_fixed_cost_reduction_amount,
    warnings: row.warnings,
    nextSteps: row.next_steps,
    diagnosisComment: row.diagnosis_comment
  };
}
