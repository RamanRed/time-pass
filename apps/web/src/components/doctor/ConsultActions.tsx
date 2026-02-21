import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";

interface ConsultActionsProps {
  patientSummary: string;
  followUpDate: string;
  onSummaryChange: (value: string) => void;
  onFollowUpChange: (value: string) => void;
  onFinalize: () => void;
  canFinalize: boolean;
}

export function ConsultActions({
  patientSummary,
  followUpDate,
  onSummaryChange,
  onFollowUpChange,
  onFinalize,
  canFinalize,
}: ConsultActionsProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Finalize Consultation</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="patientSummary">Patient Summary</Label>
          <Textarea
            id="patientSummary"
            placeholder="Write a plain-language summary for the patient..."
            value={patientSummary}
            onChange={(e) => onSummaryChange(e.target.value)}
            rows={3}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="followUpDate">Follow-up Date</Label>
          <Input
            id="followUpDate"
            type="date"
            value={followUpDate}
            onChange={(e) => onFollowUpChange(e.target.value)}
          />
        </div>
        <Button
          onClick={onFinalize}
          disabled={!canFinalize}
          className="w-full"
        >
          <CheckCircle className="mr-2 h-4 w-4" />
          Finalize Consultation
        </Button>
      </CardContent>
    </Card>
  );
}
