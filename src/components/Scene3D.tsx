import CircleBase from '@/components/CircleBase';
import { Grid, OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense, useCallback, useMemo, useRef } from 'react';
import { AxesHelper, Scene } from 'three';
import { HDRLoader } from 'three/examples/jsm/Addons.js';
import DynamicLighting from './DynamicLighting';
import GlowHalo from './GlowHalo';
import RobotModel from './RobotModel';
export default function Scene3D() {
    const axesHelper = useMemo(() => new AxesHelper(1), []);
    const sceneRef = useRef<Scene>(null);

    const sceneMounted = useCallback(() => {
        sceneRef.current!.environment = new HDRLoader().load('./venice_sunset_1k.hdr');
        // sceneRef.current!.environment.mapping = EquirectangularReflectionMapping;
    }, [sceneRef]);

    return (
        <Canvas
            camera={{ position: [0, 10, 10.4], fov: 42, near: 0.2, far: 50 }}
            onCreated={({ scene }) => {
                sceneRef.current = scene;
                sceneMounted();
            }}
            style={{ width: '100%', height: '100%' }}
        >
            <DynamicLighting />
            <primitive object={axesHelper} />
            <Suspense>
                <RobotModel />
            </Suspense>
            {/**圆盘底座 */}
            <CircleBase />
            {/**圆盘射线 */}
            <GlowHalo />
            <Grid
                args={[100, 100]} // 网格大小
                cellSize={1} // 单元格大小
                cellThickness={0.5} // 线条粗细
                cellColor="#a0a0ff" // 线条颜色
                sectionSize={5} // 加粗的主网格间隔
                sectionThickness={1}
                sectionColor="#2080ff"
                fadeDistance={50} // 超过这个距离，网格会开始淡出
                fadeStrength={1.5} // 淡出强度
                followCamera={false} // 是否跟随相机
                infiniteGrid // 使用无限网格模式
            />
            <OrbitControls
                enableDamping
                dampingFactor={0.08}
                minDistance={1.5}
                maxDistance={8}
                maxPolarAngle={Math.PI * 0.6}
                minPolarAngle={0.15}
                target={[0, -0.2, 0]}
            />
        </Canvas>
    );
}
