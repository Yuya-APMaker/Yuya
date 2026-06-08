create extension if not exists "pgcrypto";

create table if not exists public.diagnoses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  age integer not null,
  household_income numeric not null,
  occupation text not null,
  purchase_timing text not null,
  housing_budget numeric not null,
  planned_loan_amount numeric not null,
  monthly_rent numeric not null,
  life_insurance_status text not null,
  car_insurance_status text not null,
  communication_cost numeric not null,
  subscription_cost numeric not null,
  savings numeric not null,
  future_anxiety text not null,
  free_text text not null default '',
  mortgage_risk_score integer not null,
  fixed_cost_reduction_score integer not null,
  household_improvement_score integer not null,
  retirement_risk_score integer not null,
  education_cost_risk_score integer not null,
  total_score integer not null,
  predicted_household_improvement_amount numeric not null,
  predicted_fixed_cost_reduction_amount numeric not null,
  warnings jsonb not null default '[]'::jsonb,
  next_steps jsonb not null default '[]'::jsonb,
  diagnosis_comment text not null
);

create index if not exists diagnoses_created_at_idx on public.diagnoses (created_at desc);

alter table public.diagnoses enable row level security;

create policy "service role can manage diagnoses"
on public.diagnoses
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');
