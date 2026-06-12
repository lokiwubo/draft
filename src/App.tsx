import RobotCarousel from '@/components/RobotCarousel';
import Scene3D from '@/components/Scene3D';
import type { CSSProperties } from 'react';

const style = {
    backgroundImage: 'url(/bg2.png)',
} satisfies CSSProperties;

export default function App() {
    return (
        <div className="relative h-[907px] w-[664px]" style={style}>
            <Scene3D />
            <RobotCarousel />
        </div>
    );
}
