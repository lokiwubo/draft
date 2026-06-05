import { useRobotStore } from '@/models/useRobotStore'

export default function ErrorOverlay() {
  const { loadingState, errorMessage, setCurrentIndex, setLoadingState } =
    useRobotStore()

  if (loadingState !== 'error') return null

  const handleRetry = () => {
    setLoadingState('idle')
    // 触发重新加载：切换到当前索引会重新触发 useEffect
    const currentIndex = useRobotStore.getState().currentIndex
    setCurrentIndex(-1)
    setTimeout(() => setCurrentIndex(currentIndex), 0)
  }

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-gray-900/90 border border-red-500/30 rounded-2xl px-8 py-6 max-w-md text-center shadow-2xl">
        {/* 错误图标 */}
        <div className="mb-4">
          <svg
            className="w-14 h-14 mx-auto text-red-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
            />
          </svg>
        </div>

        {/* 错误信息 */}
        <h2 className="text-xl font-semibold text-white mb-2">模型加载失败</h2>
        <p className="text-gray-400 text-sm mb-6 leading-relaxed">
          {errorMessage || '请检查网络连接后重试'}
        </p>

        {/* 重试按钮 */}
        <button
          onClick={handleRetry}
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors duration-200 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-blue-400/50"
        >
          重新加载
        </button>
      </div>
    </div>
  )
}
