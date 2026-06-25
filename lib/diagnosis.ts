import type { DiagnosisInput, DiagnosisResult } from "@/lib/types";

const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

const includesAny = (text: string, words: string[]) => words.some((word) => text.includes(word));

export function buildFallbackComment(input: DiagnosisInput, result: Omit<DiagnosisResult, "diagnosisComment">) {
  const mainConcern = result.warnings[0] ?? "住宅購入後の家計バランス";
  const anxiety = input.futureAnxiety ? `「${input.futureAnxiety}」という不安` : "将来資金への不安";

  return [
    `今回の診断では、${mainConcern}を後回しにすると購入後の返済負担や貯蓄不足につながる可能性があります。`,
    `${anxiety}は、借入額・固定費・貯蓄ペースを同時に見直さないと、住宅ローン開始後に家計の選択肢が狭くなりやすい項目です。`,
    "大きな契約の前に、FPと返済計画、保険、教育費、老後資金を一度並べて確認しておくことをおすすめします。"
  ].join("");
}

export function calculateDiagnosis(input: DiagnosisInput): Omit<DiagnosisResult, "diagnosisComment"> {
  const incomeMonthly = input.householdIncome / 12;
  const loanMultiple = input.householdIncome > 0 ? input.plannedLoanAmount / input.householdIncome : 0;
  const budgetMultiple = input.householdIncome > 0 ? input.housingBudget / input.householdIncome : 0;
  const savingsMonths = incomeMonthly > 0 ? input.savings / incomeMonthly : 0;
  const combinedText = `${input.futureAnxiety} ${input.freeText}`;

  let mortgageRiskScore = 28;
  if (loanMultiple >= 8) mortgageRiskScore += 42;
  else if (loanMultiple >= 7) mortgageRiskScore += 34;
  else if (loanMultiple >= 6) mortgageRiskScore += 22;
  else if (loanMultiple >= 5) mortgageRiskScore += 12;
  if (budgetMultiple >= 8) mortgageRiskScore += 12;
  if (input.monthlyRent > incomeMonthly * 0.28) mortgageRiskScore += 10;
  if (input.purchaseTiming.includes("すぐ") || input.purchaseTiming.includes("半年")) mortgageRiskScore += 6;

  let fixedCostReductionScore = 18;
  if (input.communicationCost >= 20000) fixedCostReductionScore += 34;
  else if (input.communicationCost >= 15000) fixedCostReductionScore += 26;
  else if (input.communicationCost >= 10000) fixedCostReductionScore += 14;
  if (input.subscriptionCost >= 15000) fixedCostReductionScore += 30;
  else if (input.subscriptionCost >= 10000) fixedCostReductionScore += 22;
  else if (input.subscriptionCost >= 5000) fixedCostReductionScore += 10;
  if (input.lifeInsuranceStatus.includes("未加入") || input.carInsuranceStatus.includes("見直していない")) fixedCostReductionScore += 8;

  let householdImprovementScore = 24;
  if (savingsMonths < 3) householdImprovementScore += 34;
  else if (savingsMonths < 6) householdImprovementScore += 24;
  else if (savingsMonths < 12) householdImprovementScore += 12;
  if (input.monthlyRent + input.communicationCost + input.subscriptionCost > incomeMonthly * 0.35) householdImprovementScore += 12;
  if (includesAny(combinedText, ["赤字", "貯金できない", "不安", "家計"])) householdImprovementScore += 10;

  let retirementRiskScore = 22;
  if (savingsMonths < 6) retirementRiskScore += 22;
  if (input.age >= 40) retirementRiskScore += 18;
  else if (input.age >= 35) retirementRiskScore += 10;
  if (input.lifeInsuranceStatus.includes("未加入")) retirementRiskScore += 12;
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

  const predictedFixedCostReductionAmount =
    Math.max(0, input.communicationCost - 10000) +
    Math.max(0, input.subscriptionCost - 5000) +
    (input.carInsuranceStatus.includes("見直していない") ? 3000 : 0);
  const predictedHouseholdImprovementAmount = predictedFixedCostReductionAmount + (savingsMonths < 6 ? 20000 : 10000);

  const warningCandidates = [
    loanMultiple >= 7 ? "借入予定額が世帯年収に対して大きく、返済負担が重くなる可能性があります。" : "",
    input.communicationCost >= 15000 ? "通信費が高めで、固定費の見直し余地があります。" : "",
    input.subscriptionCost >= 10000 ? "サブスク費用が積み上がっており、月額支出の棚卸しが有効です。" : "",
    savingsMonths < 6 ? "貯金額が年収の半年分未満で、購入後の予備資金に注意が必要です。" : "",
    input.lifeInsuranceStatus.includes("未加入") ? "生命保険が未加入の場合、万一の保障設計を確認しておくと安心です。" : "",
    includesAny(combinedText, ["教育", "子ども", "子供", "学費"]) ? "教育費と住宅ローン返済が重なる時期の資金計画が重要です。" : ""
  ].filter(Boolean);

  const warnings = [
    ...warningCandidates,
    "住宅購入前に、購入後の固定資産税・修繕費・保険料も含めた月次収支を確認しましょう。"
  ].slice(0, 3);

  const nextSteps = [
    "住宅ローン返済額を金利上昇ケースでも試算する",
    "通信費・保険・サブスクを月額固定費として一覧化する",
    "教育費・老後資金・緊急予備資金を同じ表で確認する"
  ];

  return {
    ...scores,
    totalScore,
    predictedHouseholdImprovementAmount: Math.round(predictedHouseholdImprovementAmount),
    predictedFixedCostReductionAmount: Math.round(predictedFixedCostReductionAmount),
    warnings,
    nextSteps
  };
}
