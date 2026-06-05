import { create } from 'zustand'

export interface RobotInfo {
  id: string
  name: string
  urdfUrl: string
  description?: string
}

type LoadingState = 'idle' | 'loading' | 'success' | 'error'

interface RobotStore {
  robots: RobotInfo[]
  currentIndex: number
  loadingState: LoadingState
  errorMessage: string
  setCurrentIndex: (index: number) => void
  setLoadingState: (state: LoadingState) => void
  setError: (message: string) => void
}

const DEFAULT_ROBOTS: RobotInfo[] = [
  {
    id: 'a2d',
    name: 'A2D 机器人',
    urdfUrl:
      'https://openloong-apps-dev-public.obs.cn-east-3.myhuaweicloud.com/data-collector-web-assets/robot/urdfs/A2D/A2D.urdf',
    description: '双足机器人 A2D',
  },
]

export const useRobotStore = create<RobotStore>((set) => ({
  robots: DEFAULT_ROBOTS,
  currentIndex: 0,
  loadingState: 'idle',
  errorMessage: '',

  setCurrentIndex: (index) => set({ currentIndex: index }),
  setLoadingState: (state) => set({ loadingState: state }),
  setError: (message) =>
    set({ loadingState: 'error', errorMessage: message }),
}))
