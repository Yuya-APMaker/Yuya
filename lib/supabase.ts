import { createClient } from "@supabase/supabase-js";

export type DiagnosisRow = {
  id: string;
  created_at: string;
  age: number;
  household_income: number;
  occupation: string;
  purchase_timing: string;
  housing_budget: number;
  planned_loan_amount: number;
  monthly_rent: number;
  life_insurance_status: string;
  car_insurance_status: string;
  communication_cost: number;
  subscription_cost: number;
  savings: number;
  future_anxiety: string;
  free_text: string;
  mortgage_risk_score: number;
  fixed_cost_reduction_score: number;
  household_improvement_score: number;
  retirement_risk_score: number;
  education_cost_risk_score: number;
  total_score: number;
  predicted_household_improvement_amount: number;
  predicted_fixed_cost_reduction_amount: number;
  warnings: string[];
  next_steps: string[];
  diagnosis_comment: string;
};

export function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) return null;

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}
