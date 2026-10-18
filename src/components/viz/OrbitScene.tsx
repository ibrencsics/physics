import { useFrame } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

import { velocityVerlet } from '../../lib/physics/integrators';
import { circularSpeed, nBody, packState, type Body } from '../../lib/physics/systems/nbody';
import { PALETTE } from '../../lib/viz/palette';
import { num, useParams } from '../../lib/viz/params';
import Controls from './Controls';
import Figure from './Figure';
import Scene3D from './Scene3D';

const G = 1;
const STAR_MASS = 1200;
const R0 = 6;
const MAX_TRAIL = 4000;
const SUB_DT = 1 / 400;

const SCHEMA = {
  speedFactor: num('Launch speed', 1, 0.45, 1.39, 0.01, {
    format: (v) => `${v.toFixed(2)} v_circ`,
  }),
  inclination: num('Orbit tilt', 20, 0, 60, 1, { unit: '°' }),
  timeScale: num('Time scale', 1, 0.1, 4, 0.1, { unit: '×' }),
};

function makeBodies(speedFactor: number): Body[] {
  const v = circularSpeed(G, STAR_MASS, R0) * speedFactor;
  return [
    { mass: STAR_MASS, x: 0, y: 0, vx: 0, vy: 0 },
    { mass: 1e-4, x: R0, y: 0, vx: 0, vy: v },
  ];
}

interface SystemProps {
  speedFactor: number;
  inclination: number;
  timeScale: number;
  onSample: (sample: { r: number; energyDrift: number }) => void;
  resetKey: number;
}

function OrbitingBodies({
  speedFactor,
  inclination,
  timeScale,
  onSample,
  resetKey,
}: SystemProps) {
  const planetRef = useRef<THREE.Mesh>(null);
  const starRef = useRef<THREE.Mesh>(null);
  const frameRef = useRef(0);

  const { system, state, integrator, energy0 } = useMemo(() => {
    const bodies = makeBodies(speedFactor);
    const sys = nBody({ bodies, G, softening: 0.05 });
    const s = packState(bodies);
    return {
      system: sys,
      state: s,
      integrator: velocityVerlet(sys.dof),
      energy0: sys.energy(s),
    };
  }, [speedFactor, resetKey]);

  const tilt = (inclination * Math.PI) / 180;

  // The solver is planar; inclination only rotates that plane about the x-axis for display.
  const lift = (x: number, y: number): [number, number, number] => [
    x,
    y * Math.sin(tilt),
    y * Math.cos(tilt),
  ];

  const trail = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(MAX_TRAIL * 3), 3),
    );
    geometry.setDrawRange(0, 0);
    const line = new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({ color: PALETTE[0], transparent: true, opacity: 0.6 }),
    );
    // The trail grows every frame; skip culling rather than rebuilding a bounding sphere.
    line.frustumCulled = false;
    return line;
  }, []);

  const countRef = useRef(0);
  useEffect(() => {
    countRef.current = 0;
    trail.geometry.setDrawRange(0, 0);
  }, [trail, speedFactor, inclination, resetKey]);

  useEffect(() => () => {
    trail.geometry.dispose();
    (trail.material as THREE.Material).dispose();
  }, [trail]);

  useFrame((_, delta) => {
    const steps = Math.min(Math.round((Math.min(delta, 0.05) * timeScale) / SUB_DT), 600);
    const q = state.subarray(0, system.dof);
    const v = state.subarray(system.dof);

    for (let i = 0; i < steps; i++) {
      integrator.step(0, q, v, SUB_DT, system.acceleration);
    }

    // Planar coordinates lifted into 3D by rotating the orbital plane about the x-axis.
    const [x, y, z] = lift(state[2]!, state[3]!);
    const [sx, sy, sz] = lift(state[0]!, state[1]!);

    planetRef.current?.position.set(x, y, z);
    starRef.current?.position.set(sx, sy, sz);

    const positions = trail.geometry.getAttribute('position') as THREE.BufferAttribute;
    const array = positions.array as Float32Array;
    if (countRef.current < MAX_TRAIL) {
      const i = countRef.current * 3;
      array[i] = x;
      array[i + 1] = y;
      array[i + 2] = z;
      countRef.current++;
      trail.geometry.setDrawRange(0, countRef.current);
    } else {
      array.copyWithin(0, 3);
      const i = (MAX_TRAIL - 1) * 3;
      array[i] = x;
      array[i + 1] = y;
      array[i + 2] = z;
    }
    positions.needsUpdate = true;

    if (++frameRef.current % 10 === 0) {
      onSample({
        r: Math.hypot(state[2]! - state[0]!, state[3]! - state[1]!),
        energyDrift: Math.abs((system.energy(state) - energy0) / energy0),
      });
    }
  });

  return (
    <>
      <mesh ref={starRef}>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshStandardMaterial color="#e6a817" emissive="#b47400" emissiveIntensity={0.7} />
      </mesh>
      <pointLight position={[0, 0, 0]} intensity={30} distance={60} color="#ffd9a0" />
      <mesh ref={planetRef}>
        <sphereGeometry args={[0.22, 24, 24]} />
        <meshStandardMaterial color={PALETTE[0]} />
      </mesh>
      <primitive object={trail} />
    </>
  );
}

export default function OrbitScene() {
  const params = useParams(SCHEMA);
  const { speedFactor, inclination, timeScale } = params.values;
  const [resetKey, setResetKey] = useState(0);
  const [sample, setSample] = useState({ r: R0, energyDrift: 0 });

  const onSample = useCallback(setSample, []);
  const reset = useCallback(() => setResetKey((k) => k + 1), []);

  const classification =
    speedFactor < 0.99 ? 'ellipse (inside circular)' :
    speedFactor < 1.01 ? 'circle' :
    speedFactor < Math.SQRT2 - 0.01 ? 'ellipse (outside circular)' :
    'escape';

  return (
    <Figure
      title="Two-body orbit"
      controls={<Controls params={params} onReset={reset} />}
      caption={
        <>
          A test mass launched tangentially from radius r₀. At exactly the circular speed the
          orbit closes on itself; below it the launch point becomes apoapsis, above it periapsis.
          At √2 × v_circ the kinetic energy equals the depth of the potential well, the total
          energy reaches zero, and the orbit opens into an escape trajectory. Drag to rotate.
        </>
      }
    >
      <Scene3D camera={[0, 9, 14]} height={420} showAxes={false}>
        <OrbitingBodies
          speedFactor={speedFactor}
          inclination={inclination}
          timeScale={timeScale}
          onSample={onSample}
          resetKey={resetKey}
        />
      </Scene3D>
      <p className="sim-readout">
        <span>r = {sample.r.toFixed(2)}</span>
        <span>|ΔE|/E = {sample.energyDrift.toExponential(2)}</span>
        <span>{classification}</span>
      </p>
    </Figure>
  );
}
