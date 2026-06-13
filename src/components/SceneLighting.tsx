import { Environment } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, useRef } from 'react';
import {
    type DirectionalLight,
    type PointLight,
} from 'three';

export const SceneLighting = memo(() => {
    const directionalRef = useRef<DirectionalLight>(null);
    const redPointRef = useRef<PointLight>(null);
    const bluePointRef = useRef<PointLight>(null);
    useFrame(() => {
        const t = performance.now() * 0.001;
        if (directionalRef.current) {
            directionalRef.current.position.x = Math.sin(t * 1.2 + Math.PI) * 3;
            directionalRef.current.position.z = Math.cos(t * 1.2 + Math.PI) * 3.5;
        }
        if (redPointRef.current) {
            redPointRef.current.position.x = Math.cos(t * 0.4) * 2;
            redPointRef.current.position.y = Math.sin(t * 0.4) * 2;
        }
        if (bluePointRef.current) {
            bluePointRef.current.position.x = Math.sin(t * 0.2 + Math.PI) * 3;
            bluePointRef.current.position.z = Math.cos(t * 0.2 + Math.PI) * 3.5;
        }
    });
    return (
        <>
            <ambientLight intensity={1} color="#a4b9ce" />
            <Environment files="/hdr/venice_sunset_1k.hdr" />
            <directionalLight
                ref={directionalRef}
                position={[1, 3, 0]}
                intensity={3}
                color="#fffdf5"
                castShadow
                shadow-mapSize-width={1024}
                shadow-mapSize-height={1024}
                shadow-camera-near={0.1}          
                shadow-camera-far={50}  
            >
                {/* <Helper type={DirectionalLightHelper} args={[0.5, 'red']}></Helper> */}
            </directionalLight>

            {/* 背部补充光 — 从后方打向机器人 */}
            <pointLight ref={redPointRef} position={[0, 1, -2.5]} intensity={3} color="#f17676">
                {/* <Helper type={PointLightHelper} args={[0.5, 'red']}></Helper> */}
            </pointLight>
            <pointLight ref={bluePointRef} position={[0, 1, 2.5]} intensity={3} color="#87e3ff">
                {/* <Helper type={PointLightHelper} args={[0.5, 'blue']}></Helper> */}
            </pointLight>
        </>
    );
});
export default SceneLighting;
