import type { MechanicalSystem } from '../system';

export interface OscillatorParams {
  /** Natural angular frequency ω₀. */
  omega: number;
  /** Damping ratio ζ: 0 undamped, <1 underdamped, 1 critical, >1 overdamped. */
  zeta: number;
  /** Driving amplitude (per unit mass). */
  drive: number;
  /** Driving angular frequency Ω. */
  driveOmega: number;
  mass: number;
}

export const defaultOscillator: OscillatorParams = {
  omega: 2 * Math.PI,
  zeta: 0,
  drive: 0,
  driveOmega: 2 * Math.PI,
  mass: 1,
};

/** State is `[x, v]`. */
export function harmonicOscillator(params: OscillatorParams): MechanicalSystem {
  const { omega, zeta, drive, driveOmega, mass } = params;

  return {
    name: 'Driven damped harmonic oscillator',
    dim: 2,
    dof: 1,
    labels: ['x', 'v'],

    derivative(_t, y, out) {
      out[0] = y[1]!;
      out[1] = -omega * omega * y[0]! - 2 * zeta * omega * y[1]! + drive * Math.cos(driveOmega * _t);
    },

    // Damping is velocity-dependent, so this is only the conservative part — symplectic
    // integrators are meaningful for this system only when zeta = 0 and drive = 0.
    acceleration(t, q, out) {
      out[0] = -omega * omega * q[0]! + drive * Math.cos(driveOmega * t);
    },

    energy(y) {
      return 0.5 * mass * (y[1]! * y[1]! + omega * omega * y[0]! * y[0]!);
    },
  };
}

/** Closed-form solution of the undamped, undriven oscillator, used to verify integrators. */
export function harmonicExact(omega: number, x0: number, v0: number, t: number): [number, number] {
  return [x0 * Math.cos(omega * t) + (v0 / omega) * Math.sin(omega * t),
    -x0 * omega * Math.sin(omega * t) + v0 * Math.cos(omega * t)];
}
