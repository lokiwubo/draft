import Assist from '@/components/Assist';
import LightWall from '@/components/LightWall';
import SceneLighting from '@/components/SceneLighting';
import { Canvas, type RenderProps } from '@react-three/fiber';
import { Suspense, useCallback, useMemo, type CSSProperties } from 'react';
import { SRGBColorSpace, Vector3 } from 'three';
import RobotModel from './RobotModel';

const v3 = new Vector3(0, 1, 0);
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
                    position: [0, 0.8, 6.6],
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

    const handleCreated: NonNullable<RenderProps<HTMLCanvasElement>['onCreated']> = useCallback(
        (state) => {
            const { camera } = state;
            requestAnimationFrame(() => {
                camera.lookAt(v3);
            });
        },
        [],
    );
    return (
        <Canvas
            gl={canvasParameters.gl}
            camera={canvasParameters.camera}
            style={canvasParameters.style}
            onCreated={handleCreated}
        >
            <Suspense fallback={null}>
                <RobotModel />
            </Suspense>
            <LightWall />
            <SceneLighting />
            <Assist />
        </Canvas>
    );
}
