interface JobScoreBadgeProps {
  score: number | null;
  size?: "sm" | "md";
}

function scoreColor(score: number): string {
  if (score >= 80) return "bg-green-100 text-green-800";
  if (score >= 60) return "bg-yellow-100 text-yellow-800";
  return "bg-red-100 text-red-800";
}

export function JobScoreBadge({ score, size = "md" }: JobScoreBadgeProps) {
  if (score === null) {
    return (
      <span className={`inline-flex items-center rounded-full bg-gray-100 text-gray-500 font-medium ${size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm"}`}>
        —
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center rounded-full font-semibold ${scoreColor(score)} ${size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm"}`}>
      {Math.round(score)}%
    </span>
  );
}
