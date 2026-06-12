import { type RobotInfo, DEFAULT_ROBOTS } from '@/components/shareds/robot';
import { create } from 'zustand';

type LoadingState = 'idle' | 'loading' | 'success' | 'error';

interface RobotStore {
  robots: RobotInfo[];
  currentIndex: number;
  loadingState: LoadingState;
  errorMessage: string;
  setCurrentIndex: (index: number) => void;
  setLoadingState: (state: LoadingState) => void;
  setError: (message: string) => void;
}

export const useRobotStore = create<RobotStore>((set) => ({
  robots: DEFAULT_ROBOTS,
  currentIndex: 0,
  loadingState: 'idle',
  errorMessage: '',

  setCurrentIndex: (index) => set({ currentIndex: index }),
  setLoadingState: (state) => set({ loadingState: state }),
  setError: (message) => set({ loadingState: 'error', errorMessage: message }),
}));
