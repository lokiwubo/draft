import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

const HALO_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPosition;
  void main() {
    vUv = uv;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const HALO_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPosition;
  uniform float uTime;

  void main() {
    // 沿环周长的角度
    float angle = atan(vPosition.y, vPosition.x);
    // 流动效果：基于角度 + 时间
    float flow = sin(angle * 4.0 + uTime * 2.5) * 0.5 + 0.5;
    float flow2 = cos(angle * 3.0 - uTime * 1.8) * 0.5 + 0.5;

    // 径向渐变：中间亮，两边暗
    float radialGradient = 1.0 - abs(vUv.y - 0.5) * 2.0;
    radialGradient = pow(radialGradient, 1.5);

    // 亮度变化
    float brightness = radialGradient * (0.4 + 0.6 * flow) * (0.6 + 0.4 * flow2);

    // 颜色：青色到蓝色
    vec3 color1 = vec3(0.0, 0.85, 1.0);  // 青
    vec3 color2 = vec3(0.2, 0.4, 1.0);   // 蓝
    vec3 color3 = vec3(0.6, 0.1, 1.0);   // 紫
    float mixVal = flow * 0.5 + flow2 * 0.5;
    vec3 color = mix(color1, color2, mixVal);
    color = mix(color, color3, flow * 0.3);

    float alpha = brightness * 0.9;
    gl_FragColor = vec4(color * brightness, alpha);
  }
`

interface GlowHaloProps {
  /** 光环半径 */
  radius?: number
  /** 光环管道半径 */
  tubeRadius?: number
  /** Y 轴位置 */
  y?: number
}

export default function GlowHalo({
  radius = 1.2,
  tubeRadius = 0.04,
  y = -1.5,
}: GlowHaloProps) {
  const outerRingRef = useRef<THREE.Mesh>(null)
  const innerRingRef = useRef<THREE.Mesh>(null)
  const glowPlaneRef = useRef<THREE.Mesh>(null)

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    [],
  )

  const shaderMaterial = useMemo(
    () => new THREE.ShaderMaterial({
      uniforms,
      vertexShader: HALO_VERTEX,
      fragmentShader: HALO_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    [uniforms],
  )

  // 外环几何体
  const torusGeo = useMemo(
    () => new THREE.TorusGeometry(radius, tubeRadius, 16, 128),
    [radius, tubeRadius],
  )

  // 内环几何体 (稍小)
  const innerTorusGeo = useMemo(
    () => new THREE.TorusGeometry(radius * 0.85, tubeRadius * 0.7, 12, 100),
    [radius, tubeRadius],
  )

  // 底部发光平面 (提供光晕扩散)
  const glowGeo = useMemo(
    () => new THREE.RingGeometry(radius * 0.7, radius * 1.35, 64),
    [radius],
  )
  const glowMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: HALO_VERTEX,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vPosition;
          uniform float uTime;

          void main() {
            float angle = atan(vPosition.y, vPosition.x);
            float flow = sin(angle * 3.0 + uTime * 1.8) * 0.5 + 0.5;

            // 径向渐变：内圈向外圈衰减
            float dist = length(vUv - 0.5) * 2.0;
            float gradient = 1.0 - dist;
            gradient = pow(gradient, 2.5) * 0.35;

            float alpha = gradient * (0.6 + 0.4 * flow);
            vec3 color = mix(vec3(0.0, 0.7, 1.0), vec3(0.3, 0.2, 1.0), flow);

            gl_FragColor = vec4(color, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [uniforms],
  )

  useFrame((_, delta) => {
    uniforms.uTime.value += delta
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.4
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z -= delta * 0.6
    }
    if (glowPlaneRef.current) {
      glowPlaneRef.current.rotation.z += delta * 0.15
    }
  })

  return (
    <group position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
      {/* 外层光环 */}
      <mesh ref={outerRingRef} geometry={torusGeo} material={shaderMaterial} />
      {/* 内层光环 */}
      <mesh
        ref={innerRingRef}
        geometry={innerTorusGeo}
        material={shaderMaterial}
      />
      {/* 底部光晕扩散 */}
      <mesh
        ref={glowPlaneRef}
        geometry={glowGeo}
        material={glowMat}
        position={[0, 0, -0.05]}
      />
    </group>
  )
}
