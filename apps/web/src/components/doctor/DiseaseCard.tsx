import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { DiseaseEntry } from "@/hooks/useSuggestPipeline";

interface DiseaseCardProps {
  disease: DiseaseEntry;
  selected: boolean;
  onToggle: () => void;
  defaultExpanded: boolean;
}

export function DiseaseCard({
  disease,
  selected,
  onToggle,
  defaultExpanded,
}: DiseaseCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <Card className={selected ? "border-primary/50 bg-primary/5" : ""}>
      <div className="flex items-start gap-3 p-4">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggle}
          className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-gray-900">
              {disease.disease_name}
            </span>
            <Badge variant="outline" className="text-xs">
              {disease.icd_10_code}
            </Badge>
            <Badge variant="secondary" className="text-xs">
              {disease.specialty}
            </Badge>
            {disease.rank != null && (
              <Badge className="bg-primary text-xs text-white">
                #{disease.rank}
              </Badge>
            )}
            {disease.composite_score != null && (
              <span className="text-xs text-muted-foreground">
                Score: {disease.composite_score.toFixed(2)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="mt-1 flex items-center gap-1 text-xs text-muted-foreground hover:text-gray-700"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3 w-3" /> Hide details
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3" /> Show details
              </>
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <CardContent className="border-t pt-4">
          <div className="space-y-4 text-sm">
            {/* Description */}
            {disease.description && (
              <p className="text-gray-700">{disease.description}</p>
            )}

            {/* Source & Rationale */}
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {disease.source && <span>Source: {disease.source}</span>}
              {disease.rationale && <span>Rationale: {disease.rationale}</span>}
            </div>

            {/* Symptoms */}
            {disease.symptoms?.length > 0 && (
              <div>
                <p className="mb-1 font-medium text-gray-800">Symptoms</p>
                <div className="flex flex-wrap gap-1.5">
                  {disease.symptoms.map((s, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs text-gray-700"
                    >
                      {s.name}
                      {s.severity && (
                        <span className="ml-1 text-muted-foreground">
                          ({s.severity})
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Treatments */}
            {disease.treatments?.length > 0 && (
              <div>
                <p className="mb-1 font-medium text-gray-800">Treatments</p>
                <ul className="space-y-1">
                  {disease.treatments.map((t, i) => (
                    <li key={i} className="flex items-center gap-2 text-gray-700">
                      <span>{t.name}</span>
                      <Badge variant="outline" className="text-[10px]">
                        {t.type}
                      </Badge>
                      {t.first_line && (
                        <Badge className="bg-green-100 text-[10px] text-green-800">
                          1st line
                        </Badge>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Medications */}
            {disease.medications?.length > 0 && (
              <div>
                <p className="mb-1 font-medium text-gray-800">Medications</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="pb-1 pr-3">Name</th>
                        <th className="pb-1 pr-3">Class</th>
                        <th className="pb-1 pr-3">Dose</th>
                        <th className="pb-1">Route</th>
                      </tr>
                    </thead>
                    <tbody>
                      {disease.medications.map((m, i) => (
                        <tr key={i} className="border-b last:border-0">
                          <td className="py-1 pr-3 font-medium">{m.generic_name}</td>
                          <td className="py-1 pr-3">{m.drug_class}</td>
                          <td className="py-1 pr-3">{m.dose}</td>
                          <td className="py-1">{m.route}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}
