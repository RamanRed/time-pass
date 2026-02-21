import { useState } from "react";
import { AlertTriangle, Database, CheckSquare } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DiseaseCard } from "./DiseaseCard";
import type { SuggestResult, DiseaseEntry } from "@/hooks/useSuggestPipeline";

interface DiseaseSuggestionPanelProps {
  result: SuggestResult;
  onApplySelected: (
    diseases: { code: string; description: string }[],
  ) => void;
  onGenerateEmr?: (selectedIcdCodes: string[]) => void;
  isConfirming?: boolean;
}

const CONFIDENCE_COLORS: Record<string, string> = {
  HIGH: "bg-green-100 text-green-800 border-green-300",
  MEDIUM: "bg-amber-100 text-amber-800 border-amber-300",
  LOW: "bg-red-100 text-red-800 border-red-300",
};

export function DiseaseSuggestionPanel({
  result,
  onApplySelected,
  onGenerateEmr,
  isConfirming,
}: DiseaseSuggestionPanelProps) {
  const [selectedCodes, setSelectedCodes] = useState<Set<string>>(() => {
    // Pre-select top 5 ranked diseases
    const initial = new Set<string>();
    result.all_diseases
      .filter((d) => d.rank != null && d.rank <= 5)
      .forEach((d) => initial.add(d.icd_10_code));
    return initial;
  });

  function toggleDisease(code: string) {
    setSelectedCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  }

  function handleApply() {
    const selected = result.all_diseases
      .filter((d) => selectedCodes.has(d.icd_10_code))
      .map((d) => ({ code: d.icd_10_code, description: d.disease_name }));
    onApplySelected(selected);
  }

  function handleGenerateEmr() {
    if (onGenerateEmr) {
      onGenerateEmr(Array.from(selectedCodes));
    }
  }

  const confidenceClass =
    CONFIDENCE_COLORS[result.confidence_label] || CONFIDENCE_COLORS.LOW;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center gap-3">
          <CardTitle className="text-base">AI Disease Suggestions</CardTitle>
          <Badge variant="outline" className={confidenceClass}>
            {result.confidence_label} ({(result.confidence_score * 100).toFixed(0)}%)
          </Badge>
          {result.data_source && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <Database className="h-3 w-3" />
              {result.data_source}
            </span>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Uncertainty warning */}
        {result.uncertainty_note && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{result.uncertainty_note}</span>
          </div>
        )}

        {/* Disease cards */}
        {result.all_diseases.map((disease) => (
          <DiseaseCard
            key={disease.icd_10_code}
            disease={disease}
            selected={selectedCodes.has(disease.icd_10_code)}
            onToggle={() => toggleDisease(disease.icd_10_code)}
            defaultExpanded={disease.rank != null && disease.rank <= 5}
          />
        ))}

        {result.all_diseases.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No disease suggestions returned.
          </p>
        )}
      </CardContent>

      {result.all_diseases.length > 0 && (
        <CardFooter className="flex flex-wrap gap-3">
          <Button onClick={handleApply} disabled={selectedCodes.size === 0}>
            <CheckSquare className="mr-2 h-4 w-4" />
            Apply {selectedCodes.size} Selected to ICD Codes
          </Button>
          {onGenerateEmr && (
            <Button
              variant="outline"
              onClick={handleGenerateEmr}
              disabled={selectedCodes.size === 0 || isConfirming}
            >
              {isConfirming ? "Generating EMR..." : "Generate FHIR EMR"}
            </Button>
          )}
        </CardFooter>
      )}
    </Card>
  );
}
