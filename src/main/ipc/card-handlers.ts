/**
 * 卡片管理IPC处理器
 */

import { ipcMain } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import FileService from '../services/storage/file-service';
import SQLiteService from '../services/storage/sqlite-service';
import LoggerService from '../services/logger/winston-logger';
import { createSuccessResponse, createErrorResponse } from '../../shared/types/ipc';
import type { Card, CardType } from '../../shared/types/card';
import {
  CARD_CREATE,
  CARD_READ,
  CARD_UPDATE,
  CARD_DELETE,
  CARD_LIST,
  CARD_SEARCH,
} from '../../shared/constants/ipc-channels';

/**
 * 注册卡片管理IPC处理器
 */
export function registerCardHandlers() {
  // 创建卡片
  ipcMain.handle(CARD_CREATE, async (_event, req: {
    projectId: string;
    type: CardType;
    name: string;
    description: string;
    attributes?: Record<string, any>;
    tags?: string[];
  }) => {
    try {
      LoggerService.info('创建卡片请求', { projectId: req.projectId, type: req.type, name: req.name });

      const cardId = uuidv4();
      const now = Date.now();

      const card: Card = {
        id: cardId,
        projectId: req.projectId,
        type: req.type,
        name: req.name,
        description: req.description,
        tags: req.tags || [],
        createdAt: now,
        updatedAt: now,
        attributes: req.attributes || {},
      } as Card;

      await FileService.saveCard(req.projectId, card);
      SQLiteService.indexCard(card);

      LoggerService.info('卡片创建成功', { cardId, type: req.type, name: req.name });
      return createSuccessResponse({ card });
    } catch (error) {
      LoggerService.error('创建卡片失败', error);
      return createErrorResponse('CARD_CREATE_FAILED', '创建卡片失败', error);
    }
  });

  // 读取卡片
  ipcMain.handle(CARD_READ, async (_event, req: {
    cardId: string;
    projectId: string;
  }) => {
    try {
      LoggerService.debug('读取卡片请求', { cardId: req.cardId });

      const card = await FileService.loadCard(req.projectId, req.cardId);

      LoggerService.debug('卡片读取成功', { cardId: req.cardId });
      return createSuccessResponse({ card });
    } catch (error) {
      LoggerService.error('读取卡片失败', error, { cardId: req.cardId });
      return createErrorResponse('CARD_READ_FAILED', '读取卡片失败', error);
    }
  });

  // 更新卡片
  ipcMain.handle(CARD_UPDATE, async (_event, req: {
    cardId: string;
    projectId: string;
    updates: {
      name?: string;
      description?: string;
      attributes?: Record<string, any>;
      tags?: string[];
    };
  }) => {
    try {
      LoggerService.debug('更新卡片请求', { cardId: req.cardId });

      const card = await FileService.loadCard(req.projectId, req.cardId);

      // 应用更新
      if (req.updates.name !== undefined) card.name = req.updates.name;
      if (req.updates.description !== undefined) card.description = req.updates.description;
      if (req.updates.attributes !== undefined) {
        card.attributes = { ...card.attributes, ...req.updates.attributes };
      }
      if (req.updates.tags !== undefined) card.tags = req.updates.tags;

      card.updatedAt = Date.now();

      await FileService.saveCard(req.projectId, card);
      SQLiteService.indexCard(card);

      LoggerService.info('卡片更新成功', { cardId: req.cardId, name: card.name });
      return createSuccessResponse({ card });
    } catch (error) {
      LoggerService.error('更新卡片失败', error, { cardId: req.cardId });
      return createErrorResponse('CARD_UPDATE_FAILED', '更新卡片失败', error);
    }
  });

  // 删除卡片
  ipcMain.handle(CARD_DELETE, async (_event, req: {
    cardId: string;
    projectId: string;
  }) => {
    try {
      LoggerService.info('删除卡片请求', { cardId: req.cardId });

      await FileService.deleteCard(req.projectId, req.cardId);
      SQLiteService.deleteCardIndex(req.cardId);

      LoggerService.info('卡片删除成功', { cardId: req.cardId });
      return createSuccessResponse({ deleted: true });
    } catch (error) {
      LoggerService.error('删除卡片失败', error, { cardId: req.cardId });
      return createErrorResponse('CARD_DELETE_FAILED', '删除卡片失败', error);
    }
  });

  // 列出项目的所有卡片
  ipcMain.handle(CARD_LIST, async (_event, req: {
    projectId: string;
    type?: CardType;
  }) => {
    try {
      LoggerService.debug('列出卡片请求', { projectId: req.projectId, type: req.type });

      const allCards = SQLiteService.getCardsByProject(req.projectId);
      const cards = req.type
        ? allCards.filter((card) => card.type === req.type)
        : allCards;

      LoggerService.debug('列出卡片成功', { count: cards.length });
      return createSuccessResponse({ cards });
    } catch (error) {
      LoggerService.error('列出卡片失败', error, { projectId: req.projectId });
      return createErrorResponse('CARD_LIST_FAILED', '列出卡片失败', error);
    }
  });

  // 搜索卡片
  ipcMain.handle(CARD_SEARCH, async (_event, req: {
    projectId: string;
    query: string;
  }) => {
    try {
      LoggerService.debug('搜索卡片请求', { projectId: req.projectId, query: req.query });

      const cards = SQLiteService.searchCards(req.projectId, req.query);

      LoggerService.debug('搜索卡片成功', { count: cards.length });
      return createSuccessResponse({ cards });
    } catch (error) {
      LoggerService.error('搜索卡片失败', error, { projectId: req.projectId, query: req.query });
      return createErrorResponse('CARD_SEARCH_FAILED', '搜索卡片失败', error);
    }
  });

  LoggerService.info('卡片管理IPC处理器注册成功');
}
