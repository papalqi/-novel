/**
 * 章节相关类型定义
 * 基于 specs/001-novel-editor/data-model.md
 */

/**
 * ProseMirror文档结构
 */
export interface ProseMirrorDoc {
  type: 'doc';
  content: ProseMirrorNode[];
}

/**
 * ProseMirror节点
 */
export interface ProseMirrorNode {
  type: string; // 节点类型
  attrs?: Record<string, any>; // 节点属性
  content?: ProseMirrorNode[]; // 子节点
  marks?: Mark[]; // 标记（加粗、斜体等）
  text?: string; // 文本内容（文本节点）
}

/**
 * ProseMirror标记
 */
export interface Mark {
  type: string; // 标记类型
  attrs?: Record<string, any>; // 标记属性
}

/**
 * 章节
 * 章节是写作的基本单元，包含实际内容和元数据
 */
export interface Chapter {
  // 标识
  id: string; // UUID v4
  projectId: string; // 所属项目ID

  // 内容
  title: string; // 章节标题，1-200字符
  content: ProseMirrorDoc; // ProseMirror文档JSON
  creativeBrief?: string; // 创作思路，最多2000字符

  // 元数据
  order: number; // 排序序号，从0开始
  wordCount: number; // 字数统计（缓存）

  // 时间戳
  createdAt: number;
  updatedAt: number;

  // 关系
  outlineNodeId?: string; // 关联的大纲节点ID
  linkedCardIds: string[]; // 引用的卡片ID列表

  // 版本控制
  version: number; // 版本号，每次修改+1
  snapshots: ChapterSnapshot[]; // 历史快照（可选）
}

/**
 * 章节快照
 */
export interface ChapterSnapshot {
  version: number; // 快照版本号
  content: ProseMirrorDoc; // 快照内容
  timestamp: number; // 创建时间
  reason: 'manual' | 'auto' | 'ai-generated'; // 快照原因
}

/**
 * 章节元数据（用于列表显示）
 */
export interface ChapterMetadata {
  id: string;
  projectId: string;
  title: string;
  wordCount: number;
  order: number;
  createdAt: number;
  updatedAt: number;
  outlineNodeId?: string;
}
