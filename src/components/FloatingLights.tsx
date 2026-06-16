'use no memo';

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Group, Mesh, MeshBasicMaterial } from 'three';
import * as THREE from 'three';

interface OrbState {
    /** 初始角度 */
    angle: number;
    /** 旋转半径 */
    radius: number;
    /** 绕轴旋转速度 */
    rotSpeed: number;
    /** 向上漂浮速度 */
    floatSpeed: number;
    /** 随机相位 */
    phase: number;
    /** 出生时大小 */
    initialSize: number;
    /** 出生时透明度 */
    initialOpacity: number;
    /** 颜色对象 */
    color: THREE.Color;
    /** 当前 y 坐标 */
    y: number;
    /** 当前大小 */
    size: number;
    /** 当前透明度 */
    opacity: number;
}

interface FloatingLightsProps {
    center?: [number, number, number];
    /** 光球数量范围 [min, max]，默认 [8, 15] */
    countRange?: [number, number];
    /** 旋转半径范围，默认 [0.02, 2] */
    radiusRange?: [number, number];
    /** 光球大小范围，默认 [0, 0.02] */
    sizeRange?: [number, number];
    /** 透明度范围，默认 [0, 0.85] */
    opacityRange?: [number, number];
    /** 亮度范围（HSL的L值），默认 [0, 1.0] */
    brightnessRange?: [number, number];
    /** y轴浮动范围，默认 [0, 1] */
    floatHeight?: [number, number];
    /** 整体旋转速度，默认 0.04 */
    rotationSpeed?: number;
}

function spawnOrb(
    radiusRange: [number, number],
    sizeRange: [number, number],
    opacityRange: [number, number],
    brightnessRange: [number, number],
    yStart: number,
): OrbState {
    const [rMin, rMax] = radiusRange;
    const [sMin, sMax] = sizeRange;
    const [oMin, oMax] = opacityRange;
    const [bMin, bMax] = brightnessRange;
    const brightness = bMin + Math.random() * (bMax - bMin);
    const size = sMin + Math.random() * (sMax - sMin);
    const opacity = oMin + Math.random() * (oMax - oMin);

    return {
        angle: Math.random() * Math.PI * 2,
        radius: rMin + Math.random() * (rMax - rMin),
        rotSpeed: 0.15 + Math.random() * 0.55,
        floatSpeed: 0.2 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        initialSize: size,
        initialOpacity: opacity,
        color: new THREE.Color().setHSL(0, 0, brightness),
        y: yStart,
        size,
        opacity,
    };
}

const FloatingLights = ({
    center = [0, 0, 0],
    countRange = [8, 15],
    radiusRange = [0.02, 2],
    sizeRange = [0, 0.02],
    opacityRange = [0, 0.85],
    brightnessRange = [0, 1.0],
    floatHeight = [0, 1],
    rotationSpeed = 0.04,
}: FloatingLightsProps) => {
    const groupRef = useRef<Group>(null);

    // 光球池：运行时 y/size/opacity 在 useFrame 中直接修改
    const poolRef = useRef<OrbState[] | null>(null);
    if (poolRef.current === null) {
        const [cMin, cMax] = countRange;
        const count = Math.floor(Math.random() * (cMax - cMin + 1)) + cMin;
        const [yMin] = floatHeight;
        poolRef.current = Array.from({ length: count }, () =>
            spawnOrb(radiusRange, sizeRange, opacityRange, brightnessRange, yMin),
        );
    }
    const pool = poolRef.current!;

    const geometry = useMemo(() => new THREE.SphereGeometry(1, 16, 16), []);

    useFrame((_state, delta) => {
        const t = _state.clock.getElapsedTime();
        const [yMin, yMax] = floatHeight;
        const heightRange = yMax - yMin || 1;
        const clampedDelta = Math.min(delta, 0.1);

        if (groupRef.current) {
            groupRef.current.rotation.y += clampedDelta * rotationSpeed;
        }

        const children = groupRef.current?.children;
        if (!children) return;

        for (let i = 0; i < pool.length; i++) {
            const orb = pool[i]!;
            const mesh = children[i] as Mesh | undefined;
            if (!mesh) continue;

            // 向上漂浮
            orb.y += orb.floatSpeed * clampedDelta;
            const progress = (orb.y - yMin) / heightRange;
            orb.opacity = orb.initialOpacity * (1 - progress);
            orb.size = orb.initialSize * (1 - progress);

            // 到达顶部 / 透明度归零 / 大小归零 → 底部重生
            if (orb.y >= yMax || orb.opacity <= 0.001 || orb.size <= 0.001) {
                const fresh = spawnOrb(radiusRange, sizeRange, opacityRange, brightnessRange, yMin);
                pool[i] = fresh;
                const mat = mesh.material as MeshBasicMaterial;
                if (mat) {
                    mat.color.copy(fresh.color);
                    mat.opacity = fresh.opacity;
                }
            }

            const cur = pool[i]!;
            const angle = cur.angle + t * cur.rotSpeed;
            mesh.position.x = Math.cos(angle) * cur.radius;
            mesh.position.z = Math.sin(angle) * cur.radius;
            mesh.position.y = cur.y + Math.sin(t * 0.7 + cur.phase) * 0.03;
            mesh.scale.setScalar(Math.max(0, cur.size));

            const mat = mesh.material as MeshBasicMaterial;
            if (mat && cur.opacity > 0.001) {
                mat.opacity = cur.opacity;
            }
        }
    });

    return (
        <group ref={groupRef} position={center}>
            {pool.map((orb, i) => (
                <mesh key={i} geometry={geometry} scale={orb.size}>
                    <meshBasicMaterial
                        color={orb.color}
                        transparent
                        opacity={orb.opacity}
                        depthWrite={false}
                        blending={THREE.AdditiveBlending}
                    />
                </mesh>
            ))}
        </group>
    );
};

export default FloatingLights;
