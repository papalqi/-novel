/**
 * 项目相关类型定义
 * 基于 specs/001-novel-editor/data-model.md
 */

import type { Chapter } from './chapter';
import type { Card } from './card';
import type { OutlineNode } from './outline';
import type { StoryTemplate } from './template';

/**
 * 小说项目
 * 项目是顶层容器，包含所有章节、卡片、大纲和配置
 */
export interface NovelProject {
  // 元数据
  id: string; // UUID v4
  schemaVersion: string; // 数据格式版本，如 "1.0.0"

  // 基本信息
  name: string; // 项目名称，1-100字符
  description?: string; // 项目描述，最多500字符
  author?: string; // 作者名称
  genre?: string; // 类型（如"玄幻"、"都市"）

  // 时间戳
  createdAt: number; // Unix时间戳（毫秒）
  updatedAt: number; // 最后修改时间
  lastOpenedAt?: number; // 最后打开时间

  // 统计信息
  totalWordCount: number; // 总字数（缓存值）
  chapterCount: number; // 章节数量

  // 配置
  settings: ProjectSettings; // 项目级配置

  // 关系
  chapters: Chapter[]; // 章节列表
  cards: Card[]; // 卡片库
  outline: OutlineNode | null; // 大纲树根节点
  templates: StoryTemplate[]; // 项目自定义模板
}

/**
 * 项目配置
 */
export interface ProjectSettings {
  // AI配置
  aiProvider: 'claude' | 'openai' | 'custom';
  aiModel?: string; // 如 "claude-3-sonnet"
  aiApiKey?: string; // 加密存储

  // 编辑器配置
  autoSave: boolean; // 默认true
  autoSaveInterval: number; // 秒，默认2
  fontSize: number; // 字体大小，默认16
  lineHeight: number; // 行高，默认1.6

  // 功能开关
  enableConsistencyCheck: boolean; // 默认true
  enableAIAssistant: boolean; // 默认true

  // 导出配置
  exportFormat: 'txt' | 'md' | 'both'; // 默认both
}

/**
 * 项目元数据（用于列表显示，不含完整内容）
 */
export interface ProjectMetadata {
  id: string;
  name: string;
  description?: string;
  author?: string;
  genre?: string;
  totalWordCount: number;
  chapterCount: number;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt?: number;
}

/**
 * 默认项目配置
 */
export const DEFAULT_PROJECT_SETTINGS: ProjectSettings = {
  aiProvider: 'openai',
  autoSave: true,
  autoSaveInterval: 2,
  fontSize: 16,
  lineHeight: 1.6,
  enableConsistencyCheck: true,
  enableAIAssistant: true,
  exportFormat: 'both',
};
