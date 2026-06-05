import ErrorOverlay from '@/components/ErrorOverlay'
import RobotCarousel from '@/components/RobotCarousel'
import { useRobotStore } from '@/models/useRobotStore'

export default function App() {
  const { loadingState, currentIndex, robots } = useRobotStore()
  const currentRobot = robots[currentIndex]

  return (
    <div className="relative w-full h-full">
      {/* 3D 场景层 */}
      {/* <Scene3D /> */}

      {/* UI 覆盖层 */}
      {/* 顶部标题 */}
      <div className="absolute top-0 left-0 right-0 z-10 pointer-events-none">
        <div className="px-6 py-4">
          <h1 className="text-cyan-300/90 text-lg font-medium tracking-wider">
            {currentRobot?.name ?? '机器人视觉展示'}
          </h1>
          {loadingState === 'loading' && (
            <p className="text-gray-400 text-xs mt-1">模型加载中...</p>
          )}
        </div>
      </div>

      {/* 底部轮播 */}
      <RobotCarousel />

      {/* 错误覆盖层 */}
      <ErrorOverlay />
    </div>
  )
}
