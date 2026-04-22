import { Label } from "./label";
export function FormField({ label, htmlFor, error, className, children }) {
    return (<div className={className || "space-y-2"}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>);
}
