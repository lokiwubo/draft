import RobotCarousel from '@/components/RobotCarousel';
import Scene3D from '@/components/Scene3D';

export default function App() {
    return (
        <div className="relative h-full w-full">
            <Scene3D />
            <RobotCarousel />
        </div>
    );
}
