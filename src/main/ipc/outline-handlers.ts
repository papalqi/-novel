/**
 * 大纲管理IPC处理器
 */

import { ipcMain } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import FileService from '../services/storage/file-service';
import LoggerService from '../services/logger/winston-logger';
import { createSuccessResponse, createErrorResponse } from '../../shared/types/ipc';
import type { OutlineNode, OutlineNodeStatus } from '../../shared/types/outline';
import {
  OUTLINE_CREATE,
  OUTLINE_UPDATE,
  OUTLINE_DELETE,
  OUTLINE_GET,
  OUTLINE_ATTACH_CHAPTER,
  OUTLINE_DETACH_CHAPTER,
  OUTLINE_REORDER,
  OUTLINE_MOVE_NODE,
} from '../../shared/constants/ipc-channels';

/**
 * 在大纲树中查找节点
 */
function findNode(root: OutlineNode | null, nodeId: string): OutlineNode | null {
  if (!root) return null;
  if (root.id === nodeId) return root;

  for (const child of root.children) {
    const found = findNode(child, nodeId);
    if (found) return found;
  }

  return null;
}

/**
 * 在大纲树中查找节点的父节点
 */
function findParentNode(root: OutlineNode | null, nodeId: string): OutlineNode | null {
  if (!root) return null;

  for (const child of root.children) {
    if (child.id === nodeId) return root;
    const found = findParentNode(child, nodeId);
    if (found) return found;
  }

  return null;
}

/**
 * 从树中删除节点
 */
function removeNode(root: OutlineNode, nodeId: string): boolean {
  const index = root.children.findIndex((child) => child.id === nodeId);
  if (index !== -1) {
    root.children.splice(index, 1);
    return true;
  }

  for (const child of root.children) {
    if (removeNode(child, nodeId)) {
      return true;
    }
  }

  return false;
}

/**
 * 扁平化大纲树为数组
 */
function flattenOutline(node: OutlineNode | null): OutlineNode[] {
  if (!node) return [];

  const result: OutlineNode[] = [node];
  for (const child of node.children) {
    result.push(...flattenOutline(child));
  }

  return result;
}

/**
 * 注册大纲管理IPC处理器
 */
export function registerOutlineHandlers() {
  // 创建大纲节点
  ipcMain.handle(
    OUTLINE_CREATE,
    async (
      _event,
      req: {
        projectId: string;
        parentId: string | null;
        title: string;
        description?: string;
        status?: OutlineNodeStatus;
        order?: number;
      }
    ) => {
      try {
        LoggerService.info('创建大纲节点请求', { projectId: req.projectId, title: req.title });

        const project = await FileService.loadProject(req.projectId);
        const now = Date.now();
        const nodeId = uuidv4();

        const newNode: OutlineNode = {
          id: nodeId,
          projectId: req.projectId,
          title: req.title,
          description: req.description,
          parentId: req.parentId,
          order: req.order ?? 0,
          children: [],
          attachedChapterIds: [],
          createdAt: now,
          updatedAt: now,
          status: req.status ?? 'planned',
          metadata: {},
        };

        if (req.parentId === null) {
          // 创建根节点
          if (project.outline) {
            LoggerService.warn('项目已存在根大纲节点', { projectId: req.projectId });
            return createErrorResponse('OUTLINE_ROOT_EXISTS', '项目已存在根大纲节点');
          }
          project.outline = newNode;
        } else {
          // 添加为子节点
          if (!project.outline) {
            LoggerService.error('项目没有根大纲节点', { projectId: req.projectId });
            return createErrorResponse('OUTLINE_ROOT_NOT_FOUND', '项目没有根大纲节点');
          }

          const parentNode = findNode(project.outline, req.parentId);
          if (!parentNode) {
            LoggerService.error('父节点不存在', { parentId: req.parentId });
            return createErrorResponse('OUTLINE_PARENT_NOT_FOUND', '父节点不存在');
          }

          parentNode.children.push(newNode);
          parentNode.updatedAt = now;
        }

        project.updatedAt = now;
        await FileService.saveProject(project);

        LoggerService.info('大纲节点创建成功', { nodeId, title: req.title });
        return createSuccessResponse({ node: newNode });
      } catch (error) {
        LoggerService.error('创建大纲节点失败', error);
        return createErrorResponse('OUTLINE_CREATE_FAILED', '创建大纲节点失败', error);
      }
    }
  );

  // 更新大纲节点
  ipcMain.handle(
    OUTLINE_UPDATE,
    async (
      _event,
      req: {
        projectId: string;
        nodeId: string;
        updates: {
          title?: string;
          description?: string;
          status?: OutlineNodeStatus;
          metadata?: Record<string, any>;
        };
      }
    ) => {
      try {
        LoggerService.debug('更新大纲节点请求', { nodeId: req.nodeId });

        const project = await FileService.loadProject(req.projectId);
        if (!project.outline) {
          return createErrorResponse('OUTLINE_ROOT_NOT_FOUND', '项目没有大纲');
        }

        const node = findNode(project.outline, req.nodeId);
        if (!node) {
          return createErrorResponse('OUTLINE_NODE_NOT_FOUND', '大纲节点不存在');
        }

        // 应用更新
        if (req.updates.title !== undefined) node.title = req.updates.title;
        if (req.updates.description !== undefined) node.description = req.updates.description;
        if (req.updates.status !== undefined) node.status = req.updates.status;
        if (req.updates.metadata !== undefined) {
          node.metadata = { ...node.metadata, ...req.updates.metadata };
        }

        node.updatedAt = Date.now();
        project.updatedAt = Date.now();

        await FileService.saveProject(project);

        LoggerService.info('大纲节点更新成功', { nodeId: req.nodeId });
        return createSuccessResponse({ node });
      } catch (error) {
        LoggerService.error('更新大纲节点失败', error, { nodeId: req.nodeId });
        return createErrorResponse('OUTLINE_UPDATE_FAILED', '更新大纲节点失败', error);
      }
    }
  );

  // 删除大纲节点
  ipcMain.handle(
    OUTLINE_DELETE,
    async (
      _event,
      req: {
        projectId: string;
        nodeId: string;
      }
    ) => {
      try {
        LoggerService.info('删除大纲节点请求', { nodeId: req.nodeId });

        const project = await FileService.loadProject(req.projectId);
        if (!project.outline) {
          return createErrorResponse('OUTLINE_ROOT_NOT_FOUND', '项目没有大纲');
        }

        // 不允许删除根节点（应使用整体删除）
        if (project.outline.id === req.nodeId) {
          project.outline = null;
        } else {
          const removed = removeNode(project.outline, req.nodeId);
          if (!removed) {
            return createErrorResponse('OUTLINE_NODE_NOT_FOUND', '大纲节点不存在');
          }
        }

        project.updatedAt = Date.now();
        await FileService.saveProject(project);

        LoggerService.info('大纲节点删除成功', { nodeId: req.nodeId });
        return createSuccessResponse({ deleted: true });
      } catch (error) {
        LoggerService.error('删除大纲节点失败', error, { nodeId: req.nodeId });
        return createErrorResponse('OUTLINE_DELETE_FAILED', '删除大纲节点失败', error);
      }
    }
  );

  // 获取大纲树
  ipcMain.handle(
    OUTLINE_GET,
    async (
      _event,
      req: {
        projectId: string;
      }
    ) => {
      try {
        LoggerService.debug('获取大纲树请求', { projectId: req.projectId });

        const project = await FileService.loadProject(req.projectId);

        LoggerService.debug('大纲树获取成功', { projectId: req.projectId, hasOutline: !!project.outline });
        return createSuccessResponse({ outline: project.outline });
      } catch (error) {
        LoggerService.error('获取大纲树失败', error, { projectId: req.projectId });
        return createErrorResponse('OUTLINE_GET_FAILED', '获取大纲树失败', error);
      }
    }
  );

  // 挂载章节到大纲节点
  ipcMain.handle(
    OUTLINE_ATTACH_CHAPTER,
    async (
      _event,
      req: {
        projectId: string;
        nodeId: string;
        chapterId: string;
      }
    ) => {
      try {
        LoggerService.info('挂载章节到大纲节点', { nodeId: req.nodeId, chapterId: req.chapterId });

        const project = await FileService.loadProject(req.projectId);
        if (!project.outline) {
          return createErrorResponse('OUTLINE_ROOT_NOT_FOUND', '项目没有大纲');
        }

        const node = findNode(project.outline, req.nodeId);
        if (!node) {
          return createErrorResponse('OUTLINE_NODE_NOT_FOUND', '大纲节点不存在');
        }

        // 检查章节是否已挂载
        if (node.attachedChapterIds.includes(req.chapterId)) {
          LoggerService.warn('章节已挂载到该节点', { nodeId: req.nodeId, chapterId: req.chapterId });
          return createSuccessResponse({ node });
        }

        // 挂载章节
        node.attachedChapterIds.push(req.chapterId);
        node.updatedAt = Date.now();
        project.updatedAt = Date.now();

        await FileService.saveProject(project);

        // 更新章节的大纲关联
        try {
          const chapter = await FileService.loadChapter(req.projectId, req.chapterId);
          chapter.outlineNodeId = req.nodeId;
          chapter.updatedAt = Date.now();
          await FileService.saveChapter(req.projectId, chapter);
        } catch (error) {
          LoggerService.warn('更新章节大纲关联失败', error, { chapterId: req.chapterId });
        }

        LoggerService.info('章节挂载成功', { nodeId: req.nodeId, chapterId: req.chapterId });
        return createSuccessResponse({ node });
      } catch (error) {
        LoggerService.error('挂载章节失败', error);
        return createErrorResponse('OUTLINE_ATTACH_FAILED', '挂载章节失败', error);
      }
    }
  );

  // 从大纲节点卸载章节
  ipcMain.handle(
    OUTLINE_DETACH_CHAPTER,
    async (
      _event,
      req: {
        projectId: string;
        nodeId: string;
        chapterId: string;
      }
    ) => {
      try {
        LoggerService.info('从大纲节点卸载章节', { nodeId: req.nodeId, chapterId: req.chapterId });

        const project = await FileService.loadProject(req.projectId);
        if (!project.outline) {
          return createErrorResponse('OUTLINE_ROOT_NOT_FOUND', '项目没有大纲');
        }

        const node = findNode(project.outline, req.nodeId);
        if (!node) {
          return createErrorResponse('OUTLINE_NODE_NOT_FOUND', '大纲节点不存在');
        }

        // 卸载章节
        const index = node.attachedChapterIds.indexOf(req.chapterId);
        if (index !== -1) {
          node.attachedChapterIds.splice(index, 1);
          node.updatedAt = Date.now();
          project.updatedAt = Date.now();

          await FileService.saveProject(project);

          // 更新章节的大纲关联
          try {
            const chapter = await FileService.loadChapter(req.projectId, req.chapterId);
            chapter.outlineNodeId = undefined;
            chapter.updatedAt = Date.now();
            await FileService.saveChapter(req.projectId, chapter);
          } catch (error) {
            LoggerService.warn('更新章节大纲关联失败', error, { chapterId: req.chapterId });
          }
        }

        LoggerService.info('章节卸载成功', { nodeId: req.nodeId, chapterId: req.chapterId });
        return createSuccessResponse({ node });
      } catch (error) {
        LoggerService.error('卸载章节失败', error);
        return createErrorResponse('OUTLINE_DETACH_FAILED', '卸载章节失败', error);
      }
    }
  );

  // 重排序节点
  ipcMain.handle(
    OUTLINE_REORDER,
    async (
      _event,
      req: {
        projectId: string;
        parentId: string | null;
        nodeOrders: Array<{ nodeId: string; order: number }>;
      }
    ) => {
      try {
        LoggerService.debug('重排序大纲节点', { parentId: req.parentId });

        const project = await FileService.loadProject(req.projectId);
        if (!project.outline) {
          return createErrorResponse('OUTLINE_ROOT_NOT_FOUND', '项目没有大纲');
        }

        let parent: OutlineNode | null;
        if (req.parentId === null) {
          parent = { ...project.outline, children: [project.outline] } as any;
        } else {
          parent = findNode(project.outline, req.parentId);
          if (!parent) {
            return createErrorResponse('OUTLINE_NODE_NOT_FOUND', '父节点不存在');
          }
        }

        // 应用新的排序
        for (const { nodeId, order } of req.nodeOrders) {
          const node = findNode(project.outline, nodeId);
          if (node) {
            node.order = order;
            node.updatedAt = Date.now();
          }
        }

        // 重新排序子节点数组
        if (parent && parent.children) {
          parent.children.sort((a, b) => a.order - b.order);
        }

        project.updatedAt = Date.now();
        await FileService.saveProject(project);

        LoggerService.info('大纲节点重排序成功', { parentId: req.parentId });
        return createSuccessResponse({ outline: project.outline });
      } catch (error) {
        LoggerService.error('重排序大纲节点失败', error);
        return createErrorResponse('OUTLINE_REORDER_FAILED', '重排序失败', error);
      }
    }
  );

  // 移动节点到新父节点
  ipcMain.handle(
    OUTLINE_MOVE_NODE,
    async (
      _event,
      req: {
        projectId: string;
        nodeId: string;
        newParentId: string | null;
        newOrder?: number;
      }
    ) => {
      try {
        LoggerService.info('移动大纲节点', { nodeId: req.nodeId, newParentId: req.newParentId });

        const project = await FileService.loadProject(req.projectId);
        if (!project.outline) {
          return createErrorResponse('OUTLINE_ROOT_NOT_FOUND', '项目没有大纲');
        }

        // 不能移动根节点
        if (project.outline.id === req.nodeId) {
          return createErrorResponse('OUTLINE_CANNOT_MOVE_ROOT', '不能移动根节点');
        }

        const node = findNode(project.outline, req.nodeId);
        if (!node) {
          return createErrorResponse('OUTLINE_NODE_NOT_FOUND', '节点不存在');
        }

        // 检查是否试图移动到自己的子节点（避免循环）
        const allDescendants = flattenOutline(node);
        if (req.newParentId && allDescendants.some((n) => n.id === req.newParentId)) {
          return createErrorResponse('OUTLINE_CIRCULAR_REFERENCE', '不能移动到自己的子节点');
        }

        // 从原父节点移除
        const oldParent = findParentNode(project.outline, req.nodeId);
        if (oldParent) {
          const index = oldParent.children.findIndex((c) => c.id === req.nodeId);
          if (index !== -1) {
            oldParent.children.splice(index, 1);
          }
        }

        // 添加到新父节点
        if (req.newParentId === null) {
          // 不支持移动为新根节点
          return createErrorResponse('OUTLINE_CANNOT_MOVE_TO_ROOT', '不能移动为根节点');
        } else {
          const newParent = findNode(project.outline, req.newParentId);
          if (!newParent) {
            return createErrorResponse('OUTLINE_PARENT_NOT_FOUND', '新父节点不存在');
          }

          node.parentId = req.newParentId;
          node.order = req.newOrder ?? newParent.children.length;
          node.updatedAt = Date.now();

          newParent.children.push(node);
          newParent.children.sort((a, b) => a.order - b.order);
          newParent.updatedAt = Date.now();
        }

        project.updatedAt = Date.now();
        await FileService.saveProject(project);

        LoggerService.info('大纲节点移动成功', { nodeId: req.nodeId, newParentId: req.newParentId });
        return createSuccessResponse({ outline: project.outline });
      } catch (error) {
        LoggerService.error('移动大纲节点失败', error);
        return createErrorResponse('OUTLINE_MOVE_FAILED', '移动节点失败', error);
      }
    }
  );

  LoggerService.info('大纲管理IPC处理器注册成功');
}
