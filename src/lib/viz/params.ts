import { useCallback, useMemo, useState } from 'react';

/**
 * A declarative description of a widget's tunable inputs. A simulation declares its
 * parameters once; the control panel UI and the typed value object are both derived
 * from that single declaration.
 */

export interface NumberParam {
  kind: 'number';
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit?: string;
  /** Overrides the default readout formatting. */
  format?: (value: number) => string;
}

export interface BooleanParam {
  kind: 'boolean';
  label: string;
  value: boolean;
}

export interface SelectParam {
  kind: 'select';
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
}

export type ParamSpec = NumberParam | BooleanParam | SelectParam;
export type ParamSchema = Record<string, ParamSpec>;

export type ParamValues<S extends ParamSchema> = {
  [K in keyof S]: S[K] extends NumberParam ? number : S[K] extends BooleanParam ? boolean : string;
};

export const num = (
  label: string,
  value: number,
  min: number,
  max: number,
  step: number,
  extra: Partial<Pick<NumberParam, 'unit' | 'format'>> = {},
): NumberParam => ({ kind: 'number', label, value, min, max, step, ...extra });

export const bool = (label: string, value: boolean): BooleanParam => ({
  kind: 'boolean',
  label,
  value,
});

export const choice = (
  label: string,
  value: string,
  options: readonly { value: string; label: string }[],
): SelectParam => ({ kind: 'select', label, value, options });

function initial<S extends ParamSchema>(schema: S): ParamValues<S> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(schema)) out[key] = schema[key]!.value;
  return out as ParamValues<S>;
}

export interface ParamsApi<S extends ParamSchema> {
  values: ParamValues<S>;
  set: <K extends keyof S>(key: K, value: ParamValues<S>[K]) => void;
  reset: () => void;
  schema: S;
}

export function useParams<S extends ParamSchema>(schema: S): ParamsApi<S> {
  const defaults = useMemo(() => initial(schema), [schema]);
  const [values, setValues] = useState<ParamValues<S>>(defaults);

  const set = useCallback<ParamsApi<S>['set']>((key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  }, []);

  const reset = useCallback(() => setValues(defaults), [defaults]);

  return { values, set, reset, schema };
}

export function formatValue(spec: NumberParam, value: number): string {
  if (spec.format) return spec.format(value);
  const decimals = spec.step >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(spec.step)));
  return value.toFixed(decimals) + (spec.unit ? ` ${spec.unit}` : '');
}
