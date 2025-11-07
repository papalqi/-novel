/**
 * AI操作IPC处理器
 */

import { ipcMain } from 'electron';
import FileService from '../services/storage/file-service';
import LoggerService from '../services/logger/winston-logger';
import { createSuccessResponse, createErrorResponse } from '../../shared/types/ipc';
import { OpenAIAdapter } from '../services/ai/openai-adapter';
import { AnthropicAdapter } from '../services/ai/anthropic-adapter';
import type { AIService } from '../services/ai/ai-service';
import {
  AI_EXPAND,
  AI_CONDENSE,
  AI_REWRITE,
  AI_GENERATE_CHAPTER,
  AI_CHECK_CONSISTENCY,
} from '../../shared/constants/ipc-channels';

// AI服务实例缓存
let aiServiceInstance: AIService | null = null;

/**
 * 获取AI服务实例
 */
async function getAIService(projectId: string): Promise<AIService> {
  if (aiServiceInstance) {
    return aiServiceInstance;
  }

  try {
    const project = await FileService.loadProject(projectId);
    const { aiProvider, aiApiKey, aiModel } = project.settings;

    if (!aiApiKey) {
      throw new Error('未配置AI API密钥');
    }

    const config = {
      apiKey: aiApiKey,
      model: aiModel,
      temperature: 0.7,
      maxTokens: 2000,
      timeout: 30000,
    };

    if (aiProvider === 'openai') {
      aiServiceInstance = new OpenAIAdapter(config);
    } else if (aiProvider === 'claude') {
      aiServiceInstance = new AnthropicAdapter(config);
    } else {
      throw new Error(`不支持的AI提供商: ${aiProvider}`);
    }

    return aiServiceInstance;
  } catch (error) {
    LoggerService.error('获取AI服务失败', error);
    throw error;
  }
}

/**
 * 注册AI操作IPC处理器
 */
export function registerAIHandlers() {
  // 扩写段落
  ipcMain.handle(
    AI_EXPAND,
    async (
      _event,
      req: {
        projectId: string;
        text: string;
        context?: string;
      }
    ) => {
      try {
        LoggerService.info('AI扩写请求', { textLength: req.text.length });

        const aiService = await getAIService(req.projectId);
        const result = await aiService.expandParagraph(req.text, req.context);

        LoggerService.info('AI扩写完成', {
          inputLength: req.text.length,
          outputLength: result.content.length,
          tokens: result.usage?.totalTokens,
        });

        return createSuccessResponse(result);
      } catch (error) {
        LoggerService.error('AI扩写失败', error);
        return createErrorResponse('AI_EXPAND_FAILED', 'AI扩写失败', error);
      }
    }
  );

  // 缩写段落
  ipcMain.handle(
    AI_CONDENSE,
    async (
      _event,
      req: {
        projectId: string;
        text: string;
        context?: string;
      }
    ) => {
      try {
        LoggerService.info('AI缩写请求', { textLength: req.text.length });

        const aiService = await getAIService(req.projectId);
        const result = await aiService.condenseParagraph(req.text, req.context);

        LoggerService.info('AI缩写完成', {
          inputLength: req.text.length,
          outputLength: result.content.length,
          tokens: result.usage?.totalTokens,
        });

        return createSuccessResponse(result);
      } catch (error) {
        LoggerService.error('AI缩写失败', error);
        return createErrorResponse('AI_CONDENSE_FAILED', 'AI缩写失败', error);
      }
    }
  );

  // 改写段落
  ipcMain.handle(
    AI_REWRITE,
    async (
      _event,
      req: {
        projectId: string;
        text: string;
        context?: string;
      }
    ) => {
      try {
        LoggerService.info('AI改写请求', { textLength: req.text.length });

        const aiService = await getAIService(req.projectId);
        const result = await aiService.rewriteParagraph(req.text, req.context);

        LoggerService.info('AI改写完成', {
          inputLength: req.text.length,
          outputLength: result.content.length,
          tokens: result.usage?.totalTokens,
        });

        return createSuccessResponse(result);
      } catch (error) {
        LoggerService.error('AI改写失败', error);
        return createErrorResponse('AI_REWRITE_FAILED', 'AI改写失败', error);
      }
    }
  );

  // 生成章节
  ipcMain.handle(
    AI_GENERATE_CHAPTER,
    async (
      _event,
      req: {
        projectId: string;
        prompt: string;
        context?: string;
      }
    ) => {
      try {
        LoggerService.info('AI生成章节请求', { prompt: req.prompt });

        const aiService = await getAIService(req.projectId);
        const result = await aiService.generateChapter(req.prompt, req.context);

        LoggerService.info('AI生成章节完成', {
          outputLength: result.content.length,
          tokens: result.usage?.totalTokens,
        });

        return createSuccessResponse(result);
      } catch (error) {
        LoggerService.error('AI生成章节失败', error);
        return createErrorResponse('AI_GENERATE_FAILED', 'AI生成章节失败', error);
      }
    }
  );

  // 一致性检查
  ipcMain.handle(
    AI_CHECK_CONSISTENCY,
    async (
      _event,
      req: {
        projectId: string;
        text: string;
        references: any[];
      }
    ) => {
      try {
        LoggerService.info('AI一致性检查请求', { textLength: req.text.length, refCount: req.references.length });

        const aiService = await getAIService(req.projectId);
        const result = await aiService.checkConsistency(req.text, req.references);

        LoggerService.info('AI一致性检查完成', {
          tokens: result.usage?.totalTokens,
        });

        return createSuccessResponse(result);
      } catch (error) {
        LoggerService.error('AI一致性检查失败', error);
        return createErrorResponse('AI_CHECK_FAILED', 'AI一致性检查失败', error);
      }
    }
  );

  LoggerService.info('AI操作IPC处理器注册成功');
}
