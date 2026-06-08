import { NextResponse } from "next/server";
import { calculateDiagnosis } from "@/lib/diagnosis";
import { generateDiagnosisComment } from "@/lib/openai";
import { getSupabaseAdmin } from "@/lib/supabase";
import { fromRow, inputFromBody, toInsertPayload } from "@/lib/mappers";
import type { DiagnosisRow } from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const input = inputFromBody(body);
    const ruleResult = calculateDiagnosis(input);
    const diagnosisComment = await generateDiagnosisComment(input, ruleResult);
    const result = { ...ruleResult, diagnosisComment };
    const supabase = getSupabaseAdmin();

    if (!supabase) {
      return NextResponse.json({
        diagnosis: {
          ...input,
          ...result,
          id: `local-${Date.now()}`,
          createdAt: new Date().toISOString()
        },
        persisted: false
      });
    }

    const { data, error } = await supabase
      .from("diagnoses")
      .insert(toInsertPayload(input, result))
      .select("*")
      .single<DiagnosisRow>();

    if (error) {
      console.error(error);
      return NextResponse.json({
        diagnosis: {
          ...input,
          ...result,
          id: `local-${Date.now()}`,
          createdAt: new Date().toISOString()
        },
        persisted: false
      });
    }

    return NextResponse.json({ diagnosis: fromRow(data), persisted: true });
  } catch {
    return NextResponse.json({ message: "診断に失敗しました。" }, { status: 400 });
  }
}

export async function GET() {
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ diagnoses: [] });

  const { data, error } = await supabase
    .from("diagnoses")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ diagnoses: [] });
  return NextResponse.json({ diagnoses: (data as DiagnosisRow[]).map(fromRow) });
}
