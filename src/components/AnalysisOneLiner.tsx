import { summarizeSalesPriority } from "@/lib/summarizeAnalysis";
import type { LookupResult } from "@/lib/scoreLead";
import type { SalesAssessment } from "@/lib/scoreLead";

export default function AnalysisOneLiner({
  result,
  assessment,
}: {
  result: LookupResult;
  assessment: SalesAssessment;
}) {
  const sentence = summarizeSalesPriority({
    lrnOwner: result.lrnOwner,
    lrnOwnerClass: result.lrnOwnerClass,        // "lec" | "sip_wholesaler" | "cloud" | "mixed" | "unknown"
    ported: result.ported,
    portedDate: result.portedDate,
    contractStage: result.contractStage,        // { stage, monthsSincePort }
    currentCarrier: result.currentCarrier,
    previousCarrier: result.previousCarrier,
    carrierConfidence: result.carrierConfidence,
    lineType: result.lineType,
    lineTypeConfidence: result.lineTypeConfidence,
    salesPriority: assessment.salesPriority,
  });

  return (
    <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800">
      {sentence}
    </div>
  );
}
