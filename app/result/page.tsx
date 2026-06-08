"use client";

import { useEffect, useState } from "react";
import { ResultView } from "@/components/ResultView";
import type { DiagnosisRecord } from "@/lib/types";

export default function ResultPage() {
  const [diagnosis, setDiagnosis] = useState<DiagnosisRecord | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("latestDiagnosis");
    if (raw) setDiagnosis(JSON.parse(raw) as DiagnosisRecord);
  }, []);

  if (!diagnosis) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink px-4 text-white">
        <div className="lux-card max-w-md p-6 text-center">
          <p className="text-lg font-bold">診断結果が見つかりません</p>
          <a href="/" className="gold-button mt-5">診断フォームへ戻る</a>
        </div>
      </main>
    );
  }

  return <ResultView diagnosis={diagnosis} />;
}
