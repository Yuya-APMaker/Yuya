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
  annual_interest_rate numeric not null default 0.8 check (annual_interest_rate between 0 and 20),
  repayment_years integer not null default 35 check (repayment_years between 1 and 50),
  monthly_rent numeric not null,
  monthly_living_expenses numeric not null default 0 check (monthly_living_expenses between 0 and 10000000),
  life_insurance_status text not null,
  life_insurance_cost numeric not null default 0 check (life_insurance_cost between 0 and 10000000),
  car_insurance_status text not null,
  car_insurance_cost numeric not null default 0 check (car_insurance_cost between 0 and 10000000),
  communication_cost numeric not null,
  subscription_cost numeric not null,
  other_fixed_cost numeric not null default 0 check (other_fixed_cost between 0 and 10000000),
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
  diagnosis_comment text not null,
  budget_simulation jsonb check (budget_simulation is null or jsonb_typeof(budget_simulation) = 'object')
);

create index if not exists diagnoses_created_at_idx on public.diagnoses (created_at desc);

alter table public.diagnoses enable row level security;

revoke all on table public.diagnoses from public, anon, authenticated;
grant all on table public.diagnoses to service_role;

drop policy if exists "service role can manage diagnoses" on public.diagnoses;
create policy "service role can manage diagnoses"
on public.diagnoses
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

create table if not exists public.conversion_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  event_name text not null check (
    event_name in ('diagnosis_start', 'diagnosis_complete', 'result_view', 'fp_cta_view', 'fp_cta_click')
  ),
  session_id text not null check (
    length(session_id) between 8 and 128
    and session_id ~* '^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|session-[0-9]{10,}-[a-z0-9]{6,32})$'
  ),
  diagnosis_ref text check (
    diagnosis_ref is null or (
      length(diagnosis_ref) between 8 and 128
      and diagnosis_ref ~* '^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|local-[0-9]{10,})$'
    )
  ),
  metadata jsonb not null default '{}'::jsonb check (
    jsonb_typeof(metadata) = 'object'
    and (metadata - array['source', 'placement', 'persisted', 'version']) = '{}'::jsonb
    and (not (metadata ? 'source') or metadata->>'source' in ('instagram', 'direct', 'other', 'unknown'))
    and (not (metadata ? 'placement') or metadata->>'placement' in ('result', 'sticky', 'detail'))
    and (not (metadata ? 'persisted') or jsonb_typeof(metadata->'persisted') = 'boolean')
    and (not (metadata ? 'version') or (
      length(metadata->>'version') <= 32 and metadata->>'version' ~ '^[A-Za-z0-9._-]+$'
    ))
  )
);

create index if not exists conversion_events_created_at_idx
  on public.conversion_events (created_at desc);
create index if not exists conversion_events_event_created_at_idx
  on public.conversion_events (event_name, created_at desc);
create index if not exists conversion_events_session_created_at_idx
  on public.conversion_events (session_id, created_at asc);

alter table public.conversion_events enable row level security;
revoke all on table public.conversion_events from public, anon, authenticated;
grant all on table public.conversion_events to service_role;

comment on table public.conversion_events is
  'Minimal product funnel events. Do not store household, financial, contact, or free-text data.';
comment on column public.conversion_events.metadata is
  'Allowlisted non-PII context only: source, placement, persisted, and version.';
