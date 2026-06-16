import { createTween } from '@/components/shareds/helper';
import { type ImageRobot } from '@/components/shareds/robot';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { memo, useEffect, useMemo, useRef } from 'react';
import { Mesh, SRGBColorSpace, TextureLoader } from 'three';

/** 图片在 3D 场景中的最大高度（世界单位） */
const MAX_HEIGHT = 1.7;
const SCALE = 0.7; // 纹理缩放比例

export const ImageModel = memo(
    (props: { url: string; robotInfo: ImageRobot; onAnimateComplete?: () => void }) => {
        const { url, robotInfo, onAnimateComplete } = props;
        const texture = useLoader(TextureLoader, url);
        const meshRef = useRef<Mesh>(null!);
        const { viewport } = useThree();

        // 按图片原始比例计算平面尺寸，同时受宽高约束，取先触碰到边界的那个方向
        const [planeW, planeH] = useMemo(() => {
            const img = texture.image as HTMLImageElement;
            if (!img) return [1, 1];
            const ratio = img.width / img.height;

            const maxH = Math.min(MAX_HEIGHT, viewport.height * SCALE);
            const maxW = viewport.width * SCALE;

            if (maxW / maxH > ratio) {
                // 高度先触界 → 按高度约束算宽度
                const h = maxH;
                const w = h * ratio;
                return [w, h];
            }
            // 宽度先触界 → 按宽度约束算高度
            const w = maxW;
            const h = w / ratio;
            return [w, h];
        }, [texture.image, viewport.height, viewport.width]);

        const material = useMemo(() => {
            const material = robotInfo.material.default.clone();
            texture.colorSpace = SRGBColorSpace;
            texture.needsUpdate = true;
            material.map = texture;
            return material;
        }, [robotInfo.material.default, texture]);

        const tween = useMemo(() => {
            return createTween(robotInfo?.animate ?? [])({});
        }, [robotInfo]);

        // 动画帧：仅在非过渡期间更新 tween
        useFrame(() => {
            tween.update();
        });

        useEffect(() => {
            tween.onComplete(() => {
                if (onAnimateComplete) onAnimateComplete();
            });
        }, [tween, onAnimateComplete]);

        // useHelper(meshRef, BoxHelper, 'cyan');
        return (
            <mesh ref={meshRef} position={[0, planeH / 2, 0]} material={material}>
                <planeGeometry args={[planeW, planeH, 1, 1]} />
            </mesh>
        );
    },
);
export default ImageModel;
