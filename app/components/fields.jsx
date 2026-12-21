/* eslint-disable react/prop-types */
/**
 * Thin React wrappers around Polaris web components (s-text-field, s-select…).
 * They set value/checked as DOM properties and listen to the elements' own
 * input/change events, which works the same on React 18 and 19.
 */
import { useEffect, useRef } from "react";

// React 18 writes `false` to custom elements as the string "false", which
// still counts as "on". Only pass boolean attributes when they're true.
export function flags(map) {
  const out = {};
  for (const [k, v] of Object.entries(map)) if (v) out[k] = true;
  return out;
}

function useBound({ value, checked, onChange, read }) {
  const ref = useRef(null);
  const handler = useRef(onChange);
  handler.current = onChange;
  const reader = useRef(read);
  reader.current = read;

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fn = () => handler.current?.(reader.current(el));
    el.addEventListener("input", fn);
    el.addEventListener("change", fn);
    return () => {
      el.removeEventListener("input", fn);
      el.removeEventListener("change", fn);
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || value === undefined) return;
    const next = value === null ? "" : String(value);
    if (el.value !== next) el.value = next;
  }, [value]);

  useEffect(() => {
    const el = ref.current;
    if (!el || checked === undefined) return;
    el.checked = Boolean(checked);
  }, [checked]);

  return ref;
}

const readValue = (el) => el.value;

export function TextField({ value, onChange, label, details, placeholder, error, disabled, required, maxLength, prefix, suffix }) {
  const ref = useBound({ value, onChange, read: readValue });
  return (
    <s-text-field
      ref={ref}
      label={label}
      details={details}
      placeholder={placeholder}
      error={error || undefined}
      maxLength={maxLength}
      prefix={prefix}
      suffix={suffix}
      {...flags({ disabled, required })}
    />
  );
}

export function TextArea({ value, onChange, label, details, placeholder, rows = 3, disabled, maxLength }) {
  const ref = useBound({ value, onChange, read: readValue });
  return (
    <s-text-area
      ref={ref}
      label={label}
      details={details}
      placeholder={placeholder}
      rows={rows}
      maxLength={maxLength}
      {...flags({ disabled })}
    />
  );
}

export function NumberField({ value, onChange, label, details, min, max, step, prefix, suffix, disabled, placeholder }) {
  const ref = useBound({ value, onChange, read: readValue });
  return (
    <s-number-field
      ref={ref}
      label={label}
      details={details}
      min={min}
      max={max}
      step={step}
      prefix={prefix}
      suffix={suffix}
      placeholder={placeholder}
      {...flags({ disabled })}
    />
  );
}

export function UrlField({ value, onChange, label, details, placeholder }) {
  const ref = useBound({ value, onChange, read: readValue });
  return <s-url-field ref={ref} label={label} details={details} placeholder={placeholder} />;
}

export function DateField({ value, onChange, label, details }) {
  const ref = useBound({ value, onChange, read: readValue });
  return <s-date-field ref={ref} label={label} details={details} />;
}

/** options: [{ value, label, disabled }] */
export function Select({ value, onChange, label, details, options, disabled }) {
  const ref = useBound({ value, onChange, read: readValue });
  return (
    <s-select ref={ref} label={label} details={details} {...flags({ disabled })}>
      {options.map((o) => (
        <s-option key={o.value} value={o.value} {...flags({ disabled: o.disabled })}>
          {o.label}
        </s-option>
      ))}
    </s-select>
  );
}

export function Checkbox({ checked, onChange, label, details, disabled }) {
  const ref = useBound({ checked, onChange, read: (el) => Boolean(el.checked) });
  return <s-checkbox ref={ref} label={label} details={details} {...flags({ disabled })} />;
}

export function SearchField({ value, onChange, label, placeholder }) {
  const ref = useBound({ value, onChange, read: readValue });
  return <s-search-field ref={ref} label={label} labelAccessibilityVisibility="exclusive" placeholder={placeholder} />;
}

/** Radio-style picker built from buttons so it renders reliably everywhere. */
export function Segmented({ value, onChange, options, label }) {
  return (
    <s-stack gap="small-200">
      {label && <s-text type="strong">{label}</s-text>}
      <s-stack direction="inline" gap="small-200">
        {options.map((o) => (
          <s-button
            key={o.value}
            variant={o.value === value ? "primary" : "secondary"}
            accessibilityLabel={o.locked ? `${o.label} (upgrade needed)` : o.label}
            onClick={() => !o.locked && onChange(o.value)}
            {...flags({ disabled: o.locked })}
          >
            {o.label}
            {o.locked ? " 🔒" : ""}
          </s-button>
        ))}
      </s-stack>
    </s-stack>
  );
}
