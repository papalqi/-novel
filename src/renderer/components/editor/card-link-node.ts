/**
 * 卡片链接节点定义
 * 支持 [[CardName]] 语法
 */

import { Node as ProseMirrorNode, NodeSpec } from 'prosemirror-model';

/**
 * 卡片链接节点规范
 */
export const cardLinkSpec: NodeSpec = {
  inline: true,
  group: 'inline',
  attrs: {
    cardName: { default: '' },
    cardId: { default: null },
  },
  parseDOM: [
    {
      tag: 'span[data-card-link]',
      getAttrs: (dom) => {
        const element = dom as HTMLElement;
        return {
          cardName: element.getAttribute('data-card-name') || '',
          cardId: element.getAttribute('data-card-id') || null,
        };
      },
    },
  ],
  toDOM: (node: ProseMirrorNode) => {
    return [
      'span',
      {
        'data-card-link': 'true',
        'data-card-name': node.attrs.cardName,
        'data-card-id': node.attrs.cardId,
        class: 'card-link',
      },
      node.attrs.cardName,
    ];
  },
};

/**
 * 从文本中解析卡片链接 [[CardName]]
 */
export function parseCardLinks(text: string): Array<{ start: number; end: number; cardName: string }> {
  const regex = /\[\[([^\]]+)\]\]/g;
  const matches: Array<{ start: number; end: number; cardName: string }> = [];
  let match;

  while ((match = regex.exec(text)) !== null) {
    matches.push({
      start: match.index,
      end: match.index + match[0].length,
      cardName: match[1].trim(),
    });
  }

  return matches;
}

/**
 * 将卡片链接转换为Markdown文本
 */
export function cardLinkToMarkdown(cardName: string): string {
  return `[[${cardName}]]`;
}

/**
 * 检查节点是否为卡片链接
 */
export function isCardLinkNode(node: ProseMirrorNode): boolean {
  return node.type.name === 'cardLink';
}
