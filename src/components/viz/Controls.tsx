import { formatValue, type ParamSchema, type ParamsApi } from '../../lib/viz/params';
import type { AnimationApi } from '../../lib/viz/useAnimationFrame';

export interface ControlsProps<S extends ParamSchema> {
  params: ParamsApi<S>;
  animation?: AnimationApi;
  /** Resets simulation state as well as parameters. */
  onReset?: () => void;
  /** Hides a parameter without removing it from the schema. */
  hidden?: (keyof S)[];
}

export default function Controls<S extends ParamSchema>({
  params,
  animation,
  onReset,
  hidden = [],
}: ControlsProps<S>) {
  const entries = (Object.keys(params.schema) as (keyof S)[]).filter((k) => !hidden.includes(k));

  const reset = () => {
    params.reset();
    onReset?.();
  };

  return (
    <div className="controls">
      {(animation || onReset) && (
        <div className="controls-actions">
          {animation && (
            <button type="button" onClick={animation.toggle} aria-pressed={animation.running}>
              {animation.running ? '❚❚ Pause' : '▶ Play'}
            </button>
          )}
          <button type="button" onClick={reset}>
            ↺ Reset
          </button>
        </div>
      )}

      <div className="controls-grid">
        {entries.map((key) => {
          const spec = params.schema[key]!;
          const id = `ctl-${String(key)}`;

          if (spec.kind === 'number') {
            const value = params.values[key] as number;
            return (
              <label key={String(key)} htmlFor={id}>
                <span className="controls-name">
                  {spec.label}
                  <output htmlFor={id}>{formatValue(spec, value)}</output>
                </span>
                <input
                  id={id}
                  type="range"
                  min={spec.min}
                  max={spec.max}
                  step={spec.step}
                  value={value}
                  onChange={(e) =>
                    params.set(key, Number(e.target.value) as never)
                  }
                />
              </label>
            );
          }

          if (spec.kind === 'boolean') {
            return (
              <label key={String(key)} className="controls-checkbox" htmlFor={id}>
                <input
                  id={id}
                  type="checkbox"
                  checked={params.values[key] as boolean}
                  onChange={(e) => params.set(key, e.target.checked as never)}
                />
                <span>{spec.label}</span>
              </label>
            );
          }

          return (
            <label key={String(key)} htmlFor={id}>
              <span className="controls-name">{spec.label}</span>
              <select
                id={id}
                value={params.values[key] as string}
                onChange={(e) => params.set(key, e.target.value as never)}
              >
                {spec.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          );
        })}
      </div>
    </div>
  );
}
