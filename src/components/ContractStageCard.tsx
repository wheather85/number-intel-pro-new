import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, TrendingUp, AlertTriangle } from "@/components/Icons";
import { getContractStage, type ContractStage } from '@/lib/contractStaging';

interface ContractStageCardProps {
  contractStage: ContractStage;
  portedDate?: string | null;
  ported?: boolean | null;
}

export function ContractStageCard({ contractStage, portedDate, ported }: ContractStageCardProps) {
  const getStageColor = (stage: string) => {
    switch (stage) {
      case "Renewal Window": return "🔴";
      case "Legacy Opportunity": return "🟠";
      case "Mid-Contract": return "🟡";
      case "Recently Switched": return "🟢";
      case "Legacy Copper / PRI": return "🔵";
      default: return "⚪";
    }
  };

  // Get insights from the contract staging utility
  const contractInfo = getContractStage({
    ported,
    portedDate,
    carrierClass: "unknown" // We don't have this context in the component
  });

  const stageInsights = contractInfo.insights.length > 0 
    ? contractInfo.insights 
    : getDefaultInsights(contractStage);

  function getDefaultInsights(stage: string): string[] {
    switch (stage) {
      case "Renewal Window":
        return [
          "Likely 3-year SIP/PRI agreement has expired",
          "Customers typically start renewal conversations at ~24 months",
          "Target for SIP migration, PBX refresh, or AirDial upsell"
        ];
      case "Legacy Opportunity":
        return [
          "Contract likely expired years ago",
          "Customer may be on month-to-month terms",
          "High probability of competitive rates available"
        ];
      case "Mid-Contract":
        return [
          "Currently locked in contract terms",
          "Limited switching flexibility",
          "Focus on relationship building and future planning"
        ];
      case "Recently Switched":
        return [
          "New contract likely in place",
          "Customer satisfied with recent change",
          "Low probability of immediate switching"
        ];
      case "Legacy Copper / PRI":
        return [
          "Traditional copper POTS/PRI infrastructure",
          "Prime candidate for modern SIP migration",
          "High potential for cost savings and features"
        ];
      default:
        return ["Contract timing unknown - requires further investigation"];
    }
  }

  const calculateMonthsAgo = (portDate: string) => {
    const now = Date.now();
    return Math.floor((now - new Date(portDate).getTime()) / (1000*60*60*24*30));
  };

  const monthsAgo = portedDate ? calculateMonthsAgo(portedDate) : null;

  return (
    <div className="rounded-xl border p-4">
      <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
        <Clock className="h-4 w-4" />
        Contract Timing
      </h3>

      <div className="mt-3 space-y-3">
        <div>
          <div className="text-xs font-semibold text-gray-500">Contract Stage</div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-lg">{getStageColor(contractStage)}</span>
            <span className="font-medium">{contractStage}</span>
          </div>
        </div>

        {portedDate && (
          <div>
            <div className="text-xs font-semibold text-gray-500">Port Date</div>
            <div className="flex items-center gap-2 mt-1">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">
                {monthsAgo} months ago ({new Date(portedDate).toLocaleDateString('en-US', { 
                  month: 'short', 
                  year: 'numeric' 
                })})
              </span>
            </div>
          </div>
        )}

        <div>
          <div className="text-xs font-semibold text-gray-500 flex items-center gap-1">
            <TrendingUp className="h-3 w-3" />
            Insights
          </div>
          <ul className="mt-2 space-y-1">
            {stageInsights.map((insight, index) => (
              <li key={index} className="text-xs text-gray-600 flex items-start gap-2">
                <span className="w-1 h-1 rounded-full bg-gray-400 mt-1.5 flex-shrink-0" />
                {insight}
              </li>
            ))}
          </ul>
        </div>

        {contractStage === "Renewal Window" && (
          <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded">
            <div className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-xs font-medium">Priority Opportunity</span>
            </div>
            <p className="text-xs text-red-600 mt-1">
              Perfect timing for competitive proposal and contract renegotiation
            </p>
          </div>
        )}
      </div>
    </div>
  );
}