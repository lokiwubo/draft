import { DEFAULT_ROBOTS, type RobotInfo } from '@/components/shareds/robot';
import { create } from 'zustand';


interface RobotStore {
  currentIndex: number;
  robots:RobotInfo[];
  setCurrentIndex: (index: number) => void;
}

export const useRobotStore = create<RobotStore>((set) => ({
  currentIndex: 0,
  robots: DEFAULT_ROBOTS,
  setCurrentIndex: (index) => set({ currentIndex: index }),
}));
