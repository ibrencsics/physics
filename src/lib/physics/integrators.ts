/**
 * ODE integrators.
 *
 * Every integrator mutates its state buffer in place and allocates all scratch space up
 * front, so stepping inside a `requestAnimationFrame` loop produces no garbage.
 */

export type State = Float64Array;

/** Writes dy/dt at (t, y) into `out`. Must not modify `y`. */
export type Derivative = (t: number, y: Readonly<State>, out: State) => void;

/** Writes the acceleration at (t, q) into `out`. Velocity-independent forces only. */
export type Acceleration = (t: number, q: Readonly<State>, out: State) => void;

export interface Integrator {
  readonly name: string;
  /** True if the method conserves a modified Hamiltonian — i.e. no secular energy drift. */
  readonly symplectic: boolean;
  /** Advances `y` from `t` to `t + dt` in place. */
  step(t: number, y: State, dt: number, f: Derivative): void;
}

export interface MechanicalIntegrator {
  readonly name: string;
  readonly symplectic: boolean;
  /** Advances position `q` and velocity `v` from `t` to `t + dt` in place. */
  step(t: number, q: State, v: State, dt: number, a: Acceleration): void;
}

// --- General first-order methods -------------------------------------------------

/** Explicit (forward) Euler. First order; included mainly as a cautionary baseline. */
export function euler(dim: number): Integrator {
  const k = new Float64Array(dim);
  return {
    name: 'Explicit Euler',
    symplectic: false,
    step(t, y, dt, f) {
      f(t, y, k);
      for (let i = 0; i < dim; i++) y[i]! += dt * k[i]!;
    },
  };
}

/** Explicit midpoint (RK2). Second order. */
export function midpoint(dim: number): Integrator {
  const k1 = new Float64Array(dim);
  const k2 = new Float64Array(dim);
  const tmp = new Float64Array(dim);
  return {
    name: 'Midpoint (RK2)',
    symplectic: false,
    step(t, y, dt, f) {
      f(t, y, k1);
      for (let i = 0; i < dim; i++) tmp[i] = y[i]! + 0.5 * dt * k1[i]!;
      f(t + 0.5 * dt, tmp, k2);
      for (let i = 0; i < dim; i++) y[i]! += dt * k2[i]!;
    },
  };
}

/** Classical fourth-order Runge–Kutta. The default workhorse. */
export function rk4(dim: number): Integrator {
  const k1 = new Float64Array(dim);
  const k2 = new Float64Array(dim);
  const k3 = new Float64Array(dim);
  const k4 = new Float64Array(dim);
  const tmp = new Float64Array(dim);
  return {
    name: 'Runge–Kutta 4',
    symplectic: false,
    step(t, y, dt, f) {
      const h = 0.5 * dt;
      f(t, y, k1);
      for (let i = 0; i < dim; i++) tmp[i] = y[i]! + h * k1[i]!;
      f(t + h, tmp, k2);
      for (let i = 0; i < dim; i++) tmp[i] = y[i]! + h * k2[i]!;
      f(t + h, tmp, k3);
      for (let i = 0; i < dim; i++) tmp[i] = y[i]! + dt * k3[i]!;
      f(t + dt, tmp, k4);
      for (let i = 0; i < dim; i++) {
        y[i]! += (dt / 6) * (k1[i]! + 2 * k2[i]! + 2 * k3[i]! + k4[i]!);
      }
    },
  };
}

// --- Mechanical (second-order) methods -------------------------------------------

/**
 * Semi-implicit (symplectic) Euler: update velocity first, then use the *new* velocity
 * for the position. One extra character of code than explicit Euler, qualitatively
 * better long-term behaviour.
 */
export function semiImplicitEuler(dim: number): MechanicalIntegrator {
  const acc = new Float64Array(dim);
  return {
    name: 'Semi-implicit Euler',
    symplectic: true,
    step(t, q, v, dt, a) {
      a(t, q, acc);
      for (let i = 0; i < dim; i++) {
        v[i]! += dt * acc[i]!;
        q[i]! += dt * v[i]!;
      }
    },
  };
}

/** Velocity Verlet. Second order, symplectic, time-reversible — the standard for orbits. */
export function velocityVerlet(dim: number): MechanicalIntegrator {
  const acc = new Float64Array(dim);
  const accNext = new Float64Array(dim);
  return {
    name: 'Velocity Verlet',
    symplectic: true,
    step(t, q, v, dt, a) {
      a(t, q, acc);
      for (let i = 0; i < dim; i++) q[i]! += dt * v[i]! + 0.5 * dt * dt * acc[i]!;
      a(t + dt, q, accNext);
      for (let i = 0; i < dim; i++) v[i]! += 0.5 * dt * (acc[i]! + accNext[i]!);
    },
  };
}

// --- Adapters ---------------------------------------------------------------------

/**
 * Views a mechanical system as a first-order ODE with state `[q..., v...]`, so that the
 * general integrators can be compared head-to-head against the symplectic ones.
 */
export function toFirstOrder(a: Acceleration, dim: number): Derivative {
  const q = new Float64Array(dim);
  const acc = new Float64Array(dim);
  return (t, y, out) => {
    for (let i = 0; i < dim; i++) q[i] = y[i]!;
    a(t, q, acc);
    for (let i = 0; i < dim; i++) {
      out[i] = y[dim + i]!;
      out[dim + i] = acc[i]!;
    }
  };
}

/** Wraps a `MechanicalIntegrator` so it can be driven through the `Integrator` interface. */
export function asIntegrator(inner: MechanicalIntegrator, dim: number, a: Acceleration): Integrator {
  const q = new Float64Array(dim);
  const v = new Float64Array(dim);
  return {
    name: inner.name,
    symplectic: inner.symplectic,
    step(t, y, dt) {
      for (let i = 0; i < dim; i++) {
        q[i] = y[i]!;
        v[i] = y[dim + i]!;
      }
      inner.step(t, q, v, dt, a);
      for (let i = 0; i < dim; i++) {
        y[i] = q[i]!;
        y[dim + i] = v[i]!;
      }
    },
  };
}

/** Runs `steps` fixed steps, returning the final time. Primarily for tests and offline data. */
export function integrate(
  integrator: Integrator,
  f: Derivative,
  y: State,
  t0: number,
  dt: number,
  steps: number,
): number {
  let t = t0;
  for (let i = 0; i < steps; i++) {
    integrator.step(t, y, dt, f);
    t += dt;
  }
  return t;
}
