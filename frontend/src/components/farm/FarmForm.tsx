import { type ReactNode } from "react";
import { FormGroup, Label, Input, Select } from "../ui/Form";
import { Button } from "../ui/Button";
import { cn } from "../../lib/cn";

export interface FarmFormField {
  name: string;
  label: string;
  type: "number" | "text" | "select";
  value: string | number;
  onChange: (value: string | number) => void;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: { value: string; label: string }[];
  /** Range hint shown below input, e.g. "0–140 mg/kg" or "3.5–9.5 ideal" */
  hint?: string;
  /** Validation error message */
  error?: string;
}

export interface FarmFormProps {
  fields: FarmFormField[];
  onSubmit: (e: React.FormEvent) => void;
  submitLabel?: string;
  loading?: boolean;
  /** Disable submit when true (e.g. validation errors) */
  submitDisabled?: boolean;
  className?: string;
  children?: ReactNode;
}

export function FarmForm({ fields, onSubmit, submitLabel = "Submit", loading, submitDisabled, className, children }: FarmFormProps) {
  return (
    <form onSubmit={onSubmit} className={cn("space-y-4", className)} noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((f) => (
          <FormGroup key={f.name}>
            <Label htmlFor={f.name}>{f.label}</Label>
            {f.type === "select" && f.options ? (
              <Select
                id={f.name}
                value={String(f.value)}
                onChange={(e) => f.onChange(e.target.value)}
                aria-label={f.label}
                aria-describedby={f.hint || f.error ? `${f.name}-hint` : undefined}
              >
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            ) : f.type === "number" ? (
              <Input
                id={f.name}
                type="number"
                value={f.value}
                onChange={(e) => f.onChange(e.target.value === "" ? 0 : Number(e.target.value))}
                placeholder={f.placeholder}
                min={f.min}
                max={f.max}
                step={f.step}
                aria-label={f.label}
                aria-describedby={f.hint || f.error ? `${f.name}-hint` : undefined}
                aria-invalid={!!f.error}
              />
            ) : (
              <Input
                id={f.name}
                type="text"
                value={String(f.value)}
                onChange={(e) => f.onChange(e.target.value)}
                placeholder={f.placeholder}
                aria-label={f.label}
                aria-describedby={f.hint || f.error ? `${f.name}-hint` : undefined}
              />
            )}
            {(f.hint || f.error) && (
              <p
                id={`${f.name}-hint`}
                className={cn(
                  "text-small mt-1",
                  f.error ? "text-red-400" : "text-surface-muted"
                )}
                role={f.error ? "alert" : undefined}
              >
                {f.error || f.hint}
              </p>
            )}
          </FormGroup>
        ))}
      </div>
      {children}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={loading} disabled={submitDisabled} fullWidth className="sm:w-auto">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export default FarmForm;
