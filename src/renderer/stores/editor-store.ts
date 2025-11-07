/**
 * 编辑器状态管理 (Zustand)
 */

import { create } from 'zustand';
import type { Chapter } from '../../shared/types/chapter';

interface EditorState {
  currentChapter: Chapter | null;
  chapters: Chapter[];
  isDirty: boolean;
  isSaving: boolean;

  setCurrentChapter: (chapter: Chapter | null) => void;
  setChapters: (chapters: Chapter[]) => void;
  setDirty: (dirty: boolean) => void;
  setSaving: (saving: boolean) => void;
  updateChapterContent: (content: any) => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  currentChapter: null,
  chapters: [],
  isDirty: false,
  isSaving: false,

  setCurrentChapter: (chapter) => set({ currentChapter: chapter, isDirty: false }),
  setChapters: (chapters) => set({ chapters }),
  setDirty: (dirty) => set({ isDirty: dirty }),
  setSaving: (saving) => set({ isSaving: saving }),
  updateChapterContent: (content) =>
    set((state) => {
      if (!state.currentChapter) return state;
      return {
        currentChapter: { ...state.currentChapter, content },
        isDirty: true,
      };
    }),
}));
