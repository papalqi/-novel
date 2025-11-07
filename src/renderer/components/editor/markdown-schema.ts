/**
 * ProseMirror Markdown Schema配置
 */

import { Schema } from 'prosemirror-model';
import { schema as basicSchema } from 'prosemirror-schema-basic';
import { addListNodes } from 'prosemirror-schema-list';
import { cardLinkSpec } from './card-link-node';

/**
 * 扩展基础schema以支持Markdown和卡片链接
 */
export const markdownSchema = new Schema({
  nodes: addListNodes(basicSchema.spec.nodes, 'paragraph block*', 'block').append({
    cardLink: cardLinkSpec,
  }),
  marks: basicSchema.spec.marks,
});

export default markdownSchema;
