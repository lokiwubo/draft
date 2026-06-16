import Assist from '@/components/Assist';
import CircleBase from '@/components/CircleBase';
import FloatingLights from '@/components/FloatingLights';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

const VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPos;
  void main() {
    vUv = uv;
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TORUS_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPos;
  uniform float uTime;

  void main() {
    float angle = atan(vPos.y, vPos.x);
    float flow1 = sin(angle * 5.0 + uTime * 3.0) * 0.5 + 0.5;
    float flow2 = cos(angle * 4.0 - uTime * 2.2) * 0.5 + 0.5;

    float radial = 1.0 - abs(vUv.y - 0.5) * 2.0;
    radial = pow(radial, 1.2);

    float bright = radial * (0.5 + 0.5 * flow1) * (0.6 + 0.4 * flow2);

    vec3 cyan  = vec3(0.0, 0.9, 1.0);
    vec3 blue  = vec3(0.15, 0.5, 1.0);
    vec3 purple = vec3(0.6, 0.2, 1.0);
    vec3 color = mix(cyan, blue, flow1);
    color = mix(color, purple, flow2 * 0.4);

    float alpha = bright * 1.0;
    gl_FragColor = vec4(color * (bright + 0.3), alpha);
  }
`;

const GLOW_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPos;
  uniform float uTime;

  void main() {
    float angle = atan(vPos.y, vPos.x);
    float flow = sin(angle * 4.0 + uTime * 2.0) * 0.5 + 0.5;

    float dist = length(vUv - 0.5) * 2.0;
    float gradient = 1.0 - dist;
    gradient = pow(gradient, 2.0) * 0.5;

    float alpha = gradient * (0.7 + 0.3 * flow);

    vec3 cyan = vec3(0.0, 0.8, 1.0);
    vec3 blue = vec3(0.2, 0.4, 1.0);
    vec3 color = mix(cyan, blue, flow);

    gl_FragColor = vec4(color, alpha);
  }
`;

// ====== 光墙效果: 锥形光幕，从光环向外发散并向上渐消 ======

const WALL_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WALL_FRAG = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  uniform float uTime;

  void main() {
    // vUv.x = 环绕角度 (0~1), vUv.y = 高度 (0=底部, 1=顶部)
    float height = vUv.y;

    // 从底部到顶部快速衰减 (指数加大 = 衰减更快)
    float heightFade = 1.0 - height;
    heightFade = pow(heightFade, 5.5);

    // 光柱条纹: 沿角度方向
    float stripes = sin(vUv.x * 48.0 + uTime * 1.5) * 0.5 + 0.5;
    float stripes2 = cos(vUv.x * 32.0 - uTime * 1.2) * 0.5 + 0.5;
    float stripePattern = stripes * 0.7 + stripes2 * 0.3;

    // 条纹和高度衰减结合
    float alpha = heightFade * (0.25 + stripePattern * 0.35);

    // 轻微波动
    float wave = sin(vUv.x * 12.0 + height * 6.0 - uTime * 2.0) * 0.1;
    alpha += wave * heightFade;

    alpha = clamp(alpha, 0.0, 0.8);

    // 颜色: 底部青蓝, 顶部偏紫
    vec3 bottomColor = vec3(0.0, 0.8, 1.0);
    vec3 topColor = vec3(0.4, 0.3, 1.0);
    vec3 color = mix(bottomColor, topColor, height * 0.8);

    // 条纹颜色变化
    color = mix(color, bottomColor * 0.7, stripePattern * 0.4);

    gl_FragColor = vec4(color * (0.6 + stripePattern * 0.4), alpha);
  }
`;

/** 锥形光墙: 从光环向外发散并向上渐消 */
function LightWallGeometry() {
    const ref = useRef<THREE.Mesh>(null);
    const uTime = useMemo(() => ({ value: 0 }), []);

    // 锥形圆柱: 底部半径=光环内径, 顶部半径更大(向外发散), 高度2m, 开放两端
    const geo = useMemo(() => {
        const g = new THREE.CylinderGeometry(1.2, 0.55, 2.2, 80, 1, true);
        return g;
    }, []);

    const mat = useMemo(
        () =>
            new THREE.ShaderMaterial({
                uniforms: { uTime },
                vertexShader: WALL_VERT,
                fragmentShader: WALL_FRAG,
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
                side: THREE.DoubleSide,
            }),
        [uTime],
    );

    const geo2 = useMemo(() => {
        return new THREE.CylinderGeometry(1.6, 0.7, 1.8, 80, 1, true);
    }, []);

    const mat2 = useMemo(
        () =>
            new THREE.ShaderMaterial({
                uniforms: { uTime },
                vertexShader: WALL_VERT,
                fragmentShader: `
                    varying vec2 vUv;
                    varying vec3 vWorldPos;
                    varying vec3 vNormal;
                    uniform float uTime;
                    void main() {
                        float height = vUv.y;
                        float heightFade = 1.0 - height;
                        heightFade = pow(heightFade, 6.0);

                        float stripes = sin(vUv.x * 56.0 - uTime * 1.8) * 0.5 + 0.5;
                        float stripes2 = cos(vUv.x * 40.0 + uTime * 1.0) * 0.5 + 0.5;
                        float pattern = stripes * 0.5 + stripes2 * 0.5;

                        float alpha = heightFade * (0.12 + pattern * 0.18);
                        alpha = clamp(alpha, 0.0, 0.5);

                        vec3 color = mix(vec3(0.05, 0.5, 0.9), vec3(0.3, 0.15, 0.8), height * 0.6);
                        gl_FragColor = vec4(color * (0.5 + pattern * 0.5), alpha);
                    }
                `,
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
                side: THREE.DoubleSide,
            }),
        [uTime],
    );

    useFrame((_, delta) => {
        uTime.value += delta;
        if (ref.current) ref.current.rotation.y += delta * 0.1;
    });

    // 圆柱中心在高度一半，上移到 y=height/2 使底部对齐光环
    return (
        <group ref={ref} position={[0, 0.1, 0]}>
            <mesh geometry={geo} material={mat} position={[0, 1.1, 0]} castShadow receiveShadow />
            <mesh geometry={geo2} material={mat2} position={[0, 0.8, 0]} castShadow receiveShadow />
        </group>
    );
}

// ====== 主光环组件 ======

export const LightWall = () => {
    const outerRef = useRef<THREE.Mesh>(null);
    const innerRef = useRef<THREE.Mesh>(null);
    const glowRef = useRef<THREE.Mesh>(null);

    const uTime = useMemo(() => ({ value: 0 }), []);

    const torusMat = useMemo(
        () =>
            new THREE.ShaderMaterial({
                uniforms: { uTime },
                vertexShader: VERT,
                fragmentShader: TORUS_FRAG,
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
            }),
        [uTime],
    );

    const outerGeo = useMemo(() => new THREE.TorusGeometry(0.7, 0.025, 16, 150), []);
    const innerGeo = useMemo(() => new THREE.TorusGeometry(0.55, 0.018, 16, 120), []);

    const glowGeo = useMemo(() => new THREE.RingGeometry(0.4, 0.85, 80), []);
    const glowMat = useMemo(
        () =>
            new THREE.ShaderMaterial({
                uniforms: { uTime },
                vertexShader: VERT,
                fragmentShader: GLOW_FRAG,
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
            }),
        [uTime],
    );

    useFrame((_, delta) => {
        uTime.value += delta;
        if (outerRef.current) {
            outerRef.current.rotation.z += delta * 0.5;
        }
        if (innerRef.current) {
            innerRef.current.rotation.z -= delta * 0.7;
        }
        if (glowRef.current) glowRef.current.rotation.z += delta * 0.15;
    });

    return (
        <group>
            <CircleBase />
            <FloatingLights />
            {/* 光墙 — 锥形向上发散 */}
            <LightWallGeometry />
            <Assist />
            {/* 光环主体 (水平) */}
            <group rotation={[Math.PI / 2, 0, 0]}>
                <mesh
                    ref={outerRef}
                    geometry={outerGeo}
                    material={torusMat}
                    castShadow
                    receiveShadow
                />
                <mesh
                    ref={innerRef}
                    geometry={innerGeo}
                    material={torusMat}
                    castShadow
                    receiveShadow
                />
                <mesh
                    ref={glowRef}
                    geometry={glowGeo}
                    material={glowMat}
                    position={[0, 0, -0.02]}
                    castShadow
                    receiveShadow
                />
            </group>
        </group>
    );
};
export default LightWall;
