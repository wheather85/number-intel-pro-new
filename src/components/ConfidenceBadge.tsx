export default function ConfidenceBadge({ level }: { level?: "high"|"medium"|"low" }) {
  const tone = level === "high" ? "bg-green-100 text-green-800 border-green-300"
             : level === "medium" ? "bg-amber-100 text-amber-800 border-amber-300"
             : "bg-gray-100 text-gray-700 border-gray-300";
  const label = level ? level.toUpperCase() : "UNKNOWN";
  return (
    <span className={`ml-2 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${tone}`}>
      {label}
    </span>
  );
}