import type { Acceleration, Derivative, State } from './integrators';

/** A first-order ODE together with the conserved quantity used to judge an integrator. */
export interface ODESystem {
  readonly name: string;
  /** Length of the state vector. */
  readonly dim: number;
  readonly derivative: Derivative;
  /** Labels for each state component, for plot legends. */
  readonly labels: readonly string[];
  energy(y: Readonly<State>): number;
}

/**
 * A system whose state splits into positions and velocities, so symplectic integrators
 * apply. `dim` is the full state length; `dof` is the number of position coordinates.
 */
export interface MechanicalSystem extends ODESystem {
  readonly dof: number;
  readonly acceleration: Acceleration;
}
