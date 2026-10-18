import { describe, expect, it } from 'vitest';

import {
  asIntegrator,
  euler,
  integrate,
  midpoint,
  rk4,
  semiImplicitEuler,
  toFirstOrder,
  velocityVerlet,
  type Integrator,
} from '../integrators';
import { harmonicExact, harmonicOscillator } from '../systems/oscillator';
import { doublePendulum } from '../systems/double-pendulum';
import { circularSpeed, nBody, packState } from '../systems/nbody';

const OMEGA = 2;

function oscillatorIntegrators(): Integrator[] {
  const system = harmonicOscillator({
    omega: OMEGA,
    zeta: 0,
    drive: 0,
    driveOmega: 0,
    mass: 1,
  });
  return [
    euler(2),
    midpoint(2),
    rk4(2),
    asIntegrator(semiImplicitEuler(1), 1, system.acceleration),
    asIntegrator(velocityVerlet(1), 1, system.acceleration),
  ];
}

describe('harmonic oscillator', () => {
  const system = harmonicOscillator({ omega: OMEGA, zeta: 0, drive: 0, driveOmega: 0, mass: 1 });

  it('RK4 matches the closed-form solution', () => {
    const y = Float64Array.from([1, 0]);
    const dt = 1e-3;
    const steps = 5000;
    integrate(rk4(2), system.derivative, y, 0, dt, steps);

    const [x, v] = harmonicExact(OMEGA, 1, 0, dt * steps);
    expect(y[0]).toBeCloseTo(x, 8);
    expect(y[1]).toBeCloseTo(v, 8);
  });

  it.each([
    ['Explicit Euler', 1, 2e-1],
    ['Midpoint (RK2)', 2, 5e-4],
    ['Runge–Kutta 4', 4, 1e-8],
  ])('%s converges at order %i', (_name, _order, tolerance) => {
    const byName = new Map(oscillatorIntegrators().map((i) => [i.name, i]));
    const integrator = byName.get(_name as string)!;
    const y = Float64Array.from([1, 0]);
    integrate(integrator, system.derivative, y, 0, 1e-3, 1000);
    const [x] = harmonicExact(OMEGA, 1, 0, 1);
    expect(Math.abs(y[0]! - x)).toBeLessThan(tolerance);
  });

  it('halving dt reduces RK4 error by roughly 2^4', () => {
    const errorAt = (dt: number) => {
      const y = Float64Array.from([1, 0]);
      const steps = Math.round(1 / dt);
      integrate(rk4(2), system.derivative, y, 0, dt, steps);
      return Math.abs(y[0]! - harmonicExact(OMEGA, 1, 0, 1)[0]);
    };
    const ratio = errorAt(0.02) / errorAt(0.01);
    expect(ratio).toBeGreaterThan(8);
    expect(ratio).toBeLessThan(32);
  });
});

describe('energy behaviour', () => {
  const system = harmonicOscillator({ omega: OMEGA, zeta: 0, drive: 0, driveOmega: 0, mass: 1 });

  /** Relative energy error after integrating for `steps` steps. */
  const drift = (integrator: Integrator, dt: number, steps: number) => {
    const y = Float64Array.from([1, 0]);
    const e0 = system.energy(y);
    integrate(integrator, system.derivative, y, 0, dt, steps);
    return Math.abs(system.energy(y) - e0) / e0;
  };

  it('explicit Euler gains energy without bound', () => {
    expect(drift(euler(2), 0.01, 20_000)).toBeGreaterThan(1);
  });

  it('symplectic methods keep energy bounded over long runs', () => {
    const verlet = asIntegrator(velocityVerlet(1), 1, system.acceleration);
    const semi = asIntegrator(semiImplicitEuler(1), 1, system.acceleration);
    expect(drift(verlet, 0.01, 200_000)).toBeLessThan(1e-3);
    expect(drift(semi, 0.01, 200_000)).toBeLessThan(5e-2);
  });

  it('velocity Verlet drift does not grow with run length', () => {
    const verlet = () => asIntegrator(velocityVerlet(1), 1, system.acceleration);
    const short = drift(verlet(), 0.01, 10_000);
    const long = drift(verlet(), 0.01, 400_000);
    expect(long).toBeLessThan(Math.max(short, 1e-12) * 10);
  });
});

describe('toFirstOrder', () => {
  it('reproduces the system derivative', () => {
    const system = harmonicOscillator({ omega: OMEGA, zeta: 0, drive: 0, driveOmega: 0, mass: 1 });
    const wrapped = toFirstOrder(system.acceleration, 1);

    const y = Float64Array.from([0.3, -0.7]);
    const a = new Float64Array(2);
    const b = new Float64Array(2);
    system.derivative(0, y, a);
    wrapped(0, y, b);

    expect([...b]).toEqual([...a]);
  });
});

describe('double pendulum', () => {
  const system = doublePendulum({ m1: 1, m2: 1, l1: 1, l2: 1, gravity: 9.80665 });

  it('conserves energy under RK4 with a small step', () => {
    const y = Float64Array.from([Math.PI / 2, Math.PI / 2, 0, 0]);
    const e0 = system.energy(y);
    integrate(rk4(4), system.derivative, y, 0, 1e-4, 100_000);
    expect(Math.abs(system.energy(y) - e0)).toBeLessThan(1e-6);
  });

  it('is sensitive to initial conditions', () => {
    const epsilon = 1e-9;
    const a = Float64Array.from([Math.PI / 2, Math.PI / 2, 0, 0]);
    const b = Float64Array.from([Math.PI / 2 + epsilon, Math.PI / 2, 0, 0]);
    const stepA = rk4(4);
    const stepB = rk4(4);

    const dt = 1e-4;
    let maxDistance = 0;
    for (let i = 0; i < 250_000; i++) {
      stepA.step(i * dt, a, dt, system.derivative);
      stepB.step(i * dt, b, dt, system.derivative);
      maxDistance = Math.max(
        maxDistance,
        Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!, a[3]! - b[3]!),
      );
    }

    // Measured growth rate is λ ≈ 0.77/s, so 25 s amplifies the perturbation by ~1e9.
    expect(maxDistance / epsilon).toBeGreaterThan(1e6);
  });

  it('stays at rest at the stable equilibrium', () => {
    const y = Float64Array.from([0, 0, 0, 0]);
    integrate(rk4(4), system.derivative, y, 0, 1e-3, 1000);
    for (const component of y) expect(Math.abs(component)).toBeLessThan(1e-12);
  });
});

describe('n-body', () => {
  const G = 1;
  const bodies = [
    { mass: 1000, x: 0, y: 0, vx: 0, vy: 0 },
    { mass: 1e-6, x: 10, y: 0, vx: 0, vy: circularSpeed(G, 1000, 10) },
  ];
  const system = nBody({ bodies, G, softening: 0 });

  it('keeps a test mass on a circular orbit', () => {
    const y = packState(bodies);
    const verlet = asIntegrator(velocityVerlet(system.dof), system.dof, system.acceleration);
    const period = (2 * Math.PI * 10) / circularSpeed(G, 1000, 10);

    const dt = period / 20_000;
    for (let i = 0; i < 20_000; i++) {
      verlet.step(i * dt, y, dt, system.derivative);
      const r = Math.hypot(y[2]! - y[0]!, y[3]! - y[1]!);
      expect(r).toBeGreaterThan(9.9);
      expect(r).toBeLessThan(10.1);
    }
  });

  it('conserves total energy and momentum', () => {
    const y = packState(bodies);
    const e0 = system.energy(y);
    const verlet = asIntegrator(velocityVerlet(system.dof), system.dof, system.acceleration);
    integrate(verlet, system.derivative, y, 0, 1e-3, 50_000);

    expect(Math.abs((system.energy(y) - e0) / e0)).toBeLessThan(1e-6);

    const px = 1000 * y[4]! + 1e-6 * y[6]!;
    const py = 1000 * y[5]! + 1e-6 * y[7]!;
    const p0 = 1e-6 * circularSpeed(G, 1000, 10);
    expect(Math.abs(px)).toBeLessThan(1e-9);
    expect(Math.abs(py - p0)).toBeLessThan(1e-9);
  });
});
