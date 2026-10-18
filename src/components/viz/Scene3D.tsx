import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import type { ReactNode } from 'react';

export interface Scene3DProps {
  children: ReactNode;
  /** Initial camera position in world units. */
  camera?: [number, number, number];
  fov?: number;
  height?: number;
  background?: string;
  showAxes?: boolean;
  axesSize?: number;
}

/**
 * Wrapper around a React Three Fiber canvas with sensible lighting and orbit controls.
 *
 * Mount with `client:only="react"` — Three.js has no meaningful server rendering, and
 * this keeps the ~600 kB 3D bundle off pages that contain only 2D figures.
 */
export default function Scene3D({
  children,
  camera = [6, 4, 8],
  fov = 50,
  height = 420,
  background,
  showAxes = true,
  axesSize = 5,
}: Scene3DProps) {
  return (
    <div style={{ height, width: '100%' }}>
      <Canvas camera={{ position: camera, fov }} dpr={[1, 2]} style={{ background }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[8, 10, 6]} intensity={1.1} />
        <directionalLight position={[-6, -4, -8]} intensity={0.25} />
        {showAxes && <axesHelper args={[axesSize]} />}
        {children}
        <OrbitControls enableDamping dampingFactor={0.08} makeDefault />
      </Canvas>
    </div>
  );
}
