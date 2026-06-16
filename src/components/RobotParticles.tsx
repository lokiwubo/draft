import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

// ---- 类型 ----

interface ParticleUniforms {
  uProgress: THREE.IUniform<number>;
  uTime: THREE.IUniform<number>;
  uPointSize: THREE.IUniform<number>;
}

// ---- 着色器 ----

const vertexShader = /* glsl */ `
  attribute vec3 aTargetPosition;
  attribute float aSize;
  attribute float aRandom;

  varying float vAlpha;
  varying float vBrightness;

  uniform float uProgress;
  uniform float uTime;
  uniform float uPointSize;

  float hash(float n) {
    return fract(sin(n) * 43758.5453123);
  }

  void main() {
    vec3 pos = mix(position, aTargetPosition, uProgress);

    // 过渡期间波动噪声
    float transitionPeak = sin(uProgress * 3.14159265);
    float wave = (hash(aRandom + uTime * 0.5) - 0.5) * 0.05 * transitionPeak;
    pos += vec3(wave, (hash(aRandom * 2.0 + uTime * 0.3) - 0.5) * 0.04 * transitionPeak, wave * 0.7);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = uPointSize * aSize * (220.0 / -mvPosition.z);

    vBrightness = 0.4 + 0.6 * transitionPeak;
    vAlpha = 0.55 + 0.45 * transitionPeak;
  }
`;

const fragmentShader = /* glsl */ `
  varying float vAlpha;
  varying float vBrightness;

  void main() {
    vec2 center = gl_PointCoord - 0.5;
    float dist = length(center) * 2.0;

    float alpha = exp(-dist * dist * 4.0);
    float core = exp(-dist * dist * 12.0) * 0.35;
    alpha += core;

    if (alpha < 0.015) discard;

    vec3 color = mix(vec3(0.0, 0.55, 1.0), vec3(0.6, 0.95, 1.0), 1.0 - dist);
    gl_FragColor = vec4(color, alpha * vAlpha * vBrightness);
  }
`;

// ---- 组件 ----

interface RobotParticlesProps {
  sourcePositions: Float32Array;
  targetPositions: Float32Array;
  /** 动画时长（秒），0 表示无动画直接显示在 source 位置 */
  duration?: number;
  /** 阶段标识，变化时重新开始动画 */
  phase: string;
  /** 动画完成回调 */
  onComplete?: () => void;
}

export default function RobotParticles({
  sourcePositions,
  targetPositions,
  duration = 1.0,
  phase,
  onComplete,
}: RobotParticlesProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const elapsedRef = useRef(0);
  const hasCompletedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const count = sourcePositions.length / 3;
  const noAnimation = duration <= 0;

  // 构建 buffer attributes（仅初始化时计算）
  const { positions, targets, sizes, randoms } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const tgt = new Float32Array(count * 3);
    const sz = new Float32Array(count);
    const rnd = new Float32Array(count);

    pos.set(sourcePositions);
    const tgtSource =
      targetPositions.length === count * 3 ? targetPositions : sourcePositions;
    tgt.set(tgtSource);

    // 使用确定性伪随机（避免 React 严格模式下 Math.random 警告）
    let seed = 42;
    const pseudoRandom = () => {
      seed = (seed * 16807 + 0) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      sz[i] = 0.4 + pseudoRandom() * 1.0;
      rnd[i] = pseudoRandom();
    }

    return { positions: pos, targets: tgt, sizes: sz, randoms: rnd };
  }, [sourcePositions, targetPositions, count]);

  // 材质（仅初始化时创建）
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uProgress: { value: 0 },
        uTime: { value: 0 },
        uPointSize: { value: 1.0 },
      } satisfies ParticleUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }, []);

  // 获取类型安全的 uniforms
  const getUniforms = (mat: THREE.ShaderMaterial) => mat.uniforms as unknown as ParticleUniforms;

  // 阶段切换时重置动画
  useEffect(() => {
    elapsedRef.current = 0;
    hasCompletedRef.current = false;
    const mat = materialRef.current;
    if (mat) {
      const u = getUniforms(mat);
      u.uProgress.value = 0;
      u.uTime.value = 0;
    }
  }, [phase]);

  // 动画循环
  useFrame((_, delta) => {
    if (!materialRef.current || hasCompletedRef.current) return;

    const u = getUniforms(materialRef.current);

    if (noAnimation) {
      u.uProgress.value = 1.0;
      u.uTime.value = 0;
      if (!hasCompletedRef.current) {
        hasCompletedRef.current = true;
        requestAnimationFrame(() => onCompleteRef.current?.());
      }
      return;
    }

    elapsedRef.current += delta;
    const rawProgress = Math.min(elapsedRef.current / duration, 1.0);

    // easeInOutCubic
    const t = rawProgress;
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    u.uProgress.value = eased;
    u.uTime.value = elapsedRef.current;

    if (rawProgress >= 1.0 && !hasCompletedRef.current) {
      hasCompletedRef.current = true;
      onCompleteRef.current?.();
    }
  });

  // 清理
  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  if (count === 0) return null;

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-aTargetPosition"
          args={[targets, 3]}
        />
        <bufferAttribute
          attach="attributes-aSize"
          args={[sizes, 1]}
        />
        <bufferAttribute
          attach="attributes-aRandom"
          args={[randoms, 1]}
        />
      </bufferGeometry>
      <primitive object={material} ref={materialRef} attach="material" />
    </points>
  );
}
