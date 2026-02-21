import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Mic } from "lucide-react";

interface TranscriptPanelProps {
  transcript: string;
  onChange: (value: string) => void;
}

export function TranscriptPanel({
  transcript,
  onChange,
}: TranscriptPanelProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Transcript</CardTitle>
          <Button variant="outline" size="sm" disabled>
            <Mic className="mr-1.5 h-3.5 w-3.5" />
            Record
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Textarea
          placeholder="Type or paste the consultation transcript here..."
          value={transcript}
          onChange={(e) => onChange(e.target.value)}
          rows={6}
        />
        <p className="mt-2 text-xs text-muted-foreground">
          Voice recording will be available in a future update.
        </p>
      </CardContent>
    </Card>
  );
}
