/**
 * AI服务基类
 * 提供AI操作的统一接口
 */

import LoggerService from '../logger/winston-logger';

export interface AIServiceConfig {
  apiKey: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeout?: number;
}

export interface AIResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/**
 * AI服务抽象基类
 */
export abstract class AIService {
  protected config: AIServiceConfig;
  protected maxRetries: number = 3;
  protected retryDelay: number = 1000;

  constructor(config: AIServiceConfig) {
    this.config = config;
  }

  /**
   * 扩写段落
   */
  abstract expandParagraph(text: string, context?: string): Promise<AIResponse>;

  /**
   * 缩写段落
   */
  abstract condenseParagraph(text: string, context?: string): Promise<AIResponse>;

  /**
   * 改写段落
   */
  abstract rewriteParagraph(text: string, context?: string): Promise<AIResponse>;

  /**
   * 生成章节
   */
  abstract generateChapter(prompt: string, context?: string): Promise<AIResponse>;

  /**
   * 检查一致性
   */
  abstract checkConsistency(text: string, references: any[]): Promise<AIResponse>;

  /**
   * 重试逻辑
   */
  protected async retryOperation<T>(
    operation: () => Promise<T>,
    retries: number = this.maxRetries
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let i = 0; i < retries; i++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        LoggerService.warn(`AI操作失败，重试 ${i + 1}/${retries}`, { error: (error as Error).message });

        if (i < retries - 1) {
          await this.delay(this.retryDelay * (i + 1));
        }
      }
    }

    throw lastError;
  }

  /**
   * 延迟函数
   */
  protected delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * 超时控制
   */
  protected async withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error(`操作超时 (${timeoutMs}ms)`)), timeoutMs)
      ),
    ]);
  }
}

export default AIService;
