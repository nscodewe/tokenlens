import { ChevronDown, CircleHelp } from "lucide-react";
import type { ReactNode } from "react";
import { groupDigits } from "@/lib/analyzer/report";
import { useState } from "react";

type FieldProps = { id: string; label: string; inferred?: boolean; help?: string; error?: string };

export function Inferred() {
  return <span className="inline-block rounded bg-amber-300/10 px-1.5 py-0.5 text-xs font-medium text-amber-200">Inferred</span>;
}

function Field({ id, label, inferred, help, error, children }: FieldProps & { children: ReactNode }) {
  return (
    <div className="relative min-w-0">
      <div className="mb-1.5 flex items-center gap-1 font-medium">
        <label htmlFor={id}>{label} {inferred && <Inferred />}</label>
        {help && <>
          <button type="button" className="hint inline-grid size-6 shrink-0 place-items-center text-muted-foreground hover:text-white"
            aria-label={`About ${label}`} aria-describedby={id + "-help"}
            onKeyDown={event => { if (event.key === "Escape") event.currentTarget.blur(); }}>
            <CircleHelp size={14} aria-hidden />
          </button>
          <span id={id + "-help"} role="tooltip" className="tip">{help}</span>
        </>}
      </div>
      <div className="relative">{children}</div>
      {error && <p id={id + "-error"} className="mt-1 text-xs text-rose-300">{error}</p>}
    </div>
  );
}

function attributes({ id, help, error }: FieldProps) {
  return {
    id, "aria-invalid": !!error,
    "aria-describedby": [help && id + "-help", error && id + "-error"].filter(Boolean).join(" ") || undefined,
  };
}

export function Choice<T extends string>(props: FieldProps & {
  value: T; options: readonly T[]; display: (key: T) => string; change: (key: T) => void;
}) {
  return (
    <Field {...props}>
      <select {...attributes(props)} className="control" value={props.value}
        onChange={e => props.change(e.target.value as T)}>
        {props.options.map(value => <option key={value} value={value}>{props.display(value)}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute top-3.5 right-3 text-muted-foreground" size={16} aria-hidden />
    </Field>
  );
}

export function Numeric(props: FieldProps & {
  value: string; change: (value: string) => void; percent?: boolean; unit?: string;
}) {
  const [editing, setEditing] = useState(false);
  const { value, percent, change, unit } = props;
  const suffix = percent ? "%" : unit;
  return (
    <Field {...props}>
      <input {...attributes(props)} className={`control font-mono ${suffix ? "pr-12" : ""}`}
        type="text" inputMode={percent ? "decimal" : "numeric"} autoComplete="off"
        placeholder="0" maxLength={32}
        value={!editing && /^\d+$/.test(value) ? groupDigits(value) : value}
        onBlur={() => setEditing(false)}
        onChange={e => {
          const raw = e.target.value.trim();
          // Changing the value on focus would collapse a text selection before paste.
          const grouped = /^\d{1,3}(,\d{3})+$/.test(raw);
          const editingGrouped = !editing && /^\d{4,}$/.test(value)
            && (e.nativeEvent as InputEvent).inputType !== "insertFromPaste";
          setEditing(true);
          change(grouped || editingGrouped ? raw.replaceAll(",", "") : raw);
        }} />
      {suffix && <span aria-hidden className="pointer-events-none absolute top-3 right-3 text-muted-foreground">{suffix}</span>}
      {percent && <input type="range" min="0" max="100" step="0.01" aria-label={props.label + " slider"}
        className="mt-1 block h-6 w-full cursor-pointer accent-indigo-400"
        value={Number(value) || 0} onChange={e => change(e.target.value)} />}
    </Field>
  );
}
