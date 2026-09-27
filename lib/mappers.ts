import { calculateBudgetSimulation } from "@/lib/budget";
import type { DiagnosisRow } from "@/lib/supabase";
import type {
  BudgetSimulation,
  DiagnosisInput,
  DiagnosisRecord,
  DiagnosisResult,
  DiagnosisView,
  InterestScenario
} from "@/lib/types";

const finiteNumber = (value: unknown, fallback = 0) => {
  if (value === null || value === undefined || value === "") return fallback;
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : fallback;
};

const stringArray = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

function isInterestScenario(value: unknown): value is InterestScenario {
  if (typeof value !== "object" || value === null) return false;
  const scenario = value as Record<string, unknown>;
  return ["rateIncrease", "annualRate", "monthlyPayment", "monthlyIncrease"].every((key) =>
    Number.isFinite(scenario[key])
  );
}

function isBudgetSimulation(value: unknown): value is BudgetSimulation {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const simulation = value as Record<string, unknown>;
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
    "improvementMonthlyAmount",
    "improvementAnnualAmount",
    "improvementTermAmount"
  ];

  return (
    numericKeys.every((key) => Number.isFinite(simulation[key])) &&
    (simulation.repaymentBurdenRate === null || Number.isFinite(simulation.repaymentBurdenRate)) &&
    (simulation.monthlyHouseholdSurplus === null || Number.isFinite(simulation.monthlyHouseholdSurplus)) &&
    Array.isArray(simulation.interestScenarios) &&
    simulation.interestScenarios.every(isInterestScenario)
  );
}

function budgetSimulationFromResult(result: DiagnosisResult): BudgetSimulation {
  return {
    downPayment: result.downPayment,
    recommendedBudgetMin: result.recommendedBudgetMin,
    recommendedBudgetMax: result.recommendedBudgetMax,
    monthlyMortgagePayment: result.monthlyMortgagePayment,
    estimatedPropertyTaxMonthly: result.estimatedPropertyTaxMonthly,
    estimatedMaintenanceMonthly: result.estimatedMaintenanceMonthly,
    effectiveHousingCostMonthly: result.effectiveHousingCostMonthly,
    repaymentBurdenRate: result.repaymentBurdenRate,
    grossMonthlyIncome: result.grossMonthlyIncome,
    monthlyFixedCosts: result.monthlyFixedCosts,
    monthlyHouseholdSurplus: result.monthlyHouseholdSurplus,
    interestScenarios: result.interestScenarios,
    improvementMonthlyAmount: result.improvementMonthlyAmount,
    improvementAnnualAmount: result.improvementAnnualAmount,
    improvementTermAmount: result.improvementTermAmount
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
    annual_interest_rate: input.annualInterestRate,
    repayment_years: input.repaymentYears,
    monthly_rent: input.monthlyRent,
    monthly_living_expenses: input.monthlyLivingExpenses,
    life_insurance_status: input.lifeInsuranceStatus,
    life_insurance_cost: input.lifeInsuranceCost,
    car_insurance_status: input.carInsuranceStatus,
    car_insurance_cost: input.carInsuranceCost,
    communication_cost: input.communicationCost,
    subscription_cost: input.subscriptionCost,
    other_fixed_cost: input.otherFixedCost,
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
    diagnosis_comment: result.diagnosisComment,
    budget_simulation: budgetSimulationFromResult(result)
  };
}

export function fromRow(row: DiagnosisRow): DiagnosisRecord {
  const input: DiagnosisInput = {
    age: finiteNumber(row.age),
    householdIncome: finiteNumber(row.household_income),
    occupation: row.occupation ?? "",
    purchaseTiming: row.purchase_timing ?? "未定",
    housingBudget: finiteNumber(row.housing_budget),
    plannedLoanAmount: finiteNumber(row.planned_loan_amount),
    annualInterestRate: finiteNumber(row.annual_interest_rate, 0.8),
    repaymentYears: finiteNumber(row.repayment_years, 35),
    monthlyRent: finiteNumber(row.monthly_rent),
    monthlyLivingExpenses: finiteNumber(row.monthly_living_expenses),
    lifeInsuranceStatus: row.life_insurance_status ?? "わからない",
    lifeInsuranceCost: finiteNumber(row.life_insurance_cost),
    carInsuranceStatus: row.car_insurance_status ?? "車なし",
    carInsuranceCost: finiteNumber(row.car_insurance_cost),
    communicationCost: finiteNumber(row.communication_cost),
    subscriptionCost: finiteNumber(row.subscription_cost),
    otherFixedCost: finiteNumber(row.other_fixed_cost),
    savings: finiteNumber(row.savings),
    futureAnxiety: row.future_anxiety ?? "その他",
    freeText: row.free_text ?? ""
  };
  const simulation = isBudgetSimulation(row.budget_simulation)
    ? row.budget_simulation
    : calculateBudgetSimulation(input);

  return {
    ...input,
    ...simulation,
    id: row.id,
    createdAt: row.created_at,
    mortgageRiskScore: finiteNumber(row.mortgage_risk_score),
    fixedCostReductionScore: finiteNumber(row.fixed_cost_reduction_score),
    householdImprovementScore: finiteNumber(row.household_improvement_score),
    retirementRiskScore: finiteNumber(row.retirement_risk_score),
    educationCostRiskScore: finiteNumber(row.education_cost_risk_score),
    totalScore: finiteNumber(row.total_score),
    predictedHouseholdImprovementAmount: finiteNumber(
      row.predicted_household_improvement_amount,
      simulation.improvementMonthlyAmount
    ),
    predictedFixedCostReductionAmount: finiteNumber(
      row.predicted_fixed_cost_reduction_amount,
      simulation.improvementMonthlyAmount
    ),
    warnings: stringArray(row.warnings),
    nextSteps: stringArray(row.next_steps),
    diagnosisComment: row.diagnosis_comment ?? ""
  };
}

export function toDiagnosisView(record: DiagnosisRecord): DiagnosisView {
  return {
    id: record.id,
    createdAt: record.createdAt,
    repaymentYears: record.repaymentYears,
    downPayment: record.downPayment,
    recommendedBudgetMin: record.recommendedBudgetMin,
    recommendedBudgetMax: record.recommendedBudgetMax,
    monthlyMortgagePayment: record.monthlyMortgagePayment,
    estimatedPropertyTaxMonthly: record.estimatedPropertyTaxMonthly,
    estimatedMaintenanceMonthly: record.estimatedMaintenanceMonthly,
    effectiveHousingCostMonthly: record.effectiveHousingCostMonthly,
    repaymentBurdenRate: record.repaymentBurdenRate,
    grossMonthlyIncome: record.grossMonthlyIncome,
    monthlyFixedCosts: record.monthlyFixedCosts,
    monthlyHouseholdSurplus: record.monthlyHouseholdSurplus,
    interestScenarios: record.interestScenarios,
    improvementMonthlyAmount: record.improvementMonthlyAmount,
    improvementAnnualAmount: record.improvementAnnualAmount,
    improvementTermAmount: record.improvementTermAmount,
    mortgageRiskScore: record.mortgageRiskScore,
    fixedCostReductionScore: record.fixedCostReductionScore,
    householdImprovementScore: record.householdImprovementScore,
    retirementRiskScore: record.retirementRiskScore,
    educationCostRiskScore: record.educationCostRiskScore,
    totalScore: record.totalScore,
    predictedHouseholdImprovementAmount: record.predictedHouseholdImprovementAmount,
    predictedFixedCostReductionAmount: record.predictedFixedCostReductionAmount,
    warnings: record.warnings,
    nextSteps: record.nextSteps,
    diagnosisComment: record.diagnosisComment
  };
}
