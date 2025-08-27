import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle } from "@/components/Icons";

interface OpportunityIndicatorProps {
  label: string;
  active: boolean;
  description?: string;
}

export function OpportunityIndicator({ label, active, description }: OpportunityIndicatorProps) {
  return (
    <div className="flex items-start space-x-2">
      <div className="flex items-center space-x-2 min-w-0 flex-1">
        {active ? (
          <CheckCircle2 className="h-4 w-4 text-opportunity flex-shrink-0 mt-0.5" />
        ) : (
          <XCircle className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-0.5" />
        )}
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-medium ${active ? 'text-foreground' : 'text-muted-foreground'}`}>
            {label}
          </p>
          {description && (
            <p className="text-xs text-muted-foreground mt-1">
              {description}
            </p>
          )}
        </div>
      </div>
      {active && (
        <Badge variant="outline" className="bg-opportunity-bg text-opportunity border-opportunity text-xs">
          Opportunity
        </Badge>
      )}
    </div>
  );
}