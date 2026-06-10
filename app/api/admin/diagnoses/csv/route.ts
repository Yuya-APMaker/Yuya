import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { DiagnosisRow } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const headers = [
  "id",
  "created_at",
  "age",
  "household_income",
  "occupation",
  "purchase_timing",
  "housing_budget",
  "planned_loan_amount",
  "monthly_rent",
  "life_insurance_status",
  "car_insurance_status",
  "communication_cost",
  "subscription_cost",
  "savings",
  "future_anxiety",
  "free_text",
  "mortgage_risk_score",
  "fixed_cost_reduction_score",
  "household_improvement_score",
  "retirement_risk_score",
  "education_cost_risk_score",
  "total_score",
  "predicted_household_improvement_amount",
  "predicted_fixed_cost_reduction_amount",
  "warnings",
  "next_steps",
  "diagnosis_comment"
];

const escapeCsv = (value: unknown) => {
  const text = Array.isArray(value) ? value.join(" / ") : String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
};

export async function GET() {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return new NextResponse(headers.join(",") + "\n", {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="diagnoses.csv"'
      }
    });
  }

  const { data } = await supabase.from("diagnoses").select("*").order("created_at", { ascending: false });
  const rows = (data ?? []) as DiagnosisRow[];
  const csv = [headers.join(","), ...rows.map((row) => headers.map((header) => escapeCsv(row[header as keyof DiagnosisRow])).join(","))].join("\n");

  return new NextResponse("\uFEFF" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="diagnoses.csv"'
    }
  });
}
