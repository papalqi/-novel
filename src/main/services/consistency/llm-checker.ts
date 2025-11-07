/**
 * LLM辅助一致性检查
 * 检测语义矛盾，如性格描述冲突、情节逻辑问题等
 */

import type { AIService } from '../ai/ai-service';
import type { Card } from '../../../shared/types/models';
import type { ConsistencyIssue } from './rule-engine';

export interface SemanticCheckContext {
  chapters: Array<{ id: string; title: string; content: string }>;
  cards: Card[];
}

/**
 * 构建一致性检查提示词
 */
export function buildConsistencyCheckPrompt(context: SemanticCheckContext): string {
  const parts: string[] = [];

  parts.push('你是一位专业的小说编辑，请分析以下内容中的一致性问题。');
  parts.push('');

  // 卡片信息
  if (context.cards.length > 0) {
    parts.push('## 设定卡片');
    parts.push('');
    for (const card of context.cards) {
      parts.push(`### ${card.name} (${card.type})`);
      if (card.description) {
        parts.push(card.description);
      }
      parts.push('');
    }
  }

  // 章节内容
  parts.push('## 章节内容');
  parts.push('');
  for (const chapter of context.chapters) {
    parts.push(`### ${chapter.title}`);
    parts.push(chapter.content.substring(0, 1000)); // 限制长度
    if (chapter.content.length > 1000) {
      parts.push('...(内容已截断)');
    }
    parts.push('');
  }

  // 检查要求
  parts.push('## 检查要求');
  parts.push('');
  parts.push('请仔细分析以上内容，查找以下类型的一致性问题：');
  parts.push('1. **人物性格矛盾**：同一人物在不同章节中表现出矛盾的性格特征');
  parts.push('2. **设定冲突**：章节内容与卡片设定不一致');
  parts.push('3. **情节逻辑问题**：时间线混乱、因果关系矛盾');
  parts.push('4. **描述不一致**：对同一事物的描述前后矛盾');
  parts.push('');
  parts.push('对于每个问题，请提供：');
  parts.push('- 问题类型');
  parts.push('- 严重程度（高/中/低）');
  parts.push('- 详细描述');
  parts.push('- 涉及的章节');
  parts.push('- 修改建议');
  parts.push('');
  parts.push('请以JSON数组格式返回问题列表：');
  parts.push('```json');
  parts.push('[');
  parts.push('  {');
  parts.push('    "type": "character_conflict",');
  parts.push('    "severity": "high",');
  parts.push('    "entity": "角色名",');
  parts.push('    "description": "问题描述",');
  parts.push('    "chapters": ["章节1", "章节2"],');
  parts.push('    "suggestion": "修改建议"');
  parts.push('  }');
  parts.push(']');
  parts.push('```');

  return parts.join('\n');
}

/**
 * 解析LLM返回的问题列表
 */
export function parseConsistencyIssues(response: string): ConsistencyIssue[] {
  const issues: ConsistencyIssue[] = [];

  try {
    // 尝试从响应中提取JSON
    const jsonMatch = response.match(/```json\n?([\s\S]*?)\n?```/);
    const jsonText = jsonMatch ? jsonMatch[1] : response;

    const rawIssues = JSON.parse(jsonText);

    for (const raw of rawIssues) {
      const issue: ConsistencyIssue = {
        id: `llm-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        type: 'semantic_conflict',
        severity: mapSeverity(raw.severity),
        entity: raw.entity || '未知',
        description: raw.description || '',
        locations: [], // LLM检查不提供具体位置
        suggestion: raw.suggestion,
      };
      issues.push(issue);
    }
  } catch (error) {
    // 如果解析失败，返回原始响应作为单个问题
    issues.push({
      id: `llm-error-${Date.now()}`,
      type: 'semantic_conflict',
      severity: 'medium',
      entity: '全局',
      description: '一致性检查返回：' + response.substring(0, 500),
      locations: [],
    });
  }

  return issues;
}

/**
 * 映射严重程度
 */
function mapSeverity(severity: string): 'high' | 'medium' | 'low' {
  const s = severity?.toLowerCase();
  if (s === 'high' || s === '高') return 'high';
  if (s === 'low' || s === '低') return 'low';
  return 'medium';
}

/**
 * 使用AI服务进行语义检查
 */
export async function runSemanticCheck(
  aiService: AIService,
  context: SemanticCheckContext
): Promise<ConsistencyIssue[]> {
  const prompt = buildConsistencyCheckPrompt(context);

  try {
    // 构建参考信息
    const references = context.cards.map((card) => ({
      name: card.name,
      description: card.description || '',
    }));

    const combinedText = context.chapters.map((c) => c.content).join('\n\n');

    const result = await aiService.checkConsistency(combinedText, references);
    return parseConsistencyIssues(result.content);
  } catch (error) {
    console.error('语义检查失败:', error);
    return [];
  }
}
