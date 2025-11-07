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
import { buildChapterGenerationPrompt } from '../services/ai/prompts/chapter-generation';
import { extractEntities } from '../services/consistency/entity-extractor';
import { runRuleEngine } from '../services/consistency/rule-engine';
import { runSemanticCheck } from '../services/consistency/llm-checker';
import type { Card, OutlineNode, Chapter } from '../../shared/types/models';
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
        brief: string;
        cardIds?: string[];
        outlineNodeId?: string;
        previousChapters?: string[];
        style?: {
          tone?: string;
          pov?: string;
          length?: 'short' | 'medium' | 'long';
        };
      }
    ) => {
      try {
        LoggerService.info('AI生成章节请求', { brief: req.brief });

        // 加载项目数据
        const project = await FileService.loadProject(req.projectId);

        // 加载关联的卡片
        let cards: Card[] = [];
        if (req.cardIds && req.cardIds.length > 0) {
          cards = await Promise.all(
            req.cardIds.map(async (cardId) => {
              try {
                return await FileService.loadCard(req.projectId, cardId);
              } catch (error) {
                LoggerService.warn(`无法加载卡片 ${cardId}`, error);
                return null;
              }
            })
          ).then((results) => results.filter((c): c is Card => c !== null));
        }

        // 查找大纲节点
        let outlineNode: OutlineNode | undefined;
        if (req.outlineNodeId && project.outline) {
          const findNode = (node: OutlineNode, id: string): OutlineNode | undefined => {
            if (node.id === id) return node;
            for (const child of node.children || []) {
              const found = findNode(child, id);
              if (found) return found;
            }
            return undefined;
          };
          outlineNode = findNode(project.outline, req.outlineNodeId);
        }

        // 构建生成上下文
        const prompt = buildChapterGenerationPrompt({
          brief: req.brief,
          cards,
          outlineNode,
          previousChapters: req.previousChapters,
          style: req.style,
        });

        const aiService = await getAIService(req.projectId);
        const result = await aiService.generateChapter(prompt);

        LoggerService.info('AI生成章节完成', {
          outputLength: result.content.length,
          cardCount: cards.length,
          hasOutline: !!outlineNode,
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
        chapterIds?: string[];
        useAI?: boolean;
      }
    ) => {
      try {
        LoggerService.info('一致性检查请求', { chapterIds: req.chapterIds, useAI: req.useAI });

        // 加载项目数据
        const project = await FileService.loadProject(req.projectId);

        // 确定要检查的章节
        const chapterIdsToCheck = req.chapterIds || project.chapters.map((c) => c.id);

        // 加载章节内容
        const chapters = await Promise.all(
          chapterIdsToCheck.map(async (id) => {
            try {
              const chapter = await FileService.loadChapter(req.projectId, id);
              return {
                id: chapter.id,
                title: chapter.title,
                content: chapter.content,
              };
            } catch (error) {
              LoggerService.warn(`无法加载章节 ${id}`, error);
              return null;
            }
          })
        ).then((results) =>
          results.filter((c): c is { id: string; title: string; content: string } => c !== null)
        );

        // 加载所有卡片
        const cards = await Promise.all(
          project.chapters
            .flatMap((c) => c.cards || [])
            .filter((id, index, self) => self.indexOf(id) === index) // 去重
            .map(async (cardId) => {
              try {
                return await FileService.loadCard(req.projectId, cardId);
              } catch (error) {
                return null;
              }
            })
        ).then((results) => results.filter((c): c is Card => c !== null));

        // 1. 提取实体
        const { entities } = extractEntities(chapters, cards);

        // 2. 运行规则引擎
        const ruleIssues = runRuleEngine(entities);

        LoggerService.info('规则引擎检查完成', { issueCount: ruleIssues.length });

        let semanticIssues: any[] = [];

        // 3. 如果启用AI，运行语义检查
        if (req.useAI) {
          try {
            const aiService = await getAIService(req.projectId);
            semanticIssues = await runSemanticCheck(aiService, { chapters, cards });
            LoggerService.info('AI语义检查完成', { issueCount: semanticIssues.length });
          } catch (error) {
            LoggerService.warn('AI语义检查失败，继续使用规则引擎结果', error);
          }
        }

        // 合并问题
        const allIssues = [...ruleIssues, ...semanticIssues];

        LoggerService.info('一致性检查完成', {
          totalIssues: allIssues.length,
          ruleIssues: ruleIssues.length,
          semanticIssues: semanticIssues.length,
        });

        return createSuccessResponse({
          issues: allIssues,
          stats: {
            chaptersChecked: chapters.length,
            entitiesFound: entities.length,
            issuesFound: allIssues.length,
          },
        });
      } catch (error) {
        LoggerService.error('一致性检查失败', error);
        return createErrorResponse('AI_CHECK_FAILED', '一致性检查失败', error);
      }
    }
  );

  LoggerService.info('AI操作IPC处理器注册成功');
}
