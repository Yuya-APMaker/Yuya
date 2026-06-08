"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

const fieldClass = "lux-input";

export default function HomePage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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

      if (!response.ok) throw new Error("failed");
      const data = (await response.json()) as { diagnosis: unknown };
      sessionStorage.setItem("latestDiagnosis", JSON.stringify(data.diagnosis));
      router.push("/result");
    } catch {
      setError("診断に失敗しました。入力内容を確認してもう一度お試しください。");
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
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/68">
            家計、住宅ローン、固定費、将来資金の不安を3分で整理。購入前に見ておきたいポイントをスコア化します。
          </p>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="mx-auto max-w-4xl px-4 py-6">
        <div className="lux-card p-4 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="年齢" name="age" type="number" required placeholder="例: 32" />
            <Field label="世帯年収（円）" name="householdIncome" type="number" required placeholder="例: 7000000" />
            <Field label="職業" name="occupation" required placeholder="例: 会社員" />
            <Select label="住宅購入予定時期" name="purchaseTiming" options={["半年以内", "1年以内", "2年以内", "未定"]} />
            <Field label="住宅予算（円）" name="housingBudget" type="number" required placeholder="例: 45000000" />
            <Field label="借入予定額（円）" name="plannedLoanAmount" type="number" required placeholder="例: 40000000" />
            <Field label="毎月の家賃（円）" name="monthlyRent" type="number" required placeholder="例: 120000" />
            <Select label="生命保険加入状況" name="lifeInsuranceStatus" options={["加入済み", "未加入", "わからない", "見直し検討中"]} />
            <Select label="自動車保険加入状況" name="carInsuranceStatus" options={["加入済み", "未加入", "見直していない", "車なし"]} />
            <Field label="通信費（月額・円）" name="communicationCost" type="number" required placeholder="例: 18000" />
            <Field label="サブスク費用（月額・円）" name="subscriptionCost" type="number" required placeholder="例: 9000" />
            <Field label="貯金額（円）" name="savings" type="number" required placeholder="例: 2500000" />
            <div className="sm:col-span-2">
              <label className="lux-label" htmlFor="futureAnxiety">将来不安</label>
              <select id="futureAnxiety" name="futureAnxiety" className={fieldClass} defaultValue="住宅ローン返済">
                {["住宅ローン返済", "教育費", "老後資金", "保険", "固定費", "収入減", "その他"].map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="lux-label" htmlFor="freeText">自由記述</label>
              <textarea id="freeText" name="freeText" className={`${fieldClass} min-h-28 resize-y`} placeholder="例: 子どもが生まれる予定で、教育費と住宅ローンの両立が不安です。" />
            </div>
          </div>

          {error ? <p className="mt-4 rounded-md border border-red-400/30 bg-red-950/30 p-3 text-sm text-red-100">{error}</p> : null}

          <button type="submit" className="gold-button mt-6 w-full" disabled={isSubmitting}>
            {isSubmitting ? "診断中..." : "診断する"}
          </button>
        </div>
      </form>
    </main>
  );
}

function Field({
  label,
  name,
  type = "text",
  required = false,
  placeholder = ""
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="lux-label" htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} required={required} min={type === "number" ? 0 : undefined} className={fieldClass} placeholder={placeholder} />
    </div>
  );
}

function Select({ label, name, options }: { label: string; name: string; options: string[] }) {
  return (
    <div>
      <label className="lux-label" htmlFor={name}>{label}</label>
      <select id={name} name={name} className={fieldClass} defaultValue={options[0]}>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </div>
  );
}
