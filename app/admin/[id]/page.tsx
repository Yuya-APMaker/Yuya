import Link from "next/link";
import { notFound } from "next/navigation";
import { ResultView } from "@/components/ResultView";
import { fromRow } from "@/lib/mappers";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { DiagnosisRow } from "@/lib/supabase";

export default async function AdminDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    notFound();
  }

  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink px-4 text-white">
        <div className="lux-card max-w-md p-6">
          <p className="text-lg font-bold">Supabaseが未設定です</p>
          <p className="mt-3 text-sm leading-6 text-white/65">詳細を見るにはSupabase環境変数を設定してください。</p>
          <Link href="/admin" className="gold-button mt-5">一覧へ戻る</Link>
        </div>
      </main>
    );
  }

  const { data } = await supabase.from("diagnoses").select("*").eq("id", id).single<DiagnosisRow>();
  if (!data) notFound();

  return (
    <div>
      <div className="bg-ink px-4 pt-4">
        <div className="mx-auto max-w-4xl">
          <Link href="/admin" className="text-sm text-champagne underline-offset-4 hover:underline">一覧へ戻る</Link>
        </div>
      </div>
      <ResultView diagnosis={fromRow(data)} enableTracking={false} />
    </div>
  );
}
