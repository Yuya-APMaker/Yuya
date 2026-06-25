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

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        max_output_tokens: 360,
        instructions:
          "あなたは住宅購入前の家計診断を行うFPです。過度に断定したり虚偽の希少性を使わず、放置した場合の返済負担・貯蓄不足・教育費や老後資金への影響を明確に伝えてください。最後に、購入前の無料FP相談で早めに確認する必要性が自然に伝わる日本語コメントを220字以内で作成してください。",
        input: JSON.stringify({ input, result })
      })
    });

    if (!response.ok) return buildFallbackComment(input, result);

    const data = (await response.json()) as ResponsesApiResult;
    const text =
      data.output_text ??
      data.output?.flatMap((item) => item.content ?? []).find((content) => content.text)?.text;

    return text?.trim() || buildFallbackComment(input, result);
  } catch {
    return buildFallbackComment(input, result);
  }
}
