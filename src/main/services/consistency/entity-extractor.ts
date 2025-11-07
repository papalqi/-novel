/**
 * 实体识别服务
 * 从章节中提取人物、地点、事件等实体
 */

import type { Card } from '../../../shared/types/models';

export interface ExtractedEntity {
  type: 'character' | 'location' | 'item' | 'event';
  name: string;
  mentions: Array<{
    chapterId: string;
    context: string;
    position: number;
  }>;
  attributes: Map<string, Set<string>>; // 属性 -> 值的集合
}

export interface EntityExtractionResult {
  entities: ExtractedEntity[];
  cardReferences: Map<string, string[]>; // 卡片ID -> 章节IDs
}

/**
 * 从文本中提取实体
 */
export function extractEntities(chapters: Array<{ id: string; content: string }>, cards: Card[]): EntityExtractionResult {
  const entities: ExtractedEntity[] = [];
  const cardReferences = new Map<string, string[]>();

  // 从卡片创建实体模板
  const entityTemplates = new Map<string, ExtractedEntity>();
  for (const card of cards) {
    const entity: ExtractedEntity = {
      type: card.type as 'character' | 'location' | 'item',
      name: card.name,
      mentions: [],
      attributes: new Map(),
    };

    // 提取卡片属性
    if (card.type === 'character' && 'age' in card) {
      if (card.age) entity.attributes.set('age', new Set([String(card.age)]));
      if ('gender' in card && card.gender) entity.attributes.set('gender', new Set([card.gender]));
      if ('appearance' in card && card.appearance) entity.attributes.set('appearance', new Set([card.appearance]));
    } else if (card.type === 'location' && 'locationType' in card) {
      if (card.locationType) entity.attributes.set('type', new Set([card.locationType]));
      if ('climate' in card && card.climate) entity.attributes.set('climate', new Set([card.climate]));
    } else if (card.type === 'item' && 'itemType' in card) {
      if (card.itemType) entity.attributes.set('type', new Set([card.itemType]));
    }

    entityTemplates.set(card.name.toLowerCase(), entity);
  }

  // 在章节中查找实体提及
  for (const chapter of chapters) {
    const content = chapter.content;

    // 查找卡片引用 [[CardName]]
    const cardLinkRegex = /\[\[([^\]]+)\]\]/g;
    let match;
    while ((match = cardLinkRegex.exec(content)) !== null) {
      const cardName = match[1];
      const cardNameLower = cardName.toLowerCase();

      if (entityTemplates.has(cardNameLower)) {
        const entity = entityTemplates.get(cardNameLower)!;
        entity.mentions.push({
          chapterId: chapter.id,
          context: extractContext(content, match.index, 50),
          position: match.index,
        });

        // 记录卡片引用
        const card = cards.find((c) => c.name.toLowerCase() === cardNameLower);
        if (card) {
          if (!cardReferences.has(card.id)) {
            cardReferences.set(card.id, []);
          }
          if (!cardReferences.get(card.id)!.includes(chapter.id)) {
            cardReferences.get(card.id)!.push(chapter.id);
          }
        }
      }
    }

    // 也查找未使用[[]]语法的直接提及
    for (const [name, entity] of entityTemplates) {
      const regex = new RegExp(`\\b${escapeRegex(entity.name)}\\b`, 'gi');
      let match;
      while ((match = regex.exec(content)) !== null) {
        // 检查这不是已经在[[]]中的
        const before = content.substring(Math.max(0, match.index - 2), match.index);
        const after = content.substring(match.index + match[0].length, match.index + match[0].length + 2);
        if (!(before === '[[' && after === ']]')) {
          entity.mentions.push({
            chapterId: chapter.id,
            context: extractContext(content, match.index, 50),
            position: match.index,
          });
        }
      }
    }
  }

  // 将模板转换为实体列表（只包含有提及的）
  for (const entity of entityTemplates.values()) {
    if (entity.mentions.length > 0) {
      entities.push(entity);
    }
  }

  return {
    entities,
    cardReferences,
  };
}

/**
 * 提取上下文
 */
function extractContext(text: string, position: number, radius: number): string {
  const start = Math.max(0, position - radius);
  const end = Math.min(text.length, position + radius);
  let context = text.substring(start, end);

  if (start > 0) context = '...' + context;
  if (end < text.length) context = context + '...';

  return context;
}

/**
 * 转义正则表达式特殊字符
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
