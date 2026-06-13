import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { memo } from 'react';
import { Vector3 } from 'three';
export const Assist = memo(() => {
    const { camera } = useThree();
    useFrame(() => {
        if (camera) {
            camera.lookAt(new Vector3(0, 0.9, 0));
        }
    });
    return (
        <group>
            {/* <primitive object={axesHelper} /> */}
            {/* <Grid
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
            /> */}
            {/* <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow castShadow>
                 <planeGeometry args={[15, 15]} />
                 <meshStandardMaterial color="gray" />
             </mesh> */}

            <OrbitControls
                enableDamping
                dampingFactor={0.08}
                minDistance={1.5}
                maxDistance={8}
                maxPolarAngle={Math.PI * 0.6}
                minPolarAngle={0.15}
            />
        </group>
    );
});
export default Assist;
