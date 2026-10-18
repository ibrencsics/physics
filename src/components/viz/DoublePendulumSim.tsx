import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { rk4 } from '../../lib/physics/integrators';
import {
  bobPositions,
  doublePendulum,
  type DoublePendulumParams,
} from '../../lib/physics/systems/double-pendulum';
import { G_EARTH } from '../../lib/physics/systems/pendulum';
import { PALETTE } from '../../lib/viz/palette';
import { bool, num, useParams } from '../../lib/viz/params';
import { readTheme } from '../../lib/viz/theme';
import { useAnimationFrame } from '../../lib/viz/useAnimationFrame';
import { useCanvas2D } from '../../lib/viz/useCanvas2D';
import Controls from './Controls';
import Figure from './Figure';

const SCHEMA = {
  theta1: num('θ₁ initial', 120, -180, 180, 1, { unit: '°' }),
  theta2: num('θ₂ initial', 120, -180, 180, 1, { unit: '°' }),
  m1: num('m₁', 1, 0.2, 5, 0.1, { unit: 'kg' }),
  m2: num('m₂', 1, 0.2, 5, 0.1, { unit: 'kg' }),
  l1: num('ℓ₁', 1, 0.3, 1.5, 0.05, { unit: 'm' }),
  l2: num('ℓ₂', 1, 0.3, 1.5, 0.05, { unit: 'm' }),
  speed: num('Time scale', 1, 0.1, 3, 0.1, { unit: '×' }),
  ghost: bool('Show perturbed twin', true),
  trail: bool('Trace second bob', true),
};

/** Fixed physics timestep, decoupled from the display refresh rate. */
const SUB_DT = 1 / 2000;
const MAX_TRAIL = 1500;

const initialState = (theta1: number, theta2: number) =>
  Float64Array.from([(theta1 * Math.PI) / 180, (theta2 * Math.PI) / 180, 0, 0]);

export default function DoublePendulumSim() {
  const params = useParams(SCHEMA);
  const { containerRef, canvasRef, size } = useCanvas2D(16 / 10);
  const { theta1, theta2, m1, m2, l1, l2, speed, ghost, trail } = params.values;

  const config = useMemo<DoublePendulumParams>(
    () => ({ m1, m2, l1, l2, gravity: G_EARTH }),
    [m1, m2, l1, l2],
  );
  const system = useMemo(() => doublePendulum(config), [config]);
  const stepper = useMemo(() => rk4(4), []);
  const ghostStepper = useMemo(() => rk4(4), []);

  const stateRef = useRef(initialState(theta1, theta2));
  const ghostRef = useRef(initialState(theta1 + 1e-4, theta2));
  const trailRef = useRef<number[]>([]);
  const simTimeRef = useRef(0);
  const energy0Ref = useRef(system.energy(stateRef.current));
  const [readout, setReadout] = useState({ t: 0, drift: 0, separation: 0 });

  const reset = useCallback(() => {
    stateRef.current = initialState(theta1, theta2);
    ghostRef.current = initialState(theta1 + 1e-4, theta2);
    trailRef.current = [];
    simTimeRef.current = 0;
    energy0Ref.current = system.energy(stateRef.current);
  }, [theta1, theta2, system]);

  // Changing initial angles or geometry restarts the run — mid-flight changes would make
  // the energy readout meaningless.
  useEffect(reset, [reset]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || size.width === 0) return;

    const theme = readTheme(canvas);
    const { width, height } = size;
    ctx.clearRect(0, 0, width, height);

    const reach = l1 + l2;
    const scale = (Math.min(width, height) * 0.42) / reach;
    const ox = width / 2;
    const oy = height * 0.42;
    const toScreen = (x: number, y: number): [number, number] => [ox + x * scale, oy - y * scale];

    if (trail && trailRef.current.length > 2) {
      ctx.beginPath();
      const pts = trailRef.current;
      for (let i = 0; i < pts.length; i += 2) {
        const [px, py] = toScreen(pts[i]!, pts[i + 1]!);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = PALETTE[1];
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    const drawPendulum = (state: Float64Array, color: string, alpha: number) => {
      const [x1, y1, x2, y2] = bobPositions(config, state);
      const [sx0, sy0] = toScreen(0, 0);
      const [sx1, sy1] = toScreen(x1, y1);
      const [sx2, sy2] = toScreen(x2, y2);

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx0, sy0);
      ctx.lineTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(sx1, sy1, 4 + 2 * Math.cbrt(m1), 0, 2 * Math.PI);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx2, sy2, 4 + 2 * Math.cbrt(m2), 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = 1;
    };

    if (ghost) drawPendulum(ghostRef.current, theme.muted, 0.45);
    drawPendulum(stateRef.current, theme.accent, 1);

    const [px, py] = toScreen(0, 0);
    ctx.fillStyle = theme.border;
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, 2 * Math.PI);
    ctx.fill();
  }, [canvasRef, size, config, l1, l2, m1, m2, ghost, trail]);

  const frameRef = useRef(0);

  const animation = useAnimationFrame(
    (dt) => {
      const steps = Math.min(Math.round((dt * speed) / SUB_DT), 4000);
      const state = stateRef.current;
      const ghostState = ghostRef.current;

      for (let i = 0; i < steps; i++) {
        stepper.step(simTimeRef.current, state, SUB_DT, system.derivative);
        if (ghost) ghostStepper.step(simTimeRef.current, ghostState, SUB_DT, system.derivative);
        simTimeRef.current += SUB_DT;
      }

      if (trail && steps > 0) {
        const [, , x2, y2] = bobPositions(config, state);
        trailRef.current.push(x2, y2);
        if (trailRef.current.length > MAX_TRAIL * 2) trailRef.current.splice(0, 2);
      }

      draw();

      // Throttle React updates — the canvas runs at 60 fps, the text does not need to.
      if (++frameRef.current % 6 === 0) {
        const e = system.energy(state);
        const scale = Math.max(Math.abs(energy0Ref.current), (m1 + m2) * G_EARTH * l1);
        setReadout({
          t: simTimeRef.current,
          drift: Math.abs(e - energy0Ref.current) / scale,
          separation: Math.hypot(
            state[0]! - ghostState[0]!,
            state[1]! - ghostState[1]!,
            state[2]! - ghostState[2]!,
            state[3]! - ghostState[3]!,
          ),
        });
      }
    },
    { viewportRef: containerRef },
  );

  useEffect(draw, [draw]);

  return (
    <Figure
      title="Double pendulum"
      controls={<Controls params={params} animation={animation} onReset={reset} />}
      caption={
        <>
          The grey twin starts from an angle differing by just 10⁻⁴ rad. It tracks the blue
          pendulum for a few seconds, then diverges completely — this is deterministic chaos,
          not numerical noise. Energy drift stays near machine precision, which is how you can
          tell the two apart.
        </>
      }
    >
      <div ref={containerRef}>
        <canvas ref={canvasRef} className="sim-canvas" />
        <p className="sim-readout">
          <span>t = {readout.t.toFixed(2)} s</span>
          <span>|ΔE|/E = {readout.drift.toExponential(2)}</span>
          {ghost && <span>twin separation = {readout.separation.toExponential(2)} rad</span>}
        </p>
      </div>
    </Figure>
  );
}
