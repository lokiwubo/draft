import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

export default function DynamicLighting() {
    const keyRef = useRef<THREE.DirectionalLight>(null);
    const fillRef = useRef<THREE.PointLight>(null);
    const rimRef = useRef<THREE.PointLight>(null);
    const haloRef = useRef<THREE.PointLight>(null);
    useFrame(() => {
        const t = performance.now() * 0.001;
        if (keyRef.current) {
            keyRef.current.position.x = Math.sin(t * 0.25) * 2;
            keyRef.current.position.z = Math.cos(t * 0.25) * 3.5;
        }
        if (fillRef.current) {
            fillRef.current.position.x = Math.cos(t * 0.4) * 2;
            fillRef.current.position.z = Math.sin(t * 0.4) * 2;
        }
        if (rimRef.current) {
            rimRef.current.position.x = Math.sin(t * 0.2 + Math.PI) * 3;
            rimRef.current.position.z = Math.cos(t * 0.2 + Math.PI) * 3.5;
        }
        if (haloRef.current) {
            haloRef.current.intensity = 3 + Math.sin(t * 2) * 1.5;
        }
    });

    return (
        <>
            <ambientLight intensity={4} color="#2a4a6a" />
            <directionalLight
                ref={keyRef}
                position={[2, 5, 4]}
                intensity={4}
                color="#fffdf5"
                castShadow
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
                shadow-camera-far={20}
                shadow-camera-left={-5}
                shadow-camera-right={5}
                shadow-camera-top={5}
                shadow-camera-bottom={-5}
                shadow-bias={-0.0003}
            />

            <pointLight ref={fillRef} position={[-2, 2, -1]} intensity={2} color="#4488cc" />
            {/* 背部光源 — 蓝色轮廓光 */}
            <pointLight ref={rimRef} position={[0, 2.5, -3.5]} intensity={2} color="#6644cc" />
            {/* 背部补充光 — 从后方打向机器人 */}
            <pointLight position={[0, 1.5, -2.5]} intensity={1} color="#fff" />
            <pointLight position={[0, 1.5, 2.5]} intensity={1} color="#fff" />
            <pointLight
                ref={haloRef}
                position={[0, -1.3, 0]}
                intensity={1}
                color="#00aaff"
                distance={4}
            />
        </>
    );
}
