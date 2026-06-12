import Assist from '@/components/Assist';
import LightWall from '@/components/LightWall';
import SceneLighting from '@/components/SceneLighting';
import { Canvas, type RenderProps } from '@react-three/fiber';
import { Suspense, useMemo, type CSSProperties } from 'react';
import { SRGBColorSpace } from 'three';
import RobotModel from './RobotModel';

export default function Scene3D() {
    const canvasParameters = useMemo(
        () =>
            ({
                gl: {
                    antialias: true,
                    logarithmicDepthBuffer: true,
                    alpha: true,
                    outputColorSpace: SRGBColorSpace,
                },
                camera: {
                    position: [0, 1.2, 9.6],
                    fov: 32,
                    near: 0.1,
                    far: 1000,
                },
                style: { width: '100%', height: '100%' },
            }) satisfies RenderProps<HTMLCanvasElement> & {
                style: CSSProperties;
            },
        [],
    );

    // const handleCreated: NonNullable<RenderProps<HTMLCanvasElement>['onCreated']> = useCallback(
    //     (state) => {
    //         const { camera } = state;
    //         requestAnimationFrame(() => {
    //             camera.lookAt(new Vector3(0, 0.9, 0));
    //         });
    //     },
    //     [],
    // );
    return (
        <Canvas
            gl={canvasParameters.gl}
            camera={canvasParameters.camera}
            style={canvasParameters.style}
            shadows
            // onCreated={handleCreated}
        >
            <Suspense fallback={null}>
                <RobotModel />
            </Suspense>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow castShadow>
                <planeGeometry args={[15, 15]} />
                <meshStandardMaterial color="gray" />
            </mesh>
            <LightWall />
            <SceneLighting />
            <Assist />
        </Canvas>
    );
}
