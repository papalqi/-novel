/**
 * AI操作相关类型定义
 * 基于 specs/001-novel-editor/data-model.md
 */

/**
 * AI操作类型
 */
export type AIOperationType =
  | 'paragraph-expand' // 段落扩写
  | 'paragraph-condense' // 段落缩写
  | 'paragraph-rewrite' // 段落改写
  | 'chapter-generate' // 章节生成
  | 'outline-generate' // 大纲生成
  | 'consistency-check'; // 一致性检查（AI部分）

/**
 * AI操作状态
 */
export type AIOperationStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';

/**
 * AI操作请求
 * 追踪AI操作的历史和状态
 */
export interface AIOperationRequest {
  // 标识
  id: string; // UUID v4
  projectId: string; // 所属项目ID

  // 操作类型
  operationType: AIOperationType;

  // 输入
  input: {
    content?: string; // 输入内容（段落文本）
    creativeBrief?: string; // 创作思路（章节生成）
    contextCardIds?: string[]; // 上下文卡片
    contextChapterIds?: string[]; // 上下文章节
    templateId?: string; // 模板ID（使用模板时）

    // AI参数
    temperature?: number; // 温度参数（0-1）
    maxTokens?: number; // 最大token数
  };

  // 输出
  output?: {
    generatedContent: string; // 生成的内容
    alternativeVersions?: string[]; // 备选版本
  };

  // 状态
  status: AIOperationStatus;
  errorMessage?: string;

  // 时间和性能
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  durationMs?: number; // 耗时（毫秒）

  // 使用统计
  tokensUsed?: number; // 消耗token数
  cost?: number; // 费用（美元）

  // 用户操作
  userAction?: 'accepted' | 'rejected' | 'modified';
  finalContent?: string; // 用户最终采用的内容
}

/**
 * 一致性检查类型
 */
export type ConsistencyCheckType =
  | 'full' // 全量检查
  | 'incremental' // 增量检查
  | 'character' // 仅人物
  | 'timeline' // 仅时间线
  | 'location'; // 仅地点

/**
 * 一致性问题类型
 */
export type IssueType =
  | 'character-description-conflict' // 人物描述冲突
  | 'timeline-contradiction' // 时间线矛盾
  | 'location-description-conflict' // 地点描述冲突
  | 'character-name-inconsistency' // 人物名称不一致
  | 'missing-card-reference' // 卡片引用缺失
  | 'custom'; // 自定义问题

/**
 * 问题严重程度
 */
export type IssueSeverity = 'critical' | 'warning' | 'info';

/**
 * 问题位置
 */
export interface IssueLocation {
  chapterId: string; // 章节ID
  paragraphIndex?: number; // 段落索引（可选）
  excerptText: string; // 摘录文本（前后各50字）
}

/**
 * 一致性问题
 */
export interface ConsistencyIssue {
  id: string;
  type: IssueType;
  severity: IssueSeverity;

  // 问题描述
  title: string; // 简短标题
  description: string; // 详细描述

  // 位置信息
  locations: IssueLocation[]; // 冲突位置

  // 相关实体
  relatedCardIds: string[]; // 相关卡片

  // 建议
  suggestion?: string; // 修复建议

  // 用户操作
  status: 'unresolved' | 'resolved' | 'ignored';
  resolvedAt?: number;
}

/**
 * 一致性检查结果
 */
export interface ConsistencyCheckResult {
  // 标识
  id: string; // UUID v4
  projectId: string; // 所属项目ID

  // 检查信息
  checkType: ConsistencyCheckType;
  timestamp: number; // 检查时间

  // 检查范围
  scope: {
    chapterIds: string[]; // 检查的章节
    cardIds: string[]; // 相关卡片
  };

  // 检查结果
  issues: ConsistencyIssue[]; // 发现的问题

  // 统计
  totalIssues: number;
  criticalCount: number; // 严重问题数
  warningCount: number; // 警告数

  // 状态
  status: 'completed' | 'failed' | 'in-progress';
  errorMessage?: string; // 失败原因
}
