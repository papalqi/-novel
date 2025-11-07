/**
 * 故事模板相关类型定义
 * 基于 specs/001-novel-editor/data-model.md
 */

/**
 * 情节点
 */
export interface PlotPoint {
  id: string; // 情节点ID
  order: number; // 顺序
  title: string; // 标题
  description: string; // 描述
  category: string; // 类别（开端、发展、高潮、结局等）
  optional: boolean; // 是否可选

  // AI生成提示
  aiPromptTemplate?: string; // AI生成章节时的提示模板
}

/**
 * 故事模板
 * 预定义的叙事结构模板，用于辅助创作
 */
export interface StoryTemplate {
  // 标识
  id: string; // UUID v4

  // 基本信息
  name: string; // 模板名称，如"复仇故事"
  category: string; // 分类，如"爽文"、"悬疑"
  description: string; // 模板描述

  // 模板内容
  plotPoints: PlotPoint[]; // 情节点列表

  // 元数据
  isBuiltIn: boolean; // 是否内置模板
  createdAt: number;
  updatedAt: number;

  // 使用统计
  usageCount: number; // 使用次数
}

/**
 * 模板元数据（用于列表显示）
 */
export interface TemplateMetadata {
  id: string;
  name: string;
  category: string;
  description: string;
  plotPointCount: number;
  isBuiltIn: boolean;
  usageCount: number;
}
