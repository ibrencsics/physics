import { useMemo } from 'react';

import {
  asIntegrator,
  euler,
  midpoint,
  rk4,
  semiImplicitEuler,
  velocityVerlet,
  type Integrator,
} from '../../lib/physics/integrators';
import { G_EARTH, pendulum } from '../../lib/physics/systems/pendulum';
import { seriesColor } from '../../lib/viz/palette';
import { num, useParams } from '../../lib/viz/params';
import Controls from './Controls';
import Figure from './Figure';
import Plot2D, { type Series } from './Plot2D';

const SCHEMA = {
  dt: num('Timestep', 0.02, 0.002, 0.08, 0.002, {
    unit: 's',
    format: (v) => `${v.toFixed(3)} s`,
  }),
  duration: num('Duration', 60, 10, 300, 10, { unit: 's' }),
  amplitude: num('Initial angle', 60, 5, 170, 5, { unit: '°' }),
};

/** Floor for the log axis — below this the drift is pure floating-point round-off. */
const EPSILON = 1e-17;

export default function IntegratorComparison() {
  const params = useParams(SCHEMA);
  const { dt, duration, amplitude } = params.values;

  const series = useMemo<Series[]>(() => {
    const system = pendulum({ length: 1, mass: 1, gravity: G_EARTH, damping: 0 });
    const theta0 = (amplitude * Math.PI) / 180;

    const build = (): { name: string; integrator: Integrator }[] => [
      { name: 'Explicit Euler', integrator: euler(2) },
      { name: 'Midpoint (RK2)', integrator: midpoint(2) },
      { name: 'Runge–Kutta 4', integrator: rk4(2) },
      {
        name: 'Semi-implicit Euler',
        integrator: asIntegrator(semiImplicitEuler(1), 1, system.acceleration),
      },
      {
        name: 'Velocity Verlet',
        integrator: asIntegrator(velocityVerlet(1), 1, system.acceleration),
      },
    ];

    const steps = Math.round(duration / dt);
    const sampleEvery = Math.max(1, Math.round(steps / 600));

    return build().map(({ name, integrator }, index) => {
      const y = Float64Array.from([theta0, 0]);
      const e0 = system.energy(y);
      const times: number[] = [];
      const drift: number[] = [];

      for (let i = 0; i < steps; i++) {
        integrator.step(i * dt, y, dt, system.derivative);
        if (i % sampleEvery === 0) {
          times.push((i + 1) * dt);
          drift.push(Math.max(Math.abs(system.energy(y) - e0) / e0, EPSILON));
        }
      }

      return {
        id: name,
        label: name,
        color: seriesColor(index),
        dash: name.includes('Verlet') || name.includes('Semi') ? undefined : '4 3',
        x: Float64Array.from(times),
        y: Float64Array.from(drift),
      };
    });
  }, [dt, duration, amplitude]);

  return (
    <Figure
      title="Energy drift by integration method"
      controls={<Controls params={params} />}
      caption={
        <>
          Relative energy error of a frictionless pendulum, which must conserve energy exactly.
          The non-symplectic methods (dashed) drift without bound, and explicit Euler gains
          energy until the pendulum spins over the top. The symplectic methods (solid) oscillate
          within a fixed band no matter how long the run — even though semi-implicit Euler is
          only first-order accurate, and therefore <em>less</em> accurate than RK4 over a single
          step. Accuracy and stability are different properties.
        </>
      }
    >
      <Plot2D
        series={series}
        xLabel="time (s)"
        yLabel="|ΔE| / E₀"
        yScale="log"
        height={320}
      />
    </Figure>
  );
}
