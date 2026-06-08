type ScoreBarProps = {
  label: string;
  score: number;
  tone?: "risk" | "total";
};

export function ScoreBar({ label, score, tone = "risk" }: ScoreBarProps) {
  const value = Math.max(0, Math.min(100, score));
  const color = tone === "total" ? "from-champagne to-gold" : value >= 70 ? "from-red-400 to-amber-300" : value >= 45 ? "from-amber-300 to-gold" : "from-emerald-300 to-champagne";

  return (
    <div className="rounded-lg border border-white/10 bg-black/35 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="text-sm text-white/75">{label}</span>
        <span className="text-lg font-bold text-white">{score}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full bg-gradient-to-r ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
