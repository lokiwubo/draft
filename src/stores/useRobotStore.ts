import { DEFAULT_ROBOTS, type RobotInfo } from '@/components/shareds/robot';
import { create } from 'zustand';

interface RobotStore {
  currentIndex: number;
  robots: RobotInfo[];
  setCurrentIndex: (index: number | ((index: number) => number)) => void;
}

export const useRobotStore = create<RobotStore>((set, getState) => ({
  currentIndex: 0,
  robots: DEFAULT_ROBOTS,
  setCurrentIndex: (index) => {
    const { robots } = getState();
    const total = robots.length;
    if (typeof index === 'function') {
      index = index(getState().currentIndex);
    }
    set({
      currentIndex: index % total,
    });
  },
}));
