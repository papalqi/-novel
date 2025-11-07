/**
 * 搜索功能IPC处理器
 */

import { ipcMain } from 'electron';
import SQLiteService from '../services/storage/sqlite-service';
import FileService from '../services/storage/file-service';
import LoggerService from '../services/logger/winston-logger';
import { createSuccessResponse, createErrorResponse } from '../../shared/types/ipc';
import {
  SEARCH_GLOBAL,
  SEARCH_CHAPTERS,
  SEARCH_CARDS,
} from '../../shared/constants/ipc-channels';

/**
 * 注册搜索功能IPC处理器
 */
export function registerSearchHandlers() {
  // 全局搜索
  ipcMain.handle(
    SEARCH_GLOBAL,
    async (
      _event,
      req: {
        projectId: string;
        query: string;
        limit?: number;
      }
    ) => {
      try {
        LoggerService.info('全局搜索', { query: req.query });

        const limit = req.limit || 50;

        // 搜索章节
        const chapterResults = SQLiteService.searchChapters(req.query, limit);

        // 搜索卡片
        const cardResults = SQLiteService.searchCards(req.query, limit);

        // 合并结果并按相关性排序
        const results = [
          ...chapterResults.map((r) => ({
            type: 'chapter' as const,
            id: r.id,
            title: r.title,
            snippet: r.snippet,
            relevance: r.rank,
          })),
          ...cardResults.map((r) => ({
            type: 'card' as const,
            id: r.id,
            title: r.name,
            snippet: r.snippet,
            relevance: r.rank,
          })),
        ].sort((a, b) => (b.relevance || 0) - (a.relevance || 0));

        LoggerService.info('全局搜索完成', {
          query: req.query,
          totalResults: results.length,
          chapterResults: chapterResults.length,
          cardResults: cardResults.length,
        });

        return createSuccessResponse({
          results,
          stats: {
            total: results.length,
            chapters: chapterResults.length,
            cards: cardResults.length,
          },
        });
      } catch (error) {
        LoggerService.error('全局搜索失败', error);
        return createErrorResponse('SEARCH_FAILED', '全局搜索失败', error);
      }
    }
  );

  // 章节搜索
  ipcMain.handle(
    SEARCH_CHAPTERS,
    async (
      _event,
      req: {
        projectId: string;
        query: string;
        limit?: number;
      }
    ) => {
      try {
        LoggerService.info('章节搜索', { query: req.query });

        const limit = req.limit || 50;
        const results = SQLiteService.searchChapters(req.query, limit);

        LoggerService.info('章节搜索完成', { query: req.query, resultCount: results.length });

        return createSuccessResponse({
          results: results.map((r) => ({
            id: r.id,
            title: r.title,
            snippet: r.snippet,
            relevance: r.rank,
          })),
        });
      } catch (error) {
        LoggerService.error('章节搜索失败', error);
        return createErrorResponse('SEARCH_CHAPTERS_FAILED', '章节搜索失败', error);
      }
    }
  );

  // 卡片搜索
  ipcMain.handle(
    SEARCH_CARDS,
    async (
      _event,
      req: {
        projectId: string;
        query: string;
        type?: string;
        limit?: number;
      }
    ) => {
      try {
        LoggerService.info('卡片搜索', { query: req.query, type: req.type });

        const limit = req.limit || 50;
        let results = SQLiteService.searchCards(req.query, limit);

        // 按类型过滤
        if (req.type) {
          results = results.filter((r) => r.type === req.type);
        }

        LoggerService.info('卡片搜索完成', { query: req.query, resultCount: results.length });

        return createSuccessResponse({
          results: results.map((r) => ({
            id: r.id,
            name: r.name,
            type: r.type,
            snippet: r.snippet,
            relevance: r.rank,
          })),
        });
      } catch (error) {
        LoggerService.error('卡片搜索失败', error);
        return createErrorResponse('SEARCH_CARDS_FAILED', '卡片搜索失败', error);
      }
    }
  );

  LoggerService.info('搜索功能IPC处理器注册成功');
}
