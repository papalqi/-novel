/**
 * 卡片链接装饰插件
 * 提供高亮渲染和样式
 */

import { Plugin, PluginKey } from 'prosemirror-state';
import { Decoration, DecorationSet } from 'prosemirror-view';
import { Node as ProseMirrorNode } from 'prosemirror-model';
import type { CardType } from '../../../shared/types/card';

export const cardLinkDecorationKey = new PluginKey('cardLinkDecoration');

/**
 * 根据卡片类型获取颜色
 */
function getCardTypeColor(cardType: CardType | undefined): string {
  switch (cardType) {
    case 'character':
      return '#007aff'; // 蓝色 - 人物
    case 'location':
      return '#34c759'; // 绿色 - 地点
    case 'item':
      return '#ff9500'; // 橙色 - 物品
    case 'skill':
      return '#af52de'; // 紫色 - 技能
    default:
      return '#8e8e93'; // 灰色 - 自定义
  }
}

/**
 * 创建卡片链接装饰插件
 */
export function createCardLinkDecorationPlugin(options?: { getCardType?: (cardId: string) => CardType | undefined }) {
  return new Plugin({
    key: cardLinkDecorationKey,

    state: {
      init(_, state) {
        return findCardLinkDecorations(state.doc, options?.getCardType);
      },

      apply(tr, oldSet, oldState, newState) {
        // 如果文档没有变化，返回旧的装饰集
        if (!tr.docChanged) {
          return oldSet.map(tr.mapping, tr.doc);
        }

        // 重新计算装饰
        return findCardLinkDecorations(newState.doc, options?.getCardType);
      },
    },

    props: {
      decorations(state) {
        return this.getState(state);
      },
    },
  });
}

/**
 * 查找文档中的所有卡片链接并创建装饰
 */
function findCardLinkDecorations(
  doc: ProseMirrorNode,
  getCardType?: (cardId: string) => CardType | undefined
): DecorationSet {
  const decorations: Decoration[] = [];

  doc.descendants((node, pos) => {
    if (node.type.name === 'cardLink') {
      const cardId = node.attrs.cardId;
      const cardType = getCardType ? getCardType(cardId) : undefined;
      const color = getCardTypeColor(cardType);

      // 创建装饰
      decorations.push(
        Decoration.node(pos, pos + node.nodeSize, {
          class: 'card-link-decorated',
          style: `
            color: ${color};
            font-weight: 500;
            text-decoration: none;
            border-bottom: 1px solid ${color};
            cursor: pointer;
            padding: 0 2px;
            border-radius: 2px;
            transition: background-color 0.2s ease;
          `,
        })
      );
    }
  });

  return DecorationSet.create(doc, decorations);
}

/**
 * 注入全局CSS样式
 */
export function injectCardLinkStyles() {
  if (typeof document === 'undefined') return;

  const styleId = 'card-link-styles';
  if (document.getElementById(styleId)) return;

  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = `
    .card-link-decorated:hover {
      background-color: rgba(0, 122, 255, 0.1);
    }

    .card-link {
      color: #007aff;
      font-weight: 500;
      cursor: pointer;
      text-decoration: none;
      border-bottom: 1px solid #007aff;
      padding: 0 2px;
      border-radius: 2px;
      transition: background-color 0.2s ease;
    }

    .card-link:hover {
      background-color: rgba(0, 122, 255, 0.1);
    }
  `;

  document.head.appendChild(style);
}
