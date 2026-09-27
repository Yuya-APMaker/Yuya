import { NextResponse } from "next/server";
import { calculateDiagnosis } from "@/lib/diagnosis";
import { fromRow, toDiagnosisView, toInsertPayload } from "@/lib/mappers";
import { generateDiagnosisComment } from "@/lib/openai";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { DiagnosisRow } from "@/lib/supabase";
import type { DiagnosisRecord } from "@/lib/types";
import { InputValidationError, parseDiagnosisInput, readDiagnosisJson } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const noStoreHeaders = { "Cache-Control": "private, no-store, max-age=0" };

export async function POST(request: Request) {
  const rateLimit = checkRateLimit(`diagnosis:${getClientIdentifier(request)}`, {
    limit: 10,
    windowMs: 10 * 60_000
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { message: "短時間に送信できる回数を超えました。しばらく待ってからお試しください。" },
      {
        status: 429,
        headers: { ...noStoreHeaders, "Retry-After": String(rateLimit.retryAfterSeconds) }
      }
    );
  }

  try {
    const body = await readDiagnosisJson(request);
    const input = parseDiagnosisInput(body);
    const ruleResult = calculateDiagnosis(input);
    const diagnosisComment = await generateDiagnosisComment(input, ruleResult);
    const result = { ...ruleResult, diagnosisComment };
    const localRecord: DiagnosisRecord = {
      ...input,
      ...result,
      id: `local-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    const supabase = getSupabaseAdmin();

    if (!supabase) {
      return NextResponse.json(
        { diagnosis: toDiagnosisView(localRecord), persisted: false },
        { headers: noStoreHeaders }
      );
    }

    const { data, error } = await supabase
      .from("diagnoses")
      .insert(toInsertPayload(input, result))
      .select("*")
      .single<DiagnosisRow>();

    if (error || !data) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("[diagnoses] Supabase insert failed", { code: error?.code ?? "no_data" });
      }
      return NextResponse.json(
        { diagnosis: toDiagnosisView(localRecord), persisted: false },
        { headers: noStoreHeaders }
      );
    }

    return NextResponse.json(
      { diagnosis: toDiagnosisView(fromRow(data)), persisted: true },
      { headers: noStoreHeaders }
    );
  } catch (error) {
    if (error instanceof InputValidationError) {
      return NextResponse.json(
        { message: error.message, issues: error.issues },
        { status: error.status, headers: noStoreHeaders }
      );
    }
    return NextResponse.json(
      { message: "診断に失敗しました。入力内容を確認してもう一度お試しください。" },
      { status: 400, headers: noStoreHeaders }
    );
  }
}

export async function GET() {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ diagnoses: [] }, { headers: noStoreHeaders });
  }

  const { data, error } = await supabase
    .from("diagnoses")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) {
    return NextResponse.json(
      { message: "診断データを取得できませんでした。" },
      { status: 500, headers: noStoreHeaders }
    );
  }
  return NextResponse.json(
    { diagnoses: (data as DiagnosisRow[]).map(fromRow) },
    { headers: noStoreHeaders }
  );
}
