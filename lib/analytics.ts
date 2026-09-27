"use client";

export type AnalyticsEventName =
  | "diagnosis_start"
  | "diagnosis_complete"
  | "result_view"
  | "fp_cta_view"
  | "fp_cta_click";

type EventOptions = {
  diagnosisRef?: string;
  metadata?: {
    source?: "instagram" | "direct" | "other" | "unknown";
    placement?: "result" | "sticky" | "detail";
    persisted?: boolean;
    version?: string;
  };
};

const SESSION_KEY = "homeBudgetAnonymousSessionId";

function createSessionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function getAnonymousSessionId() {
  if (typeof window === "undefined") return "";

  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;

    const sessionId = createSessionId();
    window.sessionStorage.setItem(SESSION_KEY, sessionId);
    return sessionId;
  } catch {
    return createSessionId();
  }
}

export function trackEvent(eventName: AnalyticsEventName, options: EventOptions = {}) {
  if (typeof window === "undefined") return;

  const sessionId = getAnonymousSessionId();
  if (!sessionId) return;

  const body = JSON.stringify({
    eventName,
    sessionId,
    diagnosisRef: options.diagnosisRef,
    metadata: options.metadata
  });

  void fetch("/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true
  }).catch(() => {
    // Analytics must never interrupt the diagnosis experience.
  });
}
