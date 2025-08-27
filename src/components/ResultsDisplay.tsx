import { PhoneAnalysis } from '@/types/lookup';
import { ResultCard } from './ResultCard';
import PriorityBadge from './PriorityBadge';
import { OpportunityIndicator } from './OpportunityIndicator';
import { ContractStageCard } from './ContractStageCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Download, Target, Phone, Zap, AlertCircle } from "@/components/Icons";
import { useToast } from '@/hooks/use-toast';
import ConfidenceBadge from './ConfidenceBadge';
import { summarizeSalesPriority } from '@/lib/summarizeAnalysis';
import { getContractStage } from '@/lib/contractStaging';
import AnalysisOneLiner from "@/components/AnalysisOneLiner";

interface ResultsDisplayProps {
  analysis: PhoneAnalysis;
}

export function ResultsDisplay({ analysis }: ResultsDisplayProps) {
  const { lookup, assessment } = analysis;
  const { toast } = useToast();

  // Generate executive summary using the new utility
  const contractStageData = getContractStage({
    ported: lookup.ported,
    portedDate: lookup.portedDate,
    carrierClass: lookup.lrnOwnerClass || "unknown"
  });

  const execSummary = summarizeSalesPriority({
    lrnOwner: lookup.lrnOwner,
    lrnOwnerClass: lookup.lrnOwnerClass,
    ported: lookup.ported,
    portedDate: lookup.portedDate,
    contractStage: { stage: contractStageData.stage, monthsSincePort: contractStageData.monthsSincePort },
    currentCarrier: lookup.currentCarrier,
    previousCarrier: lookup.previousCarrier,
    carrierConfidence: lookup.carrierConfidence,
    lineType: lookup.lineType,
    lineTypeConfidence: lookup.lineTypeConfidence,
    salesPriority: assessment.priority
  });

  const handleExportJSON = () => {
    const dataStr = JSON.stringify(analysis, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `number-intel-${lookup.inputE164.replace('+', '')}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: "Export successful",
      description: "Analysis data downloaded as JSON",
    });
  };

  const carrierData = `Current Carrier: ${lookup.currentCarrier || 'Unknown'}
Line Type: ${lookup.lineType || 'Unknown'}
${lookup.previousCarrier ? `Original Carrier: ${lookup.previousCarrier}` : ''}`;

  const lrnData = `LRN: ${lookup.lrn || 'Not available'}
LRN Owner: ${lookup.lrnOwner || 'Not available'}
Ported: ${lookup.ported === null ? 'Unknown' : lookup.ported ? 'Yes' : 'No'}
${lookup.ported ? 'This number has been moved between carriers' : ''}
${lookup.raw?.telnyx?.error ? `Telnyx Error: ${lookup.raw.telnyx.error}` : ''}
${lookup.raw?.telnyx === null ? 'Telnyx: No data returned' : ''}`;

  const locationData = `Rate Center: ${lookup.rateCenter || 'Unknown'}
${lookup.cityState || 'Location not available'}`;

  return (
    <div className="w-full max-w-6xl space-y-6">
      {/* Export Button */}
      <div className="flex justify-end">
        <Button onClick={handleExportJSON} variant="outline" size="sm">
          <Download className="mr-2 h-4 w-4" />
          Export JSON
        </Button>
      </div>

      {/* Results Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Carrier & Line Type */}
        <div className="rounded-xl border p-4">
          <h3 className="text-sm font-semibold text-gray-700">Carrier & Line Type</h3>

          <div className="mt-2">
            <div className="text-xs font-semibold text-gray-500">Current Carrier</div>
            <div className="flex items-center gap-1">
              <div className="font-medium">{lookup.currentCarrier ?? "Unknown"}</div>
              <ConfidenceBadge level={lookup.carrierConfidence} />
              {lookup.ported === true && !lookup.currentCarrier && (
                <span className="ml-2 rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600 border">Ported</span>
              )}
            </div>
          </div>

          {lookup.ported && lookup.previousCarrier && (
            <div className="mt-2">
              <div className="text-xs font-semibold text-gray-500">Previous Carrier</div>
              <div className="font-medium">{lookup.previousCarrier}</div>
            </div>
          )}

          <div className="mt-3">
            <div className="text-xs font-semibold text-gray-500">Line Type</div>
            <div className="flex items-center gap-1">
              <div className="font-medium capitalize">
                {lookup.lineType ?? "Unknown"}
              </div>
              <ConfidenceBadge level={lookup.lineTypeConfidence} />
              {lookup.ported === true && !lookup.currentCarrier && !lookup.twilioCarrierType && (
                <span className="ml-2 text-xs text-gray-500">(Unverified)</span>
              )}
            </div>
            {lookup.classification === "mixed" && (
              <div className="mt-2 text-xs text-amber-600">
                Provider offers both PRI and SIP — confirm circuit type.
              </div>
            )}
          </div>

          {/* LRN Owner (Routing) */}
          {lookup.lrnOwner && (
            <div className="mt-3">
              <div className="text-xs font-semibold text-gray-500">LRN Owner (Routing)</div>
              <div className="font-medium">{lookup.lrnOwner} <span className="text-xs text-gray-500">({lookup.lrnOwnerClass})</span></div>
            </div>
          )}
        </div>

        {/* Circuit Analysis */}
        {lookup.circuitGuess && (
          <div className="rounded-xl border p-4">
            <h3 className="text-sm font-semibold text-gray-700">Circuit Analysis</h3>
            
            <div className="mt-2">
              <div className="text-xs font-semibold text-gray-500">Circuit Type</div>
              <div className="flex items-center gap-1">
                <div className="font-medium">{lookup.circuitGuess.value}</div>
                <ConfidenceBadge level={lookup.circuitGuess.confidence} />
              </div>
            </div>

            <div className="mt-3">
              <div className="text-xs font-semibold text-gray-500">Analysis</div>
              <ul className="mt-1 space-y-1">
                {lookup.circuitGuess.reasons.map((reason, index) => (
                  <li key={index} className="text-xs text-gray-600 flex items-start gap-2">
                    <span className="w-1 h-1 rounded-full bg-gray-400 mt-1.5 flex-shrink-0" />
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* LRN & Ported Status */}
        <ResultCard 
          title="LRN & Ported Status" 
          copyData={lrnData}
        >
          <div className="space-y-3">
            <div>
              <p className="text-sm text-muted-foreground">Local Routing Number</p>
              <p className="font-mono font-semibold">{lookup.lrn || 'Not available'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Porting Status</p>
              <div className="flex items-center space-x-2">
                <p className="font-semibold">
                  {lookup.ported === true ? "Ported" : lookup.ported === false ? "Not ported" : "Unknown"}
                </p>
                {lookup.ported && (
                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                    Moved
                  </span>
                )}
              </div>
              {lookup.ported && (
                <p className="text-xs text-muted-foreground">
                  This number has been transferred between carriers
                  {lookup.portedDate && (
                    <span className="block mt-1">
                      Port date: {new Date(lookup.portedDate).toLocaleDateString()}
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>
        </ResultCard>

        {/* Location */}
        <ResultCard 
          title="Location / Rate Center" 
          copyData={locationData}
        >
          <div className="space-y-3">
            <div>
              <p className="text-sm text-muted-foreground">Rate Center</p>
              <p className="font-semibold">{lookup.rateCenter || 'Unknown'}</p>
            </div>
            {lookup.cityState && (
              <div>
                <p className="text-sm text-muted-foreground">Location</p>
                <p className="font-semibold">{lookup.cityState}</p>
              </div>
            )}
          </div>
        </ResultCard>
        
        {/* Contract Stage Card */}
        <ContractStageCard 
          contractStage={assessment.contractStage}
          portedDate={lookup.portedDate}
          ported={lookup.ported}
        />
      </div>

      {/* Sales Assessment - Full Width */}
      <ResultCard 
        title="Sales Assessment" 
        copyData={`Priority: ${assessment.priority}\nReasons: ${assessment.reasons.join('; ')}`}
      >
        <div className="space-y-4">
          {/* Executive Summary */}
          <div className="bg-muted/30 rounded-lg p-3 border-l-4 border-primary">
            <p className="text-sm text-muted-foreground font-medium mb-1">Executive Summary</p>
            <p className="text-sm leading-relaxed">{execSummary}</p>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-medium text-foreground">Sales Priority:</span>
            <PriorityBadge value={assessment.priority} />
          </div>

          <div className="space-y-2">
            <p className="font-medium text-foreground flex items-center gap-2">
              <Target className="h-4 w-4" />
              Opportunities
            </p>
            <div className="flex flex-wrap gap-2">
              {assessment.opportunities.sipTrunking && (
                <Badge variant="secondary" className="gap-1">
                  <Zap className="h-3 w-3" />
                  SIP Trunking
                </Badge>
              )}
              {assessment.opportunities.phoneSystemRefresh && (
                <Badge variant="secondary" className="gap-1">
                  <Phone className="h-3 w-3" />
                  Phone System Refresh
                </Badge>
              )}
              {assessment.opportunities.airDialPOTSReplacement && (
                <Badge variant="secondary" className="gap-1">
                  <AlertCircle className="h-3 w-3" />
                  AirDial / POTS Replacement
                </Badge>
              )}
              {!Object.values(assessment.opportunities).some(Boolean) && (
                <Badge variant="outline" className="text-muted-foreground">
                  None detected
                </Badge>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-medium text-foreground">Analysis</p>
            <ul className="space-y-1">
              {assessment.reasons.map((reason: string, index: number) => (
                <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                  {reason}
                </li>
              ))}
              {lookup.carrierConfidence === "low" && (
                <li className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded p-2 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                  Carrier destination unverified — consider running Twilio Lookup to confirm current provider.
                </li>
              )}
              {lookup.lineTypeConfidence === "low" && (
                <li className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded p-2 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                  Line type unverified post-port — treat SIP/AirDial assumptions with caution.
                </li>
              )}
            </ul>
          </div>
        </div>
      </ResultCard>
    </div>
  );
}