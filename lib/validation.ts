import type { DiagnosisInput } from "@/lib/types";

export type BudgetDiagnosisInput = DiagnosisInput & {
  annualInterestRate: number;
  repaymentYears: number;
  monthlyLivingExpenses: number;
  lifeInsuranceCost: number;
  carInsuranceCost: number;
  otherFixedCost: number;
};

type ValidationIssue = {
  field: string;
  message: string;
};

export class InputValidationError extends Error {
  readonly issues: ValidationIssue[];
  readonly status: number;

  constructor(issues: ValidationIssue[], status = 422) {
    super("入力内容を確認してください。");
    this.name = "InputValidationError";
    this.issues = issues;
    this.status = status;
  }
}

const PURCHASE_TIMINGS = ["半年以内", "1年以内", "2年以内", "未定"] as const;
const LIFE_INSURANCE_STATUSES = ["加入済み", "未加入", "わからない", "見直し検討中"] as const;
const CAR_INSURANCE_STATUSES = ["加入済み", "未加入", "見直していない", "車なし"] as const;
const FUTURE_ANXIETIES = ["住宅ローン返済", "教育費", "老後資金", "保険", "固定費", "収入減", "その他"] as const;

const MAX_REQUEST_BYTES = 16 * 1024;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const byteLength = (value: string) => new TextEncoder().encode(value).byteLength;

export async function readDiagnosisJson(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.startsWith("application/json")) {
    throw new InputValidationError([{ field: "request", message: "JSON形式で送信してください。" }], 415);
  }

  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_REQUEST_BYTES) {
    throw new InputValidationError([{ field: "request", message: "入力データが大きすぎます。" }], 413);
  }

  const raw = await request.text();
  if (byteLength(raw) > MAX_REQUEST_BYTES) {
    throw new InputValidationError([{ field: "request", message: "入力データが大きすぎます。" }], 413);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new InputValidationError([{ field: "request", message: "JSON形式が正しくありません。" }], 400);
  }

  if (!isPlainObject(parsed)) {
    throw new InputValidationError([{ field: "request", message: "入力データの形式が正しくありません。" }]);
  }

  return parsed;
}

export function parseDiagnosisInput(body: unknown): BudgetDiagnosisInput {
  if (!isPlainObject(body)) {
    throw new InputValidationError([{ field: "request", message: "入力データの形式が正しくありません。" }]);
  }

  const issues: ValidationIssue[] = [];

  const number = (
    field: string,
    options: { min: number; max: number; integer?: boolean; defaultValue?: number }
  ) => {
    const raw = body[field];
    if ((raw === undefined || raw === null || raw === "") && options.defaultValue !== undefined) {
      return options.defaultValue;
    }

    if (raw === undefined || raw === null || raw === "" || typeof raw === "boolean") {
      issues.push({ field, message: "数値を入力してください。" });
      return 0;
    }

    if (typeof raw !== "number" && typeof raw !== "string") {
      issues.push({ field, message: "数値を入力してください。" });
      return 0;
    }

    if (typeof raw === "string" && raw.trim() === "") {
      issues.push({ field, message: "数値を入力してください。" });
      return 0;
    }

    const value = typeof raw === "number" ? raw : Number(raw);
    if (!Number.isFinite(value)) {
      issues.push({ field, message: "有限の数値を入力してください。" });
      return 0;
    }
    if (options.integer && !Number.isInteger(value)) {
      issues.push({ field, message: "整数で入力してください。" });
    }
    if (value < options.min || value > options.max) {
      issues.push({ field, message: `${options.min}以上${options.max}以下で入力してください。` });
    }
    return value;
  };

  const text = (field: string, options: { minLength?: number; maxLength: number; optional?: boolean }) => {
    const raw = body[field];
    if ((raw === undefined || raw === null || raw === "") && options.optional) return "";
    if (typeof raw !== "string") {
      issues.push({ field, message: "文字列で入力してください。" });
      return "";
    }
    const value = raw.trim();
    if (value.length < (options.minLength ?? 0)) {
      issues.push({ field, message: "必須項目です。" });
    }
    if (value.length > options.maxLength) {
      issues.push({ field, message: `${options.maxLength}文字以内で入力してください。` });
    }
    return value;
  };

  const enumText = <T extends readonly string[]>(field: string, allowed: T): T[number] => {
    const raw = body[field];
    if (typeof raw !== "string" || !(allowed as readonly string[]).includes(raw)) {
      issues.push({ field, message: "選択肢から選んでください。" });
      return allowed[0];
    }
    return raw as T[number];
  };

  const input = {
    age: number("age", { min: 18, max: 100, integer: true }),
    householdIncome: number("householdIncome", { min: 0, max: 1_000_000_000, integer: true }),
    occupation: text("occupation", { minLength: 1, maxLength: 100 }),
    purchaseTiming: enumText("purchaseTiming", PURCHASE_TIMINGS),
    housingBudget: number("housingBudget", { min: 0, max: 1_000_000_000, integer: true }),
    plannedLoanAmount: number("plannedLoanAmount", { min: 0, max: 1_000_000_000, integer: true }),
    monthlyRent: number("monthlyRent", { min: 0, max: 10_000_000, integer: true }),
    lifeInsuranceStatus: enumText("lifeInsuranceStatus", LIFE_INSURANCE_STATUSES),
    carInsuranceStatus: enumText("carInsuranceStatus", CAR_INSURANCE_STATUSES),
    communicationCost: number("communicationCost", { min: 0, max: 10_000_000, integer: true }),
    subscriptionCost: number("subscriptionCost", { min: 0, max: 10_000_000, integer: true }),
    savings: number("savings", { min: 0, max: 10_000_000_000, integer: true }),
    futureAnxiety: enumText("futureAnxiety", FUTURE_ANXIETIES),
    freeText: text("freeText", { maxLength: 2_000, optional: true }),
    annualInterestRate: number("annualInterestRate", { min: 0, max: 20, defaultValue: 0.8 }),
    repaymentYears: number("repaymentYears", { min: 1, max: 50, integer: true, defaultValue: 35 }),
    monthlyLivingExpenses: number("monthlyLivingExpenses", {
      min: 0,
      max: 10_000_000,
      integer: true,
      defaultValue: 0
    }),
    lifeInsuranceCost: number("lifeInsuranceCost", { min: 0, max: 10_000_000, integer: true, defaultValue: 0 }),
    carInsuranceCost: number("carInsuranceCost", { min: 0, max: 10_000_000, integer: true, defaultValue: 0 }),
    otherFixedCost: number("otherFixedCost", { min: 0, max: 10_000_000, integer: true, defaultValue: 0 })
  };

  if (issues.length > 0) throw new InputValidationError(issues);
  return input;
}
