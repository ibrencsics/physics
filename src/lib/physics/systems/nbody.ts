import type { MechanicalSystem } from '../system';

export interface Body {
  mass: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  label?: string;
  color?: string;
}

export interface NBodyParams {
  bodies: Body[];
  /** Gravitational constant, in whatever unit system the note uses. */
  G: number;
  /** Plummer softening length, which keeps close encounters from blowing up. */
  softening: number;
}

/**
 * State is `[x₀, y₀, x₁, y₁, …, vx₀, vy₀, vx₁, vy₁, …]` — positions first, then velocities,
 * so it plugs straight into the symplectic integrators.
 */
export function nBody(params: NBodyParams): MechanicalSystem {
  const { bodies, G, softening } = params;
  const n = bodies.length;
  const dof = 2 * n;
  const masses = Float64Array.from(bodies, (b) => b.mass);
  const eps2 = softening * softening;

  const acceleration = (_t: number, q: Readonly<Float64Array>, out: Float64Array) => {
    out.fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = q[2 * j]! - q[2 * i]!;
        const dy = q[2 * j + 1]! - q[2 * i + 1]!;
        const r2 = dx * dx + dy * dy + eps2;
        const invR3 = 1 / (r2 * Math.sqrt(r2));
        const fx = G * dx * invR3;
        const fy = G * dy * invR3;
        out[2 * i]! += fx * masses[j]!;
        out[2 * i + 1]! += fy * masses[j]!;
        out[2 * j]! -= fx * masses[i]!;
        out[2 * j + 1]! -= fy * masses[i]!;
      }
    }
  };

  const scratchQ = new Float64Array(dof);
  const scratchA = new Float64Array(dof);

  return {
    name: `${n}-body gravity`,
    dim: 2 * dof,
    dof,
    labels: bodies.flatMap((_, i) => [`x${i}`, `y${i}`]),

    acceleration,

    derivative(t, y, out) {
      for (let i = 0; i < dof; i++) scratchQ[i] = y[i]!;
      acceleration(t, scratchQ, scratchA);
      for (let i = 0; i < dof; i++) {
        out[i] = y[dof + i]!;
        out[dof + i] = scratchA[i]!;
      }
    },

    energy(y) {
      let kinetic = 0;
      for (let i = 0; i < n; i++) {
        const vx = y[dof + 2 * i]!;
        const vy = y[dof + 2 * i + 1]!;
        kinetic += 0.5 * masses[i]! * (vx * vx + vy * vy);
      }

      let potential = 0;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const dx = y[2 * j]! - y[2 * i]!;
          const dy = y[2 * j + 1]! - y[2 * i + 1]!;
          potential -= (G * masses[i]! * masses[j]!) / Math.sqrt(dx * dx + dy * dy + eps2);
        }
      }

      return kinetic + potential;
    },
  };
}

export function packState(bodies: Body[]): Float64Array {
  const n = bodies.length;
  const state = new Float64Array(4 * n);
  bodies.forEach((b, i) => {
    state[2 * i] = b.x;
    state[2 * i + 1] = b.y;
    state[2 * n + 2 * i] = b.vx;
    state[2 * n + 2 * i + 1] = b.vy;
  });
  return state;
}

/** Circular orbit speed for a test mass at radius `r` around a central mass `M`. */
export const circularSpeed = (G: number, M: number, r: number) => Math.sqrt((G * M) / r);

/** Shifts into the centre-of-momentum frame so the system does not drift off screen. */
export function removeDrift(bodies: Body[]): Body[] {
  const total = bodies.reduce((sum, b) => sum + b.mass, 0);
  const px = bodies.reduce((sum, b) => sum + b.mass * b.vx, 0) / total;
  const py = bodies.reduce((sum, b) => sum + b.mass * b.vy, 0) / total;
  return bodies.map((b) => ({ ...b, vx: b.vx - px, vy: b.vy - py }));
}
