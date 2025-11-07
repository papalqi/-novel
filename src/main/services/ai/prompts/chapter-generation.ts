/**
 * AI章节生成提示词模板
 */

import { Card, OutlineNode } from '../../../../shared/types/models';

export interface ChapterGenerationContext {
  brief: string;
  cards?: Card[];
  outlineNode?: OutlineNode;
  previousChapters?: string[];
  style?: {
    tone?: string;
    pov?: string;
    length?: 'short' | 'medium' | 'long';
  };
}

/**
 * 构建章节生成提示词
 */
export function buildChapterGenerationPrompt(context: ChapterGenerationContext): string {
  const parts: string[] = [];

  // 基础指令
  parts.push('你是一位专业的小说作家助手。请根据以下信息生成一个章节的内容。');
  parts.push('');

  // 创作思路
  parts.push('## 创作思路');
  parts.push(context.brief);
  parts.push('');

  // 卡片上下文
  if (context.cards && context.cards.length > 0) {
    parts.push('## 相关信息卡片');
    parts.push('');
    for (const card of context.cards) {
      parts.push(`### ${card.name} (${getCardTypeLabel(card.type)})`);
      if (card.description) {
        parts.push(card.description);
      }
      parts.push('属性：');
      parts.push(formatCardAttributes(card));
      parts.push('');
    }
  }

  // 大纲上下文
  if (context.outlineNode) {
    parts.push('## 大纲位置');
    parts.push(`节点：${context.outlineNode.title}`);
    if (context.outlineNode.description) {
      parts.push(`描述：${context.outlineNode.description}`);
    }
    if (context.outlineNode.notes) {
      parts.push(`备注：${context.outlineNode.notes}`);
    }
    parts.push('');
  }

  // 前文摘要
  if (context.previousChapters && context.previousChapters.length > 0) {
    parts.push('## 前文要点');
    parts.push('以下是之前章节的重要内容，请保持故事连贯性：');
    parts.push('');
    context.previousChapters.forEach((summary, index) => {
      parts.push(`章节 ${index + 1}：${summary}`);
    });
    parts.push('');
  }

  // 写作风格
  if (context.style) {
    parts.push('## 写作要求');
    if (context.style.tone) {
      parts.push(`- 语气风格：${context.style.tone}`);
    }
    if (context.style.pov) {
      parts.push(`- 叙述视角：${context.style.pov}`);
    }
    if (context.style.length) {
      const lengthGuide = {
        short: '800-1500字',
        medium: '1500-3000字',
        long: '3000-5000字',
      };
      parts.push(`- 目标长度：${lengthGuide[context.style.length]}`);
    }
    parts.push('');
  }

  // 生成指令
  parts.push('## 生成要求');
  parts.push('1. 使用Markdown格式输出');
  parts.push('2. 确保情节与提供的卡片信息一致');
  parts.push('3. 保持角色性格和设定的连贯性');
  parts.push('4. 使用生动的描写和对话推动情节');
  parts.push('5. 在适当位置使用[[卡片名]]语法引用卡片');
  parts.push('');
  parts.push('请开始生成章节内容：');

  return parts.join('\n');
}

/**
 * 获取卡片类型标签
 */
function getCardTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    character: '人物',
    location: '地点',
    item: '物品',
    skill: '技能',
  };
  return labels[type] || type;
}

/**
 * 格式化卡片属性
 */
function formatCardAttributes(card: Card): string {
  const lines: string[] = [];

  switch (card.type) {
    case 'character':
      if ('age' in card && card.age) lines.push(`- 年龄：${card.age}`);
      if ('gender' in card && card.gender) lines.push(`- 性别：${card.gender}`);
      if ('appearance' in card && card.appearance) lines.push(`- 外貌：${card.appearance}`);
      if ('personality' in card && card.personality) lines.push(`- 性格：${card.personality}`);
      if ('background' in card && card.background) lines.push(`- 背景：${card.background}`);
      break;

    case 'location':
      if ('locationType' in card && card.locationType) lines.push(`- 类型：${card.locationType}`);
      if ('climate' in card && card.climate) lines.push(`- 气候：${card.climate}`);
      if ('features' in card && card.features) lines.push(`- 特征：${card.features}`);
      break;

    case 'item':
      if ('itemType' in card && card.itemType) lines.push(`- 类型：${card.itemType}`);
      if ('appearance' in card && card.appearance) lines.push(`- 外观：${card.appearance}`);
      if ('properties' in card && card.properties) lines.push(`- 属性：${card.properties}`);
      break;

    case 'skill':
      if ('skillType' in card && card.skillType) lines.push(`- 类型：${card.skillType}`);
      if ('effect' in card && card.effect) lines.push(`- 效果：${card.effect}`);
      if ('cost' in card && card.cost) lines.push(`- 消耗：${card.cost}`);
      break;
  }

  return lines.join('\n');
}
