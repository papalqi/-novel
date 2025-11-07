/**
 * 卡片链接输入插件
 * 监测 [[ 语法并提供自动完成
 */

import { Plugin, PluginKey, EditorState, Transaction } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import type { Card } from '../../../shared/types/card';

export interface CardSuggestion {
  card: Card;
  matchScore: number;
}

export interface CardLinkInputState {
  active: boolean;
  from: number;
  to: number;
  query: string;
  suggestions: CardSuggestion[];
}

export const cardLinkInputKey = new PluginKey<CardLinkInputState>('cardLinkInput');

/**
 * 创建卡片链接输入插件
 */
export function createCardLinkInputPlugin(options: {
  getCards: () => Card[];
  onInsert?: (cardName: string, cardId: string) => void;
}) {
  return new Plugin<CardLinkInputState>({
    key: cardLinkInputKey,

    state: {
      init() {
        return {
          active: false,
          from: 0,
          to: 0,
          query: '',
          suggestions: [],
        };
      },

      apply(tr: Transaction, state: CardLinkInputState): CardLinkInputState {
        // 检查是否有输入变化
        if (!tr.docChanged && !tr.selectionSet) {
          return state;
        }

        const { selection } = tr;
        const { $from } = selection;

        // 确保光标在文本节点中
        if (!$from.parent.isTextblock) {
          return { active: false, from: 0, to: 0, query: '', suggestions: [] };
        }

        // 获取光标前的文本
        const textBefore = $from.parent.textContent.slice(0, $from.parentOffset);
        const match = textBefore.match(/\[\[([^\]]*)?$/);

        if (match) {
          // 找到了 [[ 开头的文本
          const query = match[1] || '';
          const from = $from.pos - match[0].length + 2; // +2 to skip [[
          const to = $from.pos;

          // 搜索匹配的卡片
          const suggestions = searchCards(options.getCards(), query);

          return {
            active: true,
            from,
            to,
            query,
            suggestions,
          };
        }

        // 没有找到 [[ 语法
        return { active: false, from: 0, to: 0, query: '', suggestions: [] };
      },
    },

    props: {
      handleKeyDown(view: EditorView, event: KeyboardEvent) {
        const state = cardLinkInputKey.getState(view.state);
        if (!state || !state.active || state.suggestions.length === 0) {
          return false;
        }

        // 处理 Escape 键
        if (event.key === 'Escape') {
          view.dispatch(view.state.tr.setMeta(cardLinkInputKey, { dismiss: true }));
          return true;
        }

        // 处理 Enter 键选择第一个建议
        if (event.key === 'Enter' && state.suggestions.length > 0) {
          event.preventDefault();
          insertCardLink(view, state.suggestions[0].card, state);
          return true;
        }

        return false;
      },
    },
  });
}

/**
 * 搜索匹配的卡片
 */
function searchCards(cards: Card[], query: string): CardSuggestion[] {
  if (!query.trim()) {
    // 返回最近使用的卡片
    return cards.slice(0, 10).map((card) => ({ card, matchScore: 1 }));
  }

  const lowerQuery = query.toLowerCase();
  const suggestions: CardSuggestion[] = [];

  for (const card of cards) {
    const nameLower = card.name.toLowerCase();
    const descLower = card.description.toLowerCase();

    let matchScore = 0;

    // 名称完全匹配
    if (nameLower === lowerQuery) {
      matchScore = 100;
    }
    // 名称开头匹配
    else if (nameLower.startsWith(lowerQuery)) {
      matchScore = 80;
    }
    // 名称包含
    else if (nameLower.includes(lowerQuery)) {
      matchScore = 60;
    }
    // 描述包含
    else if (descLower.includes(lowerQuery)) {
      matchScore = 40;
    }
    // 标签匹配
    else if (card.tags.some((tag) => tag.toLowerCase().includes(lowerQuery))) {
      matchScore = 50;
    }

    if (matchScore > 0) {
      suggestions.push({ card, matchScore });
    }
  }

  // 按匹配分数排序
  suggestions.sort((a, b) => b.matchScore - a.matchScore);

  return suggestions.slice(0, 10);
}

/**
 * 插入卡片链接
 */
export function insertCardLink(view: EditorView, card: Card, state: CardLinkInputState) {
  const { tr, schema } = view.state;

  // 删除 [[ 和查询文本
  const deleteFrom = state.from - 2; // -2 to include [[
  const deleteTo = state.to;

  // 创建卡片链接节点
  const cardLinkNode = schema.nodes.cardLink?.create({
    cardName: card.name,
    cardId: card.id,
  });

  if (!cardLinkNode) {
    console.error('cardLink node type not found in schema');
    return;
  }

  // 应用事务
  view.dispatch(
    tr
      .delete(deleteFrom, deleteTo)
      .insert(deleteFrom, cardLinkNode)
      .setMeta(cardLinkInputKey, { dismiss: true })
  );

  view.focus();
}
