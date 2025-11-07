/**
 * 项目状态管理 (Zustand)
 */

import { create } from 'zustand';
import type { NovelProject, ProjectMetadata } from '../../shared/types/project';

interface ProjectState {
  currentProject: NovelProject | null;
  projectList: ProjectMetadata[];
  isLoading: boolean;
  error: string | null;

  setCurrentProject: (project: NovelProject | null) => void;
  setProjectList: (list: ProjectMetadata[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useProjectStore = create<ProjectState>((set) => ({
  currentProject: null,
  projectList: [],
  isLoading: false,
  error: null,

  setCurrentProject: (project) => set({ currentProject: project }),
  setProjectList: (list) => set({ projectList: list }),
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
}));
