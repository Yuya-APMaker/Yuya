import type { DiagnosisInput, DiagnosisResult } from "@/lib/types";
import { buildFallbackComment } from "@/lib/diagnosis";

type ResponsesApiResult = {
  output_text?: string;
  output?: Array<{
    content?: Array<{
      text?: string;
    }>;
  }>;
};

export async function generateDiagnosisComment(
  input: DiagnosisInput,
  result: Omit<DiagnosisResult, "diagnosisComment">
) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return buildFallbackComment(input, result);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        max_output_tokens: 320,
        store: false,
        instructions:
          "住宅購入前の家計シミュレーション結果を、落ち着いた日本語で250字以内に整理してください。与えられた数値はTypeScriptで計算済みの確定入力として扱い、再計算・補完・融資可否の判断をしないでください。金融商品、投資、借入先を推奨せず、保証や断定、恐怖・希少性を使った訴求もしないでください。注意点、次に確認すること、FPへ相談する場合に聞くとよい質問を簡潔に述べてください。",
        input: JSON.stringify({
          concernCategory: input.futureAnxiety,
          purchaseTiming: input.purchaseTiming,
          warnings: result.warnings,
          nextSteps: result.nextSteps,
          simulation: {
            repaymentBurdenRate: result.repaymentBurdenRate,
            monthlyHouseholdSurplus: result.monthlyHouseholdSurplus,
            effectiveHousingCostMonthly: result.effectiveHousingCostMonthly,
            interestScenarios: result.interestScenarios.map((scenario) => ({
              annualRate: scenario.annualRate,
              monthlyPayment: scenario.monthlyPayment
            }))
          }
        })
      })
    });

    if (!response.ok) return buildFallbackComment(input, result);

    const data = (await response.json()) as ResponsesApiResult;
    const text =
      data.output_text ??
      data.output?.flatMap((item) => item.content ?? []).find((content) => content.text)?.text;

    const normalized = text?.replace(/\s+/g, " ").trim().slice(0, 600);
    if (!normalized) return buildFallbackComment(input, result);

    const disallowedClaims = ["必ず借りられ", "融資が通る", "審査に通る", "絶対に", "投資すべき"];
    if (disallowedClaims.some((claim) => normalized.includes(claim))) {
      return buildFallbackComment(input, result);
    }

    return normalized;
  } catch {
    return buildFallbackComment(input, result);
  } finally {
    clearTimeout(timeout);
  }
}
