/**
 * 故事模板IPC处理器
 */

import { ipcMain } from 'electron';
import LoggerService from '../services/logger/winston-logger';
import { createSuccessResponse, createErrorResponse } from '../../shared/types/ipc';
import { BUILT_IN_TEMPLATES, getTemplateById, getAllCategories } from '../data/built-in-templates';
import { buildOutlineGenerationPrompt, parseOutlineJSON } from '../services/ai/prompts/outline-generation';
import { OpenAIAdapter } from '../services/ai/openai-adapter';
import { AnthropicAdapter } from '../services/ai/anthropic-adapter';
import type { AIService } from '../services/ai/ai-service';
import FileService from '../services/storage/file-service';
import {
  TEMPLATE_LIST,
  TEMPLATE_GET,
  AI_GENERATE_OUTLINE,
} from '../../shared/constants/ipc-channels';

/**
 * 注册模板管理IPC处理器
 */
export function registerTemplateHandlers() {
  // 列出所有模板
  ipcMain.handle(
    TEMPLATE_LIST,
    async (
      _event,
      req?: {
        category?: string;
      }
    ) => {
      try {
        LoggerService.info('获取模板列表', { category: req?.category });

        let templates = BUILT_IN_TEMPLATES;
        if (req?.category) {
          templates = templates.filter((t) => t.category === req.category);
        }

        const categories = getAllCategories();

        return createSuccessResponse({
          templates,
          categories,
        });
      } catch (error) {
        LoggerService.error('获取模板列表失败', error);
        return createErrorResponse('TEMPLATE_LIST_FAILED', '获取模板列表失败', error);
      }
    }
  );

  // 获取单个模板
  ipcMain.handle(
    TEMPLATE_GET,
    async (
      _event,
      req: {
        templateId: string;
      }
    ) => {
      try {
        LoggerService.info('获取模板详情', { templateId: req.templateId });

        const template = getTemplateById(req.templateId);

        if (!template) {
          return createErrorResponse('TEMPLATE_NOT_FOUND', '模板不存在');
        }

        return createSuccessResponse({ template });
      } catch (error) {
        LoggerService.error('获取模板详情失败', error);
        return createErrorResponse('TEMPLATE_GET_FAILED', '获取模板详情失败', error);
      }
    }
  );

  // 生成大纲（基于模板）
  ipcMain.handle(
    AI_GENERATE_OUTLINE,
    async (
      _event,
      req: {
        projectId: string;
        templateId: string;
        premise: Record<string, string>;
      }
    ) => {
      try {
        LoggerService.info('生成大纲', { templateId: req.templateId });

        // 获取模板
        const template = getTemplateById(req.templateId);
        if (!template) {
          return createErrorResponse('TEMPLATE_NOT_FOUND', '模板不存在');
        }

        // 获取AI服务
        const project = await FileService.loadProject(req.projectId);
        const { aiProvider, aiApiKey, aiModel } = project.settings;

        if (!aiApiKey) {
          return createErrorResponse('AI_NOT_CONFIGURED', '未配置AI API密钥');
        }

        const config = {
          apiKey: aiApiKey,
          model: aiModel,
          temperature: 0.7,
          maxTokens: 4000,
          timeout: 60000,
        };

        let aiService: AIService;
        if (aiProvider === 'openai') {
          aiService = new OpenAIAdapter(config);
        } else if (aiProvider === 'claude') {
          aiService = new AnthropicAdapter(config);
        } else {
          return createErrorResponse('UNSUPPORTED_AI_PROVIDER', `不支持的AI提供商: ${aiProvider}`);
        }

        // 构建提示词
        const prompt = buildOutlineGenerationPrompt({
          template,
          premise: req.premise,
        });

        // 调用AI生成大纲
        const result = await aiService.generateChapter(prompt); // 复用 generateChapter 方法

        // 解析大纲JSON
        const outline = parseOutlineJSON(result.content);

        LoggerService.info('大纲生成完成', {
          templateId: req.templateId,
          nodeCount: countNodes(outline),
          tokens: result.usage?.totalTokens,
        });

        return createSuccessResponse({
          outline,
          usage: result.usage,
        });
      } catch (error) {
        LoggerService.error('生成大纲失败', error);
        return createErrorResponse('OUTLINE_GENERATE_FAILED', '生成大纲失败', error);
      }
    }
  );

  LoggerService.info('模板管理IPC处理器注册成功');
}

/**
 * 计算大纲节点数量
 */
function countNodes(node: any): number {
  let count = 1;
  if (node.children) {
    for (const child of node.children) {
      count += countNodes(child);
    }
  }
  return count;
}
