"use client";

import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { trackEvent } from "@/lib/analytics";

const fieldClass = "lux-input";
const yen = new Intl.NumberFormat("ja-JP");

export default function HomePage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [housingBudget, setHousingBudget] = useState(45_000_000);
  const [plannedLoanAmount, setPlannedLoanAmount] = useState(40_000_000);
  const hasTrackedStart = useRef(false);
  const downPayment = Math.max(0, housingBudget - plannedLoanAmount);

  function trackStartOnce() {
    if (hasTrackedStart.current) return;
    hasTrackedStart.current = true;
    trackEvent("diagnosis_start", { metadata: { version: "budget-v1" } });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    trackStartOnce();
    setIsSubmitting(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("/api/diagnoses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = (await response.json().catch(() => null)) as
        | { diagnosis?: { id?: string }; persisted?: boolean; message?: string }
        | null;

      if (!response.ok || !data?.diagnosis) {
        throw new Error(data?.message || "診断を完了できませんでした。入力内容をご確認ください。");
      }

      sessionStorage.setItem("latestDiagnosis", JSON.stringify(data.diagnosis));
      trackEvent("diagnosis_complete", {
        diagnosisRef: data.diagnosis.id,
        metadata: { persisted: Boolean(data.persisted) }
      });
      router.push("/result");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "診断に失敗しました。時間をおいてもう一度お試しください。");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-ink text-white">
      <section className="border-b border-white/10 px-4 py-8">
        <div className="mx-auto max-w-4xl">
          <p className="text-sm font-semibold text-champagne">住宅購入前の家計チェック</p>
          <h1 className="mt-3 text-4xl font-black tracking-normal text-white sm:text-5xl">家づくりお金診断</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/70">
            年収・住宅ローン・固定費・貯蓄から、住宅購入後の家計を約3分でシミュレーションします。
          </p>
          <p className="mt-2 text-xs leading-5 text-white/50">入力した金額はすべて税込・概算で構いません。</p>
        </div>
      </section>

      <form onSubmit={handleSubmit} onFocusCapture={trackStartOnce} className="mx-auto max-w-4xl space-y-5 px-4 py-6">
        <FormSection number="1" title="基本情報" description="まずは現在の状況を教えてください。">
          <Field label="年齢" name="age" type="number" required placeholder="例: 32" min={18} max={80} step={1} />
          <Field label="世帯年収（円）" name="householdIncome" type="number" required placeholder="例: 7000000" min={0} max={1_000_000_000} step={10_000} inputMode="numeric" />
          <Field label="職業" name="occupation" required placeholder="例: 会社員" maxLength={80} />
          <Select label="住宅購入予定時期" name="purchaseTiming" options={["半年以内", "1年以内", "2年以内", "未定"]} />
        </FormSection>

        <FormSection number="2" title="住宅予算とローン" description="検討中の金額で構いません。後から何度でも試せます。">
          <Field label="住宅予算（円）" name="housingBudget" type="number" required defaultValue={45_000_000} min={0} max={1_000_000_000} step={10_000} inputMode="numeric" onValueChange={setHousingBudget} />
          <Field label="借入予定額（円）" name="plannedLoanAmount" type="number" required defaultValue={40_000_000} min={0} max={1_000_000_000} step={10_000} inputMode="numeric" onValueChange={setPlannedLoanAmount} />
          <div className="rounded-md border border-champagne/20 bg-champagne/10 p-4 sm:col-span-2">
            <p className="text-xs text-white/60">頭金の概算</p>
            <p className="mt-1 text-xl font-bold text-champagne">{yen.format(downPayment)} 円</p>
            <p className="mt-2 text-xs leading-5 text-white/55">住宅予算 − 借入予定額で自動計算します。諸費用は含みません。</p>
          </div>
          <Field label="住宅ローン金利（年率・%）" name="annualInterestRate" type="number" required defaultValue={0.8} min={0} max={20} step={0.1} inputMode="decimal" />
          <Field label="返済期間（年）" name="repaymentYears" type="number" required defaultValue={35} min={1} max={50} step={1} inputMode="numeric" />
          <Field label="現在の毎月の家賃（円）" name="monthlyRent" type="number" required placeholder="例: 120000" min={0} max={10_000_000} step={1_000} inputMode="numeric" />
        </FormSection>

        <FormSection number="3" title="毎月の家計" description="住宅費を除く、現在のおおよその月額を入力してください。">
          <Field label="生活費（住居費を除く・円）" name="monthlyLivingExpenses" type="number" required placeholder="例: 180000" min={0} max={10_000_000} step={1_000} inputMode="numeric" />
          <Field label="通信費（月額・円）" name="communicationCost" type="number" required placeholder="例: 18000" min={0} max={1_000_000} step={1_000} inputMode="numeric" />
          <Field label="サブスク費用（月額・円）" name="subscriptionCost" type="number" required placeholder="例: 9000" min={0} max={1_000_000} step={1_000} inputMode="numeric" />
          <Field label="生命保険料（月額・円）" name="lifeInsuranceCost" type="number" required defaultValue={0} placeholder="例: 12000" min={0} max={1_000_000} step={1_000} inputMode="numeric" />
          <Select label="生命保険加入状況" name="lifeInsuranceStatus" options={["加入済み", "未加入", "わからない", "見直し検討中"]} />
          <Field label="自動車保険料（月額・円）" name="carInsuranceCost" type="number" required defaultValue={0} placeholder="車なしの場合は0" min={0} max={1_000_000} step={1_000} inputMode="numeric" />
          <Select label="自動車保険加入状況" name="carInsuranceStatus" options={["加入済み", "未加入", "見直していない", "車なし"]} />
          <Field label="その他固定費（月額・円）" name="otherFixedCost" type="number" required defaultValue={0} placeholder="例: 15000" min={0} max={10_000_000} step={1_000} inputMode="numeric" />
        </FormSection>

        <FormSection number="4" title="貯蓄とこれから" description="気になっていることも結果の注意点に反映します。">
          <Field label="貯金額（円）" name="savings" type="number" required placeholder="例: 2500000" min={0} max={1_000_000_000} step={10_000} inputMode="numeric" />
          <Select label="いちばん気になる将来不安" name="futureAnxiety" options={["住宅ローン返済", "教育費", "老後資金", "保険", "固定費", "収入減", "その他"]} />
          <div className="sm:col-span-2">
            <label className="lux-label" htmlFor="freeText">自由記述（任意）</label>
            <textarea id="freeText" name="freeText" maxLength={1000} className={`${fieldClass} min-h-28 resize-y`} placeholder="例: 子どもが生まれる予定で、教育費と住宅ローンの両立が不安です。" />
          </div>
        </FormSection>

        {error ? <p role="alert" className="rounded-md border border-red-400/30 bg-red-950/30 p-3 text-sm text-red-100">{error}</p> : null}

        <button type="submit" className="gold-button min-h-12 w-full" disabled={isSubmitting} aria-busy={isSubmitting}>
          {isSubmitting ? "シミュレーション中..." : "無料で予算をシミュレーションする"}
        </button>
        <p className="text-center text-xs leading-5 text-white/45">入力情報をもとにした簡易シミュレーションです。</p>
      </form>
    </main>
  );
}

function FormSection({ number, title, description, children }: { number: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="lux-card p-4 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-champagne text-xs font-black text-black">{number}</span>
        <div>
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <p className="mt-1 text-xs leading-5 text-white/55">{description}</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

type FieldProps = {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  defaultValue?: string | number;
  min?: number;
  max?: number;
  step?: number;
  maxLength?: number;
  inputMode?: "numeric" | "decimal";
  onValueChange?: (value: number) => void;
};

function Field({ label, name, type = "text", required = false, placeholder = "", defaultValue, min, max, step, maxLength, inputMode, onValueChange }: FieldProps) {
  return (
    <div>
      <label className="lux-label" htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} required={required} min={min} max={max} step={step} maxLength={maxLength} inputMode={inputMode} defaultValue={defaultValue} className={fieldClass} placeholder={placeholder} onChange={onValueChange ? (event) => onValueChange(Number(event.currentTarget.value) || 0) : undefined} />
    </div>
  );
}

function Select({ label, name, options }: { label: string; name: string; options: string[] }) {
  return (
    <div>
      <label className="lux-label" htmlFor={name}>{label}</label>
      <select id={name} name={name} className={fieldClass} defaultValue={options[0]}>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </div>
  );
}
