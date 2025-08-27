import ConfidenceBadge from "@/components/ConfidenceBadge";

export default function ContractStageWidget({ stageData }: { stageData: any }) {
  const stage = stageData.stage;
  const months = stageData.monthsSincePort;

  const colors: Record<string, string> = {
    "Recently Switched": "bg-blue-100 text-blue-800 border-blue-300",
    "Mid-Contract": "bg-yellow-100 text-yellow-800 border-yellow-300",
    "Renewal Window": "bg-red-100 text-red-800 border-red-300",
    "Legacy Opportunity": "bg-green-100 text-green-800 border-green-300",
    "Legacy Copper / PRI": "bg-green-100 text-green-800 border-green-300",
    "Unknown": "bg-gray-100 text-gray-800 border-gray-300"
  };

  const pitches: Record<string, string> = {
    "Recently Switched": "Track for later, revisit in 18 months.",
    "Mid-Contract": "Educate + nurture, prep them for renewal.",
    "Renewal Window": "Push SIP migration, PBX refresh, or AirDial savings now.",
    "Legacy Opportunity": "Top priority — pitch SIP, cloud migration, or AirDial aggressively.",
    "Legacy Copper / PRI": "Hot AirDial + SIP trunking opportunity.",
    "Unknown": "Verify invoice or contract details."
  };

  return (
    <div className="rounded-xl border p-4 mt-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-2">
        Contract Stage
      </h3>
      <div className="flex items-center gap-2">
        <span
          className={`rounded-full border px-3 py-1 text-xs font-bold ${colors[stage]}`}
        >
          {stage}
        </span>
        {months !== null && (
          <span className="text-xs text-gray-600">
            {months} months since port
          </span>
        )}
      </div>

      {stageData.insights?.length > 0 && (
        <ul className="mt-2 list-disc list-inside text-xs text-gray-600">
          {stageData.insights.map((i: string, idx: number) => (
            <li key={idx}>{i}</li>
          ))}
        </ul>
      )}

      <div className="mt-3 text-xs font-semibold text-gray-700">
        Recommended Play:
      </div>
      <p className="text-xs text-gray-600">{pitches[stage]}</p>
    </div>
  );
}