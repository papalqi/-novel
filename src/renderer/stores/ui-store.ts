/**
 * UI状态管理 (Zustand)
 */

import { create } from 'zustand';

interface UIState {
  sidebarOpen: boolean;
  currentDialog: string | null;
  theme: 'light' | 'dark';

  toggleSidebar: () => void;
  openDialog: (dialog: string) => void;
  closeDialog: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  currentDialog: null,
  theme: 'light',

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  openDialog: (dialog) => set({ currentDialog: dialog }),
  closeDialog: () => set({ currentDialog: null }),
  setTheme: (theme) => set({ theme }),
}));
