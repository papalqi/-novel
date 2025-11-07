/**
 * 大纲相关类型定义
 * 基于 specs/001-novel-editor/data-model.md
 */

/**
 * 大纲节点状态
 */
export type OutlineNodeStatus = 'planned' | 'in-progress' | 'completed';

/**
 * 大纲节点
 * 大纲形成树状结构，指导章节创作
 */
export interface OutlineNode {
  // 标识
  id: string; // UUID v4
  projectId: string; // 所属项目ID

  // 内容
  title: string; // 节点标题，1-200字符
  description?: string; // 节点描述，最多2000字符

  // 树形结构
  parentId: string | null; // 父节点ID，根节点为null
  order: number; // 同级节点排序
  children: OutlineNode[]; // 子节点

  // 关系
  attachedChapterIds: string[]; // 挂载的章节ID

  // 元数据
  createdAt: number;
  updatedAt: number;

  // 状态
  status: OutlineNodeStatus;

  // 扩展
  metadata: {
    color?: string; // 节点颜色标记
    icon?: string; // 图标（emoji或图标名）
    estimatedWordCount?: number; // 预计字数
    [key: string]: any; // 其他元数据
  };
}

/**
 * 大纲节点元数据（用于列表显示）
 */
export interface OutlineNodeMetadata {
  id: string;
  projectId: string;
  title: string;
  parentId: string | null;
  order: number;
  status: OutlineNodeStatus;
  attachedChapterCount: number;
}
