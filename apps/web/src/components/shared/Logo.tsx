import { Stethoscope } from "lucide-react";

export function Logo() {
  return (
    <div className="flex items-center gap-3 border-b px-6 py-5">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
        <Stethoscope className="h-5 w-5 text-primary-foreground" />
      </div>
      <span className="text-lg font-semibold text-foreground">VoxClinica</span>
    </div>
  );
}
