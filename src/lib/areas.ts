export interface Area {
  slug: string;
  label: string;
  blurb: string;
  accent: string;
}

/** Top-level note folders. Order here is the order shown in the sidebar and on the home page. */
export const AREAS: Area[] = [
  {
    slug: 'mechanics',
    label: 'Classical Mechanics',
    blurb: 'Newtonian, Lagrangian and Hamiltonian dynamics; oscillators, orbits, chaos.',
    accent: '#2563eb',
  },
  {
    slug: 'electromagnetism',
    label: 'Electromagnetism',
    blurb: 'Fields, potentials, Maxwell’s equations, waves and radiation.',
    accent: '#d97706',
  },
  {
    slug: 'quantum',
    label: 'Quantum Mechanics',
    blurb: 'State vectors, operators, the Schrödinger equation, spin.',
    accent: '#7c3aed',
  },
  {
    slug: 'thermodynamics',
    label: 'Thermodynamics & Statistical Physics',
    blurb: 'Entropy, ensembles, phase transitions, kinetic theory.',
    accent: '#dc2626',
  },
  {
    slug: 'relativity',
    label: 'Relativity',
    blurb: 'Special and general relativity, spacetime geometry.',
    accent: '#0891b2',
  },
  {
    slug: 'analysis',
    label: 'Analysis',
    blurb: 'Calculus, series, transforms, differential equations.',
    accent: '#059669',
  },
  {
    slug: 'linear-algebra',
    label: 'Linear Algebra',
    blurb: 'Vector spaces, eigenproblems, decompositions.',
    accent: '#4f46e5',
  },
  {
    // The folder is `tensorAlgebra`; glob() lowercases entry IDs, so the key has no capital.
    slug: 'tensoralgebra',
    label: 'Tensor Algebra',
    blurb: 'Index notation, transformation rules, metrics and curvature.',
    accent: '#0d9488',
  },
  {
    slug: 'probability',
    label: 'Probability & Statistics',
    blurb: 'Distributions, stochastic processes, inference.',
    accent: '#be185d',
  },
  {
    slug: 'numerics',
    label: 'Numerical Methods',
    blurb: 'Integrators, root finding, spectral methods, error analysis.',
    accent: '#65a30d',
  },
];

const BY_SLUG = new Map(AREAS.map((a) => [a.slug, a]));

/** Falls back to a generated area so a new folder never breaks the build. */
export function getArea(slug: string): Area {
  return (
    BY_SLUG.get(slug) ?? {
      slug,
      label: slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      blurb: '',
      accent: '#6b7280',
    }
  );
}

export function areaRank(slug: string): number {
  const i = AREAS.findIndex((a) => a.slug === slug);
  return i === -1 ? AREAS.length : i;
}
