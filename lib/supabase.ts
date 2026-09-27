import { createClient } from "@supabase/supabase-js";
import type { BudgetSimulation } from "@/lib/types";

export type DiagnosisRow = {
  id: string;
  created_at: string;
  age: number;
  household_income: number;
  occupation: string;
  purchase_timing: string;
  housing_budget: number;
  planned_loan_amount: number;
  annual_interest_rate?: number | null;
  repayment_years?: number | null;
  monthly_rent: number;
  monthly_living_expenses?: number | null;
  life_insurance_status: string;
  life_insurance_cost?: number | null;
  car_insurance_status: string;
  car_insurance_cost?: number | null;
  communication_cost: number;
  subscription_cost: number;
  other_fixed_cost?: number | null;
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
  budget_simulation?: BudgetSimulation | null;
};

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) return null;

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
}
