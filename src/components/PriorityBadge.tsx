import { Badge } from "@/components/ui/badge";

export default function PriorityBadge({ value }: { value: "HOT"|"WARM"|"LOW" }) {
  const variant = value === "HOT" ? "destructive"
                : value === "WARM" ? "secondary" 
                : "outline";
  
  return (
    <Badge variant={variant} className="font-semibold">
      {value}
    </Badge>
  );
}