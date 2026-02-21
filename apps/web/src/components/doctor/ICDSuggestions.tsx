import type { IcdCode } from "@vox/shared-types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ICDSuggestionsProps {
  suggestions: IcdCode[];
  selected: IcdCode[];
  onToggle: (code: IcdCode) => void;
}

export function ICDSuggestions({
  suggestions,
  selected,
  onToggle,
}: ICDSuggestionsProps) {
  if (suggestions.length === 0) return null;

  const selectedCodes = new Set(selected.map((s) => s.code));

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">ICD-10 Suggestions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {suggestions.map((icd) => (
            <label
              key={icd.code}
              className="flex items-start gap-3 rounded-lg border p-3 hover:bg-muted/50"
            >
              <input
                type="checkbox"
                checked={selectedCodes.has(icd.code)}
                onChange={() => onToggle(icd)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <div>
                <p className="text-sm font-medium">{icd.code}</p>
                <p className="text-sm text-muted-foreground">
                  {icd.description}
                </p>
              </div>
            </label>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
