import { create } from 'zustand';


interface RobotStore {
  currentIndex: number;
  setCurrentIndex: (index: number) => void;
}

export const useRobotStore = create<RobotStore>((set) => ({
  currentIndex: 0,
  setCurrentIndex: (index) => set({ currentIndex: index }),
}));
