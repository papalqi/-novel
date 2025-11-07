/**
 * Markdown解析器工具
 * 支持 [[CardName]] 卡片链接语法
 */

import { Node as ProseMirrorNode, Schema } from 'prosemirror-model';
import { parseCardLinks } from '../../renderer/components/editor/card-link-node';

/**
 * 将ProseMirror文档转换为Markdown文本
 */
export function serializeToMarkdown(doc: ProseMirrorNode): string {
  const lines: string[] = [];

  doc.forEach((node) => {
    const text = serializeNode(node);
    if (text) {
      lines.push(text);
    }
  });

  return lines.join('\n\n');
}

/**
 * 序列化单个节点
 */
function serializeNode(node: ProseMirrorNode, marks: any[] = []): string {
  // 处理文本节点
  if (node.isText) {
    let text = node.text || '';

    // 应用marks
    marks.forEach((mark) => {
      if (mark.type.name === 'strong') {
        text = `**${text}**`;
      } else if (mark.type.name === 'em') {
        text = `*${text}*`;
      } else if (mark.type.name === 'code') {
        text = `\`${text}\``;
      }
    });

    return text;
  }

  // 处理卡片链接节点
  if (node.type.name === 'cardLink') {
    return `[[${node.attrs.cardName}]]`;
  }

  let result = '';

  // 处理段落
  if (node.type.name === 'paragraph') {
    const content: string[] = [];
    node.forEach((child) => {
      content.push(serializeNode(child, child.marks));
    });
    return content.join('');
  }

  // 处理标题
  if (node.type.name === 'heading') {
    const level = node.attrs.level || 1;
    const content: string[] = [];
    node.forEach((child) => {
      content.push(serializeNode(child, child.marks));
    });
    return '#'.repeat(level) + ' ' + content.join('');
  }

  // 处理列表
  if (node.type.name === 'bullet_list') {
    const items: string[] = [];
    node.forEach((child) => {
      if (child.type.name === 'list_item') {
        const itemContent: string[] = [];
        child.forEach((grandchild) => {
          itemContent.push(serializeNode(grandchild));
        });
        items.push('- ' + itemContent.join('\n  '));
      }
    });
    return items.join('\n');
  }

  if (node.type.name === 'ordered_list') {
    const items: string[] = [];
    let index = 1;
    node.forEach((child) => {
      if (child.type.name === 'list_item') {
        const itemContent: string[] = [];
        child.forEach((grandchild) => {
          itemContent.push(serializeNode(grandchild));
        });
        items.push(`${index}. ` + itemContent.join('\n   '));
        index++;
      }
    });
    return items.join('\n');
  }

  // 处理代码块
  if (node.type.name === 'code_block') {
    const content: string[] = [];
    node.forEach((child) => {
      content.push(serializeNode(child));
    });
    return '```\n' + content.join('') + '\n```';
  }

  // 处理硬换行
  if (node.type.name === 'hard_break') {
    return '  \n';
  }

  // 默认：递归处理子节点
  node.forEach((child) => {
    result += serializeNode(child, child.marks);
  });

  return result;
}

/**
 * 从Markdown文本解析为ProseMirror文档
 */
export function parseFromMarkdown(markdown: string, schema: Schema): ProseMirrorNode {
  const lines = markdown.split('\n');
  const nodes: ProseMirrorNode[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // 跳过空行
    if (!line.trim()) {
      i++;
      continue;
    }

    // 解析标题
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = parseInlineContent(headingMatch[2], schema);
      nodes.push(schema.nodes.heading.create({ level }, content));
      i++;
      continue;
    }

    // 解析代码块
    if (line.startsWith('```')) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length && lines[i].startsWith('```')) {
        i++; // 跳过结束的 ```
      }
      const text = schema.text(codeLines.join('\n'));
      nodes.push(schema.nodes.code_block.create(null, text));
      continue;
    }

    // 解析列表项
    if (line.match(/^[-*]\s+/)) {
      const listItems: ProseMirrorNode[] = [];
      while (i < lines.length && lines[i].match(/^[-*]\s+/)) {
        const itemText = lines[i].replace(/^[-*]\s+/, '');
        const content = parseInlineContent(itemText, schema);
        const paragraph = schema.nodes.paragraph.create(null, content);
        listItems.push(schema.nodes.list_item.create(null, paragraph));
        i++;
      }
      nodes.push(schema.nodes.bullet_list.create(null, listItems));
      continue;
    }

    // 解析有序列表
    if (line.match(/^\d+\.\s+/)) {
      const listItems: ProseMirrorNode[] = [];
      while (i < lines.length && lines[i].match(/^\d+\.\s+/)) {
        const itemText = lines[i].replace(/^\d+\.\s+/, '');
        const content = parseInlineContent(itemText, schema);
        const paragraph = schema.nodes.paragraph.create(null, content);
        listItems.push(schema.nodes.list_item.create(null, paragraph));
        i++;
      }
      nodes.push(schema.nodes.ordered_list.create(null, listItems));
      continue;
    }

    // 默认作为段落
    const content = parseInlineContent(line, schema);
    nodes.push(schema.nodes.paragraph.create(null, content));
    i++;
  }

  return schema.nodes.doc.create(null, nodes.length > 0 ? nodes : [schema.nodes.paragraph.create()]);
}

/**
 * 解析行内内容（包括卡片链接、加粗、斜体等）
 */
function parseInlineContent(text: string, schema: Schema): ProseMirrorNode[] {
  const nodes: ProseMirrorNode[] = [];
  let currentPos = 0;

  // 查找卡片链接
  const cardLinks = parseCardLinks(text);

  // 如果没有卡片链接，直接解析marks
  if (cardLinks.length === 0) {
    return parseMarks(text, schema);
  }

  // 处理卡片链接和普通文本的混合
  cardLinks.forEach((link) => {
    // 添加链接前的文本
    if (link.start > currentPos) {
      const beforeText = text.substring(currentPos, link.start);
      nodes.push(...parseMarks(beforeText, schema));
    }

    // 添加卡片链接节点
    if (schema.nodes.cardLink) {
      nodes.push(
        schema.nodes.cardLink.create({
          cardName: link.cardName,
          cardId: null, // 在渲染时会解析
        })
      );
    }

    currentPos = link.end;
  });

  // 添加最后的文本
  if (currentPos < text.length) {
    const afterText = text.substring(currentPos);
    nodes.push(...parseMarks(afterText, schema));
  }

  return nodes;
}

/**
 * 解析文本中的marks（加粗、斜体等）
 */
function parseMarks(text: string, schema: Schema): ProseMirrorNode[] {
  const nodes: ProseMirrorNode[] = [];

  // 简单实现：暂时不解析marks，直接返回文本
  // TODO: 实现完整的marks解析（加粗、斜体、代码等）
  if (text) {
    nodes.push(schema.text(text));
  }

  return nodes;
}

/**
 * 提取文档中的所有卡片引用
 */
export function extractCardReferences(doc: ProseMirrorNode): Array<{ cardName: string; cardId: string | null }> {
  const references: Array<{ cardName: string; cardId: string | null }> = [];

  doc.descendants((node) => {
    if (node.type.name === 'cardLink') {
      references.push({
        cardName: node.attrs.cardName,
        cardId: node.attrs.cardId,
      });
    }
  });

  return references;
}
