/**
 * 项目管理IPC处理器
 */

import { ipcMain } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import FileService from '../services/storage/file-service';
import LoggerService from '../services/logger/winston-logger';
import { createSuccessResponse, createErrorResponse } from '../../shared/types/ipc';
import type { NovelProject, ProjectMetadata, DEFAULT_PROJECT_SETTINGS } from '../../shared/types/project';
import { PROJECT_CREATE, PROJECT_OPEN, PROJECT_LIST, PROJECT_UPDATE } from '../../shared/constants/ipc-channels';

/**
 * 注册项目管理IPC处理器
 */
export function registerProjectHandlers() {
  // 创建项目
  ipcMain.handle(PROJECT_CREATE, async (_event, req: {
    name: string;
    description?: string;
    author?: string;
    genre?: string;
  }) => {
    try {
      LoggerService.info('创建项目请求', { name: req.name });

      const projectId = uuidv4();
      const now = Date.now();

      const project: NovelProject = {
        id: projectId,
        schemaVersion: '1.0.0',
        name: req.name,
        description: req.description,
        author: req.author,
        genre: req.genre,
        createdAt: now,
        updatedAt: now,
        totalWordCount: 0,
        chapterCount: 0,
        settings: {
          aiProvider: 'openai',
          autoSave: true,
          autoSaveInterval: 2,
          fontSize: 16,
          lineHeight: 1.6,
          enableConsistencyCheck: true,
          enableAIAssistant: true,
          exportFormat: 'both',
        },
        chapters: [],
        cards: [],
        outline: null,
        templates: [],
      };

      await FileService.createProjectDirectories(projectId);
      await FileService.saveProject(project);

      LoggerService.info('项目创建成功', { projectId, name: req.name });
      return createSuccessResponse({ project });
    } catch (error) {
      LoggerService.error('创建项目失败', error);
      return createErrorResponse('PROJECT_CREATE_FAILED', '创建项目失败', error);
    }
  });

  // 打开项目
  ipcMain.handle(PROJECT_OPEN, async (_event, req: { projectId: string }) => {
    try {
      LoggerService.info('打开项目请求', { projectId: req.projectId });

      const project = await FileService.loadProject(req.projectId);
      project.lastOpenedAt = Date.now();
      await FileService.saveProject(project);

      LoggerService.info('项目打开成功', { projectId: req.projectId, name: project.name });
      return createSuccessResponse({ project, recentChapters: [] });
    } catch (error) {
      LoggerService.error('打开项目失败', error, { projectId: req.projectId });
      return createErrorResponse('PROJECT_OPEN_FAILED', '打开项目失败', error);
    }
  });

  // 列出所有项目
  ipcMain.handle(PROJECT_LIST, async () => {
    try {
      LoggerService.debug('列出项目请求');

      const projectIds = await FileService.listProjects();
      const projects: ProjectMetadata[] = [];

      for (const projectId of projectIds) {
        try {
          const project = await FileService.loadProject(projectId);
          projects.push({
            id: project.id,
            name: project.name,
            description: project.description,
            author: project.author,
            genre: project.genre,
            totalWordCount: project.totalWordCount,
            chapterCount: project.chapterCount,
            createdAt: project.createdAt,
            updatedAt: project.updatedAt,
            lastOpenedAt: project.lastOpenedAt,
          });
        } catch (error) {
          LoggerService.warn('加载项目元数据失败', { projectId });
        }
      }

      // 按最后打开时间排序
      projects.sort((a, b) => (b.lastOpenedAt || 0) - (a.lastOpenedAt || 0));

      LoggerService.debug('列出项目成功', { count: projects.length });
      return createSuccessResponse({ projects });
    } catch (error) {
      LoggerService.error('列出项目失败', error);
      return createErrorResponse('PROJECT_LIST_FAILED', '列出项目失败', error);
    }
  });

  // 更新项目
  ipcMain.handle(PROJECT_UPDATE, async (_event, req: {
    projectId: string;
    updates: Partial<NovelProject>;
  }) => {
    try {
      LoggerService.info('更新项目请求', { projectId: req.projectId });

      const project = await FileService.loadProject(req.projectId);
      Object.assign(project, req.updates);
      project.updatedAt = Date.now();
      await FileService.saveProject(project);

      LoggerService.info('项目更新成功', { projectId: req.projectId });
      return createSuccessResponse({ project });
    } catch (error) {
      LoggerService.error('更新项目失败', error, { projectId: req.projectId });
      return createErrorResponse('PROJECT_UPDATE_FAILED', '更新项目失败', error);
    }
  });

  LoggerService.info('项目管理IPC处理器注册成功');
}
