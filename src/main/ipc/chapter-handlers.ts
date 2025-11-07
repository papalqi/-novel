/**
 * 章节管理IPC处理器
 */

import { ipcMain } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import FileService from '../services/storage/file-service';
import SQLiteService from '../services/storage/sqlite-service';
import LoggerService from '../services/logger/winston-logger';
import { createSuccessResponse, createErrorResponse } from '../../shared/types/ipc';
import type { Chapter } from '../../shared/types/chapter';
import { CHAPTER_CREATE, CHAPTER_READ, CHAPTER_UPDATE, CHAPTER_DELETE } from '../../shared/constants/ipc-channels';
import { extractCardReferences } from '../../shared/utils/markdown-parser';

/**
 * 提取纯文本内容用于索引
 */
function extractPlainText(content: any): string {
  // 简化：从ProseMirror文档提取文本
  if (!content || !content.content) return '';

  const extractTextFromNode = (node: any): string => {
    if (node.text) return node.text;
    if (node.content) {
      return node.content.map((child: any) => extractTextFromNode(child)).join(' ');
    }
    return '';
  };

  return content.content.map(extractTextFromNode).join('\n');
}

/**
 * 统计字数
 */
function countWords(text: string): number {
  // 中英文字数统计
  const chineseCount = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const englishWords = text.replace(/[\u4e00-\u9fa5]/g, '').match(/\b\w+\b/g) || [];
  return chineseCount + englishWords.length;
}

/**
 * 注册章节管理IPC处理器
 */
export function registerChapterHandlers() {
  // 创建章节
  ipcMain.handle(CHAPTER_CREATE, async (_event, req: {
    projectId: string;
    title: string;
    order?: number;
    outlineNodeId?: string;
    creativeBrief?: string;
  }) => {
    try {
      LoggerService.info('创建章节请求', { projectId: req.projectId, title: req.title });

      const chapterId = uuidv4();
      const now = Date.now();

      const chapter: Chapter = {
        id: chapterId,
        projectId: req.projectId,
        title: req.title,
        content: { type: 'doc', content: [] }, // 空的ProseMirror文档
        creativeBrief: req.creativeBrief,
        order: req.order ?? 0,
        wordCount: 0,
        createdAt: now,
        updatedAt: now,
        outlineNodeId: req.outlineNodeId,
        linkedCardIds: [],
        version: 1,
        snapshots: [],
      };

      await FileService.saveChapter(req.projectId, chapter);
      SQLiteService.indexChapter(chapter, '');

      LoggerService.info('章节创建成功', { chapterId, title: req.title });
      return createSuccessResponse({ chapter });
    } catch (error) {
      LoggerService.error('创建章节失败', error);
      return createErrorResponse('CHAPTER_CREATE_FAILED', '创建章节失败', error);
    }
  });

  // 读取章节
  ipcMain.handle(CHAPTER_READ, async (_event, req: {
    chapterId: string;
    projectId: string;
  }) => {
    try {
      LoggerService.debug('读取章节请求', { chapterId: req.chapterId });

      const chapter = await FileService.loadChapter(req.projectId, req.chapterId);

      LoggerService.debug('章节读取成功', { chapterId: req.chapterId });
      return createSuccessResponse({ chapter });
    } catch (error) {
      LoggerService.error('读取章节失败', error, { chapterId: req.chapterId });
      return createErrorResponse('CHAPTER_READ_FAILED', '读取章节失败', error);
    }
  });

  // 更新章节
  ipcMain.handle(CHAPTER_UPDATE, async (_event, req: {
    chapterId: string;
    projectId: string;
    updates: {
      title?: string;
      content?: any;
      creativeBrief?: string;
      outlineNodeId?: string;
      linkedCardIds?: string[];
    };
    createSnapshot?: boolean;
  }) => {
    try {
      LoggerService.debug('更新章节请求', { chapterId: req.chapterId });

      const chapter = await FileService.loadChapter(req.projectId, req.chapterId);
      const oldWordCount = chapter.wordCount;

      // 应用更新
      if (req.updates.title !== undefined) chapter.title = req.updates.title;
      if (req.updates.content !== undefined) {
        chapter.content = req.updates.content;
        const plainText = extractPlainText(req.updates.content);
        chapter.wordCount = countWords(plainText);

        // 提取卡片引用
        const cardReferences = extractCardReferences(req.updates.content);
        chapter.linkedCardIds = Array.from(new Set(cardReferences.map((ref) => ref.cardId).filter(Boolean))) as string[];

        // 更新索引
        SQLiteService.indexChapter(chapter, plainText);

        // 更新卡片引用索引
        const refCounts = new Map<string, number>();
        cardReferences.forEach((ref) => {
          if (ref.cardId) {
            refCounts.set(ref.cardId, (refCounts.get(ref.cardId) || 0) + 1);
          }
        });
        const refArray = Array.from(refCounts.entries()).map(([cardId, count]) => ({ cardId, count }));
        SQLiteService.updateCardReferences(chapter.id, refArray);

        LoggerService.debug('卡片引用已更新', {
          chapterId: req.chapterId,
          cardCount: chapter.linkedCardIds.length
        });
      }
      if (req.updates.creativeBrief !== undefined) chapter.creativeBrief = req.updates.creativeBrief;
      if (req.updates.outlineNodeId !== undefined) chapter.outlineNodeId = req.updates.outlineNodeId;
      if (req.updates.linkedCardIds !== undefined) chapter.linkedCardIds = req.updates.linkedCardIds;

      chapter.updatedAt = Date.now();
      chapter.version += 1;

      await FileService.saveChapter(req.projectId, chapter);

      const wordCountDelta = chapter.wordCount - oldWordCount;

      LoggerService.info('章节更新成功', {
        chapterId: req.chapterId,
        wordCount: chapter.wordCount,
        delta: wordCountDelta
      });
      return createSuccessResponse({ chapter, wordCountDelta });
    } catch (error) {
      LoggerService.error('更新章节失败', error, { chapterId: req.chapterId });
      return createErrorResponse('CHAPTER_UPDATE_FAILED', '更新章节失败', error);
    }
  });

  // 删除章节
  ipcMain.handle(CHAPTER_DELETE, async (_event, req: {
    chapterId: string;
    projectId: string;
  }) => {
    try {
      LoggerService.info('删除章节请求', { chapterId: req.chapterId });

      await FileService.deleteChapter(req.projectId, req.chapterId);
      SQLiteService.deleteChapterIndex(req.chapterId);

      LoggerService.info('章节删除成功', { chapterId: req.chapterId });
      return createSuccessResponse({ deleted: true });
    } catch (error) {
      LoggerService.error('删除章节失败', error, { chapterId: req.chapterId });
      return createErrorResponse('CHAPTER_DELETE_FAILED', '删除章节失败', error);
    }
  });

  LoggerService.info('章节管理IPC处理器注册成功');
}
