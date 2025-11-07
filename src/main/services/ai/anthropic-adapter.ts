/**
 * Anthropic (Claude) 适配器
 */

import { AIService, AIServiceConfig, AIResponse } from './ai-service';
import LoggerService from '../logger/winston-logger';

export class AnthropicAdapter extends AIService {
  private baseURL: string = 'https://api.anthropic.com/v1';

  constructor(config: AIServiceConfig) {
    super(config);
  }

  async expandParagraph(text: string, context?: string): Promise<AIResponse> {
    const prompt = `请扩写以下段落，使其更加详细和生动。保持原文的风格和语气。

${context ? `上下文：\n${context}\n\n` : ''}原文：
${text}

扩写后的段落：`;

    return this.retryOperation(() =>
      this.withTimeout(this.callAPI(prompt), this.config.timeout || 30000)
    );
  }

  async condenseParagraph(text: string, context?: string): Promise<AIResponse> {
    const prompt = `请缩写以下段落，保留核心信息。保持原文的风格和语气。

${context ? `上下文：\n${context}\n\n` : ''}原文：
${text}

缩写后的段落：`;

    return this.retryOperation(() =>
      this.withTimeout(this.callAPI(prompt), this.config.timeout || 30000)
    );
  }

  async rewriteParagraph(text: string, context?: string): Promise<AIResponse> {
    const prompt = `请改写以下段落，使用不同的表达方式但保持相同的意思。

${context ? `上下文：\n${context}\n\n` : ''}原文：
${text}

改写后的段落：`;

    return this.retryOperation(() =>
      this.withTimeout(this.callAPI(prompt), this.config.timeout || 30000)
    );
  }

  async generateChapter(prompt: string, context?: string): Promise<AIResponse> {
    const fullPrompt = `${context ? `背景信息：\n${context}\n\n` : ''}创作要求：
${prompt}

请根据以上要求创作一个章节：`;

    return this.retryOperation(() =>
      this.withTimeout(this.callAPI(fullPrompt), this.config.timeout || 60000)
    );
  }

  async checkConsistency(text: string, references: any[]): Promise<AIResponse> {
    const refsText = references.map((ref) => `- ${ref.name}: ${ref.description}`).join('\n');

    const prompt = `请检查以下文本中的一致性问题，参考提供的卡片信息：

参考卡片：
${refsText}

文本内容：
${text}

请指出任何与参考卡片信息不一致的地方：`;

    return this.retryOperation(() =>
      this.withTimeout(this.callAPI(prompt), this.config.timeout || 30000)
    );
  }

  private async callAPI(prompt: string): Promise<AIResponse> {
    try {
      const response = await fetch(`${this.baseURL}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.config.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.config.model || 'claude-3-sonnet-20240229',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: this.config.maxTokens ?? 2000,
          temperature: this.config.temperature ?? 0.7,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Anthropic API错误: ${response.status} - ${error}`);
      }

      const data = await response.json();

      return {
        content: data.content[0]?.text || '',
        usage: {
          promptTokens: data.usage?.input_tokens || 0,
          completionTokens: data.usage?.output_tokens || 0,
          totalTokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
        },
      };
    } catch (error) {
      LoggerService.error('Anthropic API调用失败', error);
      throw error;
    }
  }
}

export default AnthropicAdapter;
