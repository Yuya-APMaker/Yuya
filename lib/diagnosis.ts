import { calculateBudgetSimulation } from "@/lib/budget";
import type { DiagnosisInput, DiagnosisResult } from "@/lib/types";

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

const includesAny = (text: string, words: string[]) => words.some((word) => text.includes(word));

export function buildFallbackComment(input: DiagnosisInput, result: Omit<DiagnosisResult, "diagnosisComment">) {
  const mainConcern = result.warnings[0] ?? "住宅購入後の家計バランスを確認しましょう。";
  const anxiety = input.futureAnxiety || "将来資金";

  return [
    `今回の簡易シミュレーションでは、${mainConcern}`,
    `「${anxiety}」については、実際の手取り収入と教育費など今後の支出を加えて確認すると、予算の解像度が上がります。`,
    "個別に相談する場合は、金利上昇時の返済額、購入後に残す現金、将来支出を同じ条件で比較してもらいましょう。"
  ].join("");
}

export function calculateDiagnosis(input: DiagnosisInput): Omit<DiagnosisResult, "diagnosisComment"> {
  const simulation = calculateBudgetSimulation(input);
  const incomeMonthly = input.householdIncome / 12;
  const loanMultiple =
    input.householdIncome > 0
      ? input.plannedLoanAmount / input.householdIncome
      : input.plannedLoanAmount > 0
        ? Number.POSITIVE_INFINITY
        : 0;
  const budgetMultiple =
    input.householdIncome > 0
      ? input.housingBudget / input.householdIncome
      : input.housingBudget > 0
        ? Number.POSITIVE_INFINITY
        : 0;
  const savingsMonths = incomeMonthly > 0 ? input.savings / incomeMonthly : 0;
  const combinedText = `${input.futureAnxiety} ${input.freeText}`;

  let mortgageRiskScore = 28;
  if (simulation.repaymentBurdenRate === null && input.plannedLoanAmount > 0) mortgageRiskScore = 100;
  else if ((simulation.repaymentBurdenRate ?? 0) >= 35) mortgageRiskScore += 55;
  else if ((simulation.repaymentBurdenRate ?? 0) >= 30) mortgageRiskScore += 42;
  else if ((simulation.repaymentBurdenRate ?? 0) >= 25) mortgageRiskScore += 28;
  else if ((simulation.repaymentBurdenRate ?? 0) >= 20) mortgageRiskScore += 14;
  if (loanMultiple >= 7) mortgageRiskScore += 12;
  if (budgetMultiple >= 8) mortgageRiskScore += 8;
  if (input.purchaseTiming.includes("半年")) mortgageRiskScore += 6;

  let fixedCostReductionScore = 18;
  if (input.communicationCost >= 20_000) fixedCostReductionScore += 30;
  else if (input.communicationCost >= 15_000) fixedCostReductionScore += 22;
  else if (input.communicationCost >= 10_000) fixedCostReductionScore += 12;
  if (input.subscriptionCost >= 15_000) fixedCostReductionScore += 26;
  else if (input.subscriptionCost >= 10_000) fixedCostReductionScore += 18;
  else if (input.subscriptionCost >= 5_000) fixedCostReductionScore += 8;
  if (input.lifeInsuranceStatus.includes("見直し") || input.carInsuranceStatus.includes("見直していない")) {
    fixedCostReductionScore += 8;
  }

  let householdImprovementScore = 24;
  if (simulation.monthlyHouseholdSurplus === null) householdImprovementScore += 30;
  else if (simulation.monthlyHouseholdSurplus < 0) householdImprovementScore += 50;
  else if (simulation.monthlyHouseholdSurplus < 50_000) householdImprovementScore += 28;
  else if (simulation.monthlyHouseholdSurplus < 100_000) householdImprovementScore += 14;
  if (savingsMonths < 3) householdImprovementScore += 20;
  else if (savingsMonths < 6) householdImprovementScore += 12;
  if (includesAny(combinedText, ["赤字", "貯金できない", "不安", "家計"])) householdImprovementScore += 8;

  let retirementRiskScore = 22;
  if (savingsMonths < 6) retirementRiskScore += 22;
  if (input.age >= 40) retirementRiskScore += 18;
  else if (input.age >= 35) retirementRiskScore += 10;
  if (input.lifeInsuranceStatus.includes("未加入")) retirementRiskScore += 8;
  if (includesAny(combinedText, ["老後", "将来", "年金"])) retirementRiskScore += 14;

  let educationCostRiskScore = 18;
  if (includesAny(combinedText, ["教育", "子ども", "子供", "学費", "出産"])) educationCostRiskScore += 34;
  if (savingsMonths < 6) educationCostRiskScore += 16;
  if (loanMultiple >= 7) educationCostRiskScore += 14;
  if (input.age >= 30 && input.age <= 39) educationCostRiskScore += 8;

  const scores = {
    mortgageRiskScore: clamp(mortgageRiskScore),
    fixedCostReductionScore: clamp(fixedCostReductionScore),
    householdImprovementScore: clamp(householdImprovementScore),
    retirementRiskScore: clamp(retirementRiskScore),
    educationCostRiskScore: clamp(educationCostRiskScore)
  };
  const riskAverage =
    (scores.mortgageRiskScore +
      scores.fixedCostReductionScore +
      scores.householdImprovementScore +
      scores.retirementRiskScore +
      scores.educationCostRiskScore) /
    5;
  const totalScore = clamp(100 - riskAverage);
  const stressedScenario = simulation.interestScenarios.at(-1);

  const warningCandidates = [
    simulation.repaymentBurdenRate === null
      ? "世帯年収が0円のため、返済負担率と月間家計余力は算出していません。"
      : "",
    (simulation.repaymentBurdenRate ?? 0) >= 30
      ? `年間返済額は額面世帯年収の約${simulation.repaymentBurdenRate}%です。生活費や税・社会保険料を含めて確認しましょう。`
      : "",
    simulation.monthlyHouseholdSurplus !== null && simulation.monthlyHouseholdSurplus < 0
      ? "額面月収ベースでも支出が収入を上回る試算です。借入額と毎月の支出を見直す余地があります。"
      : "",
    stressedScenario && stressedScenario.monthlyIncrease >= 20_000
      ? `金利が2.0%上昇した場合、月返済は現在より約${Math.round(stressedScenario.monthlyIncrease / 1_000) * 1_000}円増える試算です。`
      : "",
    savingsMonths < 6
      ? "貯金額は額面月収6か月分未満です。頭金とは別に購入後の予備資金を確認しましょう。"
      : "",
    includesAny(combinedText, ["教育", "子ども", "子供", "学費"])
      ? "教育費と住宅ローン返済が重なる時期を、年単位の資金計画で確認しましょう。"
      : ""
  ].filter(Boolean);
  const warnings = [
    ...warningCandidates,
    "固定資産税等と修繕費は一定率で置いた概算です。物件種別・地域・築年数に応じて実額を確認してください。"
  ].slice(0, 4);
  const nextSteps = [
    "金利が+1.0%・+2.0%になった場合の返済額でも家計を確認する",
    "実際の手取り月収と、教育費・車・旅行など将来支出を加えて再計算する",
    "頭金とは別に残す生活予備資金と、物件ごとの税・修繕費を確認する"
  ];

  return {
    ...simulation,
    ...scores,
    totalScore,
    predictedHouseholdImprovementAmount: simulation.improvementMonthlyAmount,
    predictedFixedCostReductionAmount: simulation.improvementMonthlyAmount,
    warnings,
    nextSteps
  };
}
