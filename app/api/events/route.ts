import { NextResponse } from "next/server";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase";

const EVENT_NAMES = [
  "diagnosis_start",
  "diagnosis_complete",
  "result_view",
  "fp_cta_view",
  "fp_cta_click"
] as const;

type EventName = (typeof EVENT_NAMES)[number];
type EventMetadata = {
  source?: "instagram" | "direct" | "other" | "unknown";
  placement?: "result" | "sticky" | "detail";
  persisted?: boolean;
  version?: string;
};

const MAX_BODY_BYTES = 4 * 1024;
const SAFE_SESSION_ID = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|session-[0-9]{10,}-[a-z0-9]{6,32})$/i;
const SAFE_DIAGNOSIS_REF = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|local-[0-9]{10,})$/i;
const SAFE_VERSION = /^[A-Za-z0-9._-]+$/;
const METADATA_KEYS = new Set(["source", "placement", "persisted", "version"]);
const SOURCES = new Set(["instagram", "direct", "other", "unknown"]);
const PLACEMENTS = new Set(["result", "sticky", "detail"]);

const responseHeaders = { "Cache-Control": "no-store" };

function invalid(message: string, status = 422) {
  return NextResponse.json({ accepted: false, message }, { status, headers: responseHeaders });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseReference(value: unknown, field: string, required: boolean) {
  if ((value === undefined || value === null || value === "") && !required) return null;
  const pattern = field === "sessionId" ? SAFE_SESSION_ID : SAFE_DIAGNOSIS_REF;
  if (typeof value !== "string" || value.length < 8 || value.length > 128 || !pattern.test(value)) {
    throw new Error(`${field}が正しくありません。`);
  }
  return value;
}

function parseMetadata(value: unknown): EventMetadata {
  if (value === undefined) return {};
  if (!isPlainObject(value) || Object.keys(value).some((key) => !METADATA_KEYS.has(key))) {
    throw new Error("metadataに許可されていない項目があります。");
  }

  const metadata: EventMetadata = {};
  if (value.source !== undefined) {
    if (typeof value.source !== "string" || !SOURCES.has(value.source)) throw new Error("sourceが正しくありません。");
    metadata.source = value.source as EventMetadata["source"];
  }
  if (value.placement !== undefined) {
    if (typeof value.placement !== "string" || !PLACEMENTS.has(value.placement)) throw new Error("placementが正しくありません。");
    metadata.placement = value.placement as EventMetadata["placement"];
  }
  if (value.persisted !== undefined) {
    if (typeof value.persisted !== "boolean") throw new Error("persistedが正しくありません。");
    metadata.persisted = value.persisted;
  }
  if (value.version !== undefined) {
    if (typeof value.version !== "string" || value.version.length > 32 || !SAFE_VERSION.test(value.version)) {
      throw new Error("versionが正しくありません。");
    }
    metadata.version = value.version;
  }
  return metadata;
}

export async function POST(request: Request) {
  const rateLimit = checkRateLimit(`events:${getClientIdentifier(request)}`, { limit: 60, windowMs: 60_000 });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { accepted: false, message: "送信回数が上限に達しました。" },
      {
        status: 429,
        headers: { ...responseHeaders, "Retry-After": String(rateLimit.retryAfterSeconds) }
      }
    );
  }

  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.startsWith("application/json")) return invalid("JSON形式で送信してください。", 415);

  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return invalid("送信データが大きすぎます。", 413);
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return invalid("送信データを読み取れませんでした。", 400);
  }
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return invalid("送信データが大きすぎます。", 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return invalid("JSON形式が正しくありません。", 400);
  }
  if (!isPlainObject(body)) return invalid("送信データの形式が正しくありません。");

  let eventName: EventName;
  let sessionId: string;
  let diagnosisRef: string | null;
  let metadata: EventMetadata;
  try {
    if (typeof body.eventName !== "string" || !(EVENT_NAMES as readonly string[]).includes(body.eventName)) {
      throw new Error("eventNameが正しくありません。");
    }
    eventName = body.eventName as EventName;
    sessionId = parseReference(body.sessionId, "sessionId", true) as string;
    diagnosisRef = parseReference(body.diagnosisRef, "diagnosisRef", false);
    metadata = parseMetadata(body.metadata);
  } catch (error) {
    return invalid(error instanceof Error ? error.message : "送信データが正しくありません。");
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ accepted: true, persisted: false }, { status: 202, headers: responseHeaders });
  }

  let persisted = false;
  try {
    const { error } = await supabase.from("conversion_events").insert({
      event_name: eventName,
      session_id: sessionId,
      diagnosis_ref: diagnosisRef,
      metadata
    });
    persisted = !error;
  } catch {
    // Analytics is best-effort and must never interrupt the diagnosis flow.
  }

  return NextResponse.json(
    { accepted: true, persisted },
    { status: 202, headers: responseHeaders }
  );
}
