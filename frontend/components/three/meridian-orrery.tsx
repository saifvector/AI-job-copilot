'use client';

import * as React from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface MeridianFieldProps {
  isDark?: boolean;
}

/**
 * Architectural topographic dot-matrix shader field.
 * Ultra-subtle monochrome WebGL plane providing quiet depth behind UI frames.
 * Zero cartoon geometry, zero colored spheres, single draw call.
 */
function TopographicPoints({
  isDark,
  reducedMotion,
}: {
  isDark: boolean;
  reducedMotion: boolean;
}) {
  const materialRef = React.useRef<THREE.ShaderMaterial>(null);

  const geometry = React.useMemo(() => {
    const cols = 52;
    const rows = 52;
    const positions = new Float32Array(cols * rows * 3);
    const spreadX = 11.5;
    const spreadZ = 11.5;

    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        positions[idx++] = (c / (cols - 1) - 0.5) * spreadX;
        positions[idx++] = 0;
        positions[idx++] = (r / (rows - 1) - 0.5) * spreadZ;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  React.useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const uniforms = React.useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uColor: { value: new THREE.Color(isDark ? '#E8E6DF' : '#181816') },
      uOpacity: { value: isDark ? 0.24 : 0.16 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  React.useEffect(() => {
    if (materialRef.current) {
      materialRef.current.uniforms.uColor.value.set(isDark ? '#E8E6DF' : '#181816');
      materialRef.current.uniforms.uOpacity.value = isDark ? 0.24 : 0.16;
    }
  }, [isDark]);

  const vertexShader = `
    uniform float uTime;
    uniform vec2 uMouse;
    varying float vFade;

    void main() {
      vec3 pos = position;
      float waveA = sin(pos.x * 0.55 + uTime * 0.28) * 0.22;
      float waveB = cos(pos.z * 0.48 - uTime * 0.22) * 0.22;
      float ripple = sin(length(pos.xz - uMouse * 2.2) * 0.9 - uTime * 0.5) * 0.08;
      pos.y = waveA + waveB + ripple;

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_Position = projectionMatrix * mvPosition;

      float dist = length(pos.xz);
      vFade = smoothstep(5.8, 1.4, dist);
      float heightBoost = smoothstep(-0.4, 0.4, pos.y);
      gl_PointSize = (1.6 + heightBoost * 1.1) * (6.2 / -mvPosition.z);
    }
  `;

  const fragmentShader = `
    uniform vec3 uColor;
    uniform float uOpacity;
    varying float vFade;

    void main() {
      vec2 uv = gl_PointCoord - vec2(0.5);
      float d = length(uv);
      if (d > 0.5) discard;
      float alpha = smoothstep(0.5, 0.15, d) * vFade * uOpacity;
      gl_FragColor = vec4(uColor, alpha);
    }
  `;

  useFrame((state, delta) => {
    const mat = materialRef.current;
    if (!mat || reducedMotion) return;
    mat.uniforms.uTime.value += Math.min(delta, 0.05);
    mat.uniforms.uMouse.value.lerp(state.pointer, 0.04);
  });

  return (
    <points geometry={geometry} rotation={[0.18, -0.32, 0]} position={[0, -0.4, 0]}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  );
}

class SceneErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function MeridianOrreryFallback() {
  return <div className="h-full w-full bg-surface-subtle/20" aria-hidden="true" />;
}

export function MeridianOrrery({ isDark = true }: MeridianFieldProps) {
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const [contextLost, setContextLost] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  if (contextLost) return <MeridianOrreryFallback />;

  return (
    <SceneErrorBoundary>
      <div className="h-full w-full pointer-events-none" aria-hidden="true">
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 3.2, 5.4], fov: 38 }}
          gl={{ antialias: false, alpha: true, powerPreference: 'low-power' }}
          frameloop={reducedMotion ? 'demand' : 'always'}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <TopographicPoints isDark={isDark} reducedMotion={reducedMotion} />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
