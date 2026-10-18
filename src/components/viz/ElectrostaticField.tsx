import { useCallback, useEffect, useMemo, useRef } from 'react';

import { divergingColor } from '../../lib/viz/palette';
import { bool, choice, num, useParams } from '../../lib/viz/params';
import { readTheme } from '../../lib/viz/theme';
import { useCanvas2D } from '../../lib/viz/useCanvas2D';
import Controls from './Controls';
import Figure from './Figure';

interface Charge {
  x: number;
  y: number;
  q: number;
}

const PRESETS: Record<string, Charge[]> = {
  dipole: [
    { x: -0.45, y: 0, q: 1 },
    { x: 0.45, y: 0, q: -1 },
  ],
  like: [
    { x: -0.45, y: 0, q: 1 },
    { x: 0.45, y: 0, q: 1 },
  ],
  quadrupole: [
    { x: -0.45, y: -0.4, q: 1 },
    { x: 0.45, y: -0.4, q: -1 },
    { x: -0.45, y: 0.4, q: -1 },
    { x: 0.45, y: 0.4, q: 1 },
  ],
  triangle: [
    { x: 0, y: 0.5, q: 2 },
    { x: -0.5, y: -0.35, q: -1 },
    { x: 0.5, y: -0.35, q: -1 },
  ],
};

const SCHEMA = {
  preset: choice('Configuration', 'dipole', [
    { value: 'dipole', label: 'Dipole (+ −)' },
    { value: 'like', label: 'Like charges (+ +)' },
    { value: 'quadrupole', label: 'Quadrupole' },
    { value: 'triangle', label: 'One + two −' },
  ]),
  lines: num('Field lines per charge', 16, 4, 40, 2),
  showPotential: bool('Potential heatmap', true),
  showField: bool('Field lines', true),
  showVectors: bool('Direction arrows', false),
};

/** Softening radius: keeps 1/r² finite at the charge locations. */
const SOFT = 0.04;
const WORLD = 1.25;

function potentialAt(charges: Charge[], x: number, y: number): number {
  let v = 0;
  for (const c of charges) {
    v += c.q / Math.sqrt((x - c.x) ** 2 + (y - c.y) ** 2 + SOFT * SOFT);
  }
  return v;
}

function fieldAt(charges: Charge[], x: number, y: number): [number, number] {
  let ex = 0;
  let ey = 0;
  for (const c of charges) {
    const dx = x - c.x;
    const dy = y - c.y;
    const r2 = dx * dx + dy * dy + SOFT * SOFT;
    const inv = c.q / (r2 * Math.sqrt(r2));
    ex += dx * inv;
    ey += dy * inv;
  }
  return [ex, ey];
}

export default function ElectrostaticField() {
  const params = useParams(SCHEMA);
  const { preset, lines, showPotential, showField, showVectors } = params.values;
  const { containerRef, canvasRef, size } = useCanvas2D(3 / 2);

  const chargesRef = useRef<Charge[]>(PRESETS.dipole!.map((c) => ({ ...c })));
  const draggingRef = useRef<number | null>(null);

  useEffect(() => {
    chargesRef.current = PRESETS[preset]!.map((c) => ({ ...c }));
  }, [preset]);

  const toWorld = useCallback(
    (px: number, py: number): [number, number] => {
      const scale = Math.min(size.width, size.height) / (2 * WORLD);
      return [(px - size.width / 2) / scale, -(py - size.height / 2) / scale];
    },
    [size],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || size.width === 0) return;

    const theme = readTheme(canvas);
    const { width, height } = size;
    const charges = chargesRef.current;
    const scale = Math.min(width, height) / (2 * WORLD);
    const toScreen = (x: number, y: number): [number, number] => [
      width / 2 + x * scale,
      height / 2 - y * scale,
    ];

    ctx.clearRect(0, 0, width, height);

    if (showPotential) {
      const step = 3;
      const cols = Math.ceil(width / step);
      const rows = Math.ceil(height / step);
      const image = ctx.createImageData(cols, rows);

      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const [wx, wy] = toWorld(i * step, j * step);
          // tanh compresses the 1/r divergence into a readable range.
          const t = Math.tanh(potentialAt(charges, wx, wy) / 4);
          const [r, g, b] = divergingColor(t);
          const k = 4 * (j * cols + i);
          image.data[k] = r;
          image.data[k + 1] = g;
          image.data[k + 2] = b;
          image.data[k + 3] = 150;
        }
      }

      const offscreen = document.createElement('canvas');
      offscreen.width = cols;
      offscreen.height = rows;
      offscreen.getContext('2d')!.putImageData(image, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(offscreen, 0, 0, width, height);
    }

    if (showField) {
      ctx.strokeStyle = theme.text;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1;

      for (const charge of charges) {
        if (charge.q === 0) continue;
        const direction = Math.sign(charge.q);
        for (let s = 0; s < lines; s++) {
          const angle = (2 * Math.PI * s) / lines;
          let x = charge.x + SOFT * 1.5 * Math.cos(angle);
          let y = charge.y + SOFT * 1.5 * Math.sin(angle);

          ctx.beginPath();
          ctx.moveTo(...toScreen(x, y));

          for (let step = 0; step < 900; step++) {
            const [ex, ey] = fieldAt(charges, x, y);
            const mag = Math.hypot(ex, ey);
            if (mag < 1e-9) break;
            x += (direction * ex * 0.006) / mag;
            y += (direction * ey * 0.006) / mag;
            if (Math.abs(x) > WORLD * 1.3 || Math.abs(y) > WORLD * 1.3) break;
            // Terminate on arrival at an opposite-sign charge.
            if (
              charges.some(
                (c) => c.q * direction < 0 && Math.hypot(x - c.x, y - c.y) < SOFT * 1.6,
              )
            ) {
              break;
            }
            ctx.lineTo(...toScreen(x, y));
          }
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    if (showVectors) {
      const spacing = 34;
      ctx.strokeStyle = theme.muted;
      ctx.globalAlpha = 0.8;
      for (let py = spacing / 2; py < height; py += spacing) {
        for (let px = spacing / 2; px < width; px += spacing) {
          const [wx, wy] = toWorld(px, py);
          const [ex, ey] = fieldAt(charges, wx, wy);
          const mag = Math.hypot(ex, ey);
          if (mag < 1e-6) continue;
          const len = Math.min(spacing * 0.42, 6 + 10 * Math.log10(1 + mag));
          const ux = (ex / mag) * len;
          const uy = (-ey / mag) * len;
          ctx.beginPath();
          ctx.moveTo(px - ux / 2, py - uy / 2);
          ctx.lineTo(px + ux / 2, py + uy / 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(px + ux / 2, py + uy / 2, 1.6, 0, 2 * Math.PI);
          ctx.fillStyle = theme.muted;
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    for (const charge of charges) {
      const [cx, cy] = toScreen(charge.x, charge.y);
      const radius = 9 + 3 * Math.abs(charge.q);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
      ctx.fillStyle = charge.q > 0 ? '#d7263d' : '#1b65c4';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = theme.bg;
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(charge.q > 0 ? '+' : '−', cx, cy + 0.5);
    }
  }, [canvasRef, size, toWorld, lines, showPotential, showField, showVectors]);

  useEffect(draw, [draw, preset]);

  const pickCharge = useCallback(
    (event: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const [wx, wy] = toWorld(event.clientX - rect.left, event.clientY - rect.top);
      let best = -1;
      let bestDistance = 0.16;
      chargesRef.current.forEach((c, i) => {
        const d = Math.hypot(c.x - wx, c.y - wy);
        if (d < bestDistance) {
          bestDistance = d;
          best = i;
        }
      });
      return { index: best, wx, wy };
    },
    [toWorld],
  );

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const { index } = pickCharge(event);
    if (index === -1) return;
    draggingRef.current = index;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const index = draggingRef.current;
    if (index === null) return;
    const { wx, wy } = pickCharge(event);
    const charge = chargesRef.current[index]!;
    charge.x = Math.max(-WORLD, Math.min(WORLD, wx));
    charge.y = Math.max(-WORLD, Math.min(WORLD, wy));
    draw();
  };

  const onPointerUp = () => {
    draggingRef.current = null;
  };

  const reset = useCallback(() => {
    chargesRef.current = PRESETS.dipole!.map((c) => ({ ...c }));
    draw();
  }, [draw]);

  const readout = useMemo(() => chargesRef.current.length, [preset]);

  return (
    <Figure
      title="Electrostatic field"
      controls={<Controls params={params} onReset={reset} />}
      caption={
        <>
          Drag any charge to move it. Field lines leave positive charges and terminate on
          negative ones; their density is proportional to field strength, which is exactly why
          the inverse-square law makes the line picture consistent in the first place. Note the
          neutral point between two like charges, where the lines never cross.
        </>
      }
    >
      <div ref={containerRef}>
        <canvas
          ref={canvasRef}
          className="sim-canvas"
          style={{ cursor: 'grab' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
        <p className="sim-readout">
          <span>{readout} charges</span>
          <span>drag to reposition</span>
        </p>
      </div>
    </Figure>
  );
}
