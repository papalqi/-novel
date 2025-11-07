# 数据模型设计：AI驱动的小说创作编辑器

**项目**: 001-novel-editor | **日期**: 2025-11-07 | **版本**: 1.0.0

## 概述

本文档定义小说编辑器的核心数据实体、关系和验证规则。所有实体采用TypeScript接口定义，支持JSON序列化和SQLite索引。

## 核心设计原则

1. **不可变性**: 编辑操作生成新版本，保留历史记录
2. **类型安全**: 严格TypeScript类型定义，运行时验证
3. **序列化友好**: 所有实体可JSON序列化，支持文件存储
4. **索引优化**: 关键字段支持SQLite全文搜索
5. **版本兼容**: 包含schema版本，支持数据迁移

---

## 实体定义

### 1. NovelProject (小说项目)

项目是顶层容器，包含所有章节、卡片、大纲和配置。

```typescript
interface NovelProject {
  // 元数据
  id: string;                    // UUID v4
  schemaVersion: string;         // 数据格式版本，如 "1.0.0"

  // 基本信息
  name: string;                  // 项目名称，1-100字符
  description?: string;          // 项目描述，最多500字符
  author?: string;               // 作者名称
  genre?: string;                // 类型（如"玄幻"、"都市"）

  // 时间戳
  createdAt: number;             // Unix时间戳（毫秒）
  updatedAt: number;             // 最后修改时间
  lastOpenedAt?: number;         // 最后打开时间

  // 统计信息
  totalWordCount: number;        // 总字数（缓存值）
  chapterCount: number;          // 章节数量

  // 配置
  settings: ProjectSettings;     // 项目级配置

  // 关系
  chapters: Chapter[];           // 章节列表
  cards: Card[];                 // 卡片库
  outline: OutlineNode | null;   // 大纲树根节点
  templates: StoryTemplate[];    // 项目自定义模板
}

interface ProjectSettings {
  // AI配置
  aiProvider: 'claude' | 'openai' | 'custom';
  aiModel?: string;              // 如 "claude-3-sonnet"
  aiApiKey?: string;             // 加密存储

  // 编辑器配置
  autoSave: boolean;             // 默认true
  autoSaveInterval: number;      // 秒，默认2
  fontSize: number;              // 字体大小，默认16
  lineHeight: number;            // 行高，默认1.6

  // 功能开关
  enableConsistencyCheck: boolean;  // 默认true
  enableAIAssistant: boolean;       // 默认true

  // 导出配置
  exportFormat: 'txt' | 'md' | 'both';  // 默认both
}
```

**验证规则**:
- `name`: 必填，长度1-100
- `schemaVersion`: 必须符合semver格式
- `totalWordCount`: 非负整数
- `settings.autoSaveInterval`: 范围1-60秒

---

### 2. Chapter (章节)

章节是写作的基本单元，包含实际内容和元数据。

```typescript
interface Chapter {
  // 标识
  id: string;                    // UUID v4
  projectId: string;             // 所属项目ID

  // 内容
  title: string;                 // 章节标题，1-200字符
  content: ProseMirrorDoc;       // ProseMirror文档JSON
  creativeBrief?: string;        // 创作思路，最多2000字符

  // 元数据
  order: number;                 // 排序序号，从0开始
  wordCount: number;             // 字数统计（缓存）

  // 时间戳
  createdAt: number;
  updatedAt: number;

  // 关系
  outlineNodeId?: string;        // 关联的大纲节点ID
  linkedCardIds: string[];       // 引用的卡片ID列表

  // 版本控制
  version: number;               // 版本号，每次修改+1
  snapshots: ChapterSnapshot[];  // 历史快照（可选）
}

interface ProseMirrorDoc {
  type: 'doc';
  content: ProseMirrorNode[];    // ProseMirror节点数组
}

interface ProseMirrorNode {
  type: string;                  // 节点类型
  attrs?: Record<string, any>;   // 节点属性
  content?: ProseMirrorNode[];   // 子节点
  marks?: Mark[];                // 标记（加粗、斜体等）
  text?: string;                 // 文本内容（文本节点）
}

interface Mark {
  type: string;                  // 标记类型
  attrs?: Record<string, any>;   // 标记属性
}

interface ChapterSnapshot {
  version: number;               // 快照版本号
  content: ProseMirrorDoc;       // 快照内容
  timestamp: number;             // 创建时间
  reason: 'manual' | 'auto' | 'ai-generated';  // 快照原因
}
```

**验证规则**:
- `title`: 必填，长度1-200
- `order`: 非负整数，同一项目内唯一
- `content`: 必须是合法的ProseMirrorDoc
- `linkedCardIds`: 必须引用存在的卡片

---

### 3. Card (卡片基类)

卡片是可复用的参考对象，支持多种类型。

```typescript
// 基础卡片接口
interface CardBase {
  // 标识
  id: string;                    // UUID v4
  projectId: string;             // 所属项目ID
  type: CardType;                // 卡片类型

  // 基本信息
  name: string;                  // 名称，1-100字符
  description: string;           // 描述，最多5000字符
  tags: string[];                // 标签，用于分类

  // 元数据
  createdAt: number;
  updatedAt: number;

  // 自定义属性（类型特定）
  attributes: Record<string, AttributeValue>;
}

type CardType = 'character' | 'location' | 'item' | 'skill' | 'custom';

type AttributeValue =
  | string
  | number
  | boolean
  | string[]    // 多选
  | null;

// 人物卡
interface CharacterCard extends CardBase {
  type: 'character';
  attributes: {
    // 基础属性
    fullName?: string;           // 全名
    aliases?: string[];          // 别名
    age?: number;                // 年龄
    gender?: string;             // 性别
    occupation?: string;         // 职业

    // 外貌
    appearance?: string;         // 外貌描述
    height?: string;             // 身高

    // 性格特征
    personality?: string;        // 性格描述
    motivation?: string;         // 动机

    // 关系
    relationships?: string;      // 人物关系描述

    // 扩展属性（用户自定义）
    [key: string]: AttributeValue;
  };
}

// 地点卡
interface LocationCard extends CardBase {
  type: 'location';
  attributes: {
    locationType?: string;       // 地点类型（城市、建筑等）
    geography?: string;          // 地理位置
    climate?: string;            // 气候
    population?: number;         // 人口
    culture?: string;            // 文化特征
    notableFeatures?: string[];  // 显著特征

    [key: string]: AttributeValue;
  };
}

// 物品卡
interface ItemCard extends CardBase {
  type: 'item';
  attributes: {
    itemType?: string;           // 物品类型
    rarity?: string;             // 稀有度
    owner?: string;              // 持有者
    origin?: string;             // 来源
    abilities?: string[];        // 能力/功能

    [key: string]: AttributeValue;
  };
}

// 技能卡
interface SkillCard extends CardBase {
  type: 'skill';
  attributes: {
    skillType?: string;          // 技能类型
    level?: string;              // 等级
    requirements?: string;       // 要求
    effects?: string;            // 效果
    cooldown?: string;           // 冷却时间

    [key: string]: AttributeValue;
  };
}

// 自定义卡片
interface CustomCard extends CardBase {
  type: 'custom';
  customTypeName: string;        // 自定义类型名称
  attributes: Record<string, AttributeValue>;
}

type Card = CharacterCard | LocationCard | ItemCard | SkillCard | CustomCard;
```

**验证规则**:
- `name`: 必填，长度1-100
- `description`: 最多5000字符
- `tags`: 每个标签长度1-30，最多20个标签
- `attributes`: 值必须匹配AttributeValue类型

---

### 4. OutlineNode (大纲节点)

大纲形成树状结构，指导章节创作。

```typescript
interface OutlineNode {
  // 标识
  id: string;                    // UUID v4
  projectId: string;             // 所属项目ID

  // 内容
  title: string;                 // 节点标题，1-200字符
  description?: string;          // 节点描述，最多2000字符

  // 树形结构
  parentId: string | null;       // 父节点ID，根节点为null
  order: number;                 // 同级节点排序
  children: OutlineNode[];       // 子节点

  // 关系
  attachedChapterIds: string[];  // 挂载的章节ID

  // 元数据
  createdAt: number;
  updatedAt: number;

  // 状态
  status: 'planned' | 'in-progress' | 'completed';

  // 扩展
  metadata: {
    color?: string;              // 节点颜色标记
    icon?: string;               // 图标（emoji或图标名）
    estimatedWordCount?: number; // 预计字数
    [key: string]: any;          // 其他元数据
  };
}
```

**验证规则**:
- `title`: 必填，长度1-200
- `order`: 非负整数，同一父节点下唯一
- `parentId`: 必须引用存在的节点或为null
- 不允许循环引用
- 最大层级深度: 10层

---

### 5. StoryTemplate (故事模板)

预定义的叙事结构模板，用于辅助创作。

```typescript
interface StoryTemplate {
  // 标识
  id: string;                    // UUID v4

  // 基本信息
  name: string;                  // 模板名称，如"复仇故事"
  category: string;              // 分类，如"爽文"、"悬疑"
  description: string;           // 模板描述

  // 模板内容
  plotPoints: PlotPoint[];       // 情节点列表

  // 元数据
  isBuiltIn: boolean;            // 是否内置模板
  createdAt: number;
  updatedAt: number;

  // 使用统计
  usageCount: number;            // 使用次数
}

interface PlotPoint {
  id: string;                    // 情节点ID
  order: number;                 // 顺序
  title: string;                 // 标题
  description: string;           // 描述
  category: string;              // 类别（开端、发展、高潮、结局等）
  optional: boolean;             // 是否可选

  // AI生成提示
  aiPromptTemplate?: string;     // AI生成章节时的提示模板
}
```

**验证规则**:
- `name`: 必填，长度1-100
- `plotPoints`: 至少包含1个情节点
- `plotPoints[].order`: 非负整数，唯一

---

### 6. ConsistencyCheckResult (一致性检查结果)

存储一致性检查的输出。

```typescript
interface ConsistencyCheckResult {
  // 标识
  id: string;                    // UUID v4
  projectId: string;             // 所属项目ID

  // 检查信息
  checkType: ConsistencyCheckType;
  timestamp: number;             // 检查时间

  // 检查范围
  scope: {
    chapterIds: string[];        // 检查的章节
    cardIds: string[];           // 相关卡片
  };

  // 检查结果
  issues: ConsistencyIssue[];    // 发现的问题

  // 统计
  totalIssues: number;
  criticalCount: number;         // 严重问题数
  warningCount: number;          // 警告数

  // 状态
  status: 'completed' | 'failed' | 'in-progress';
  errorMessage?: string;         // 失败原因
}

type ConsistencyCheckType =
  | 'full'              // 全量检查
  | 'incremental'       // 增量检查
  | 'character'         // 仅人物
  | 'timeline'          // 仅时间线
  | 'location';         // 仅地点

interface ConsistencyIssue {
  id: string;
  type: IssueType;
  severity: 'critical' | 'warning' | 'info';

  // 问题描述
  title: string;                 // 简短标题
  description: string;           // 详细描述

  // 位置信息
  locations: IssueLocation[];    // 冲突位置

  // 相关实体
  relatedCardIds: string[];      // 相关卡片

  // 建议
  suggestion?: string;           // 修复建议

  // 用户操作
  status: 'unresolved' | 'resolved' | 'ignored';
  resolvedAt?: number;
}

type IssueType =
  | 'character-description-conflict'   // 人物描述冲突
  | 'timeline-contradiction'           // 时间线矛盾
  | 'location-description-conflict'    // 地点描述冲突
  | 'character-name-inconsistency'     // 人物名称不一致
  | 'missing-card-reference'           // 卡片引用缺失
  | 'custom';                          // 自定义问题

interface IssueLocation {
  chapterId: string;             // 章节ID
  paragraphIndex?: number;       // 段落索引（可选）
  excerptText: string;           // 摘录文本（前后各50字）
}
```

**验证规则**:
- `issues`: 每个issue必须有至少1个location
- `severity`: 必须是枚举值之一
- `locations[].excerptText`: 最多200字符

---

### 7. AIOperationRequest (AI操作请求)

追踪AI操作的历史和状态。

```typescript
interface AIOperationRequest {
  // 标识
  id: string;                    // UUID v4
  projectId: string;             // 所属项目ID

  // 操作类型
  operationType: AIOperationType;

  // 输入
  input: {
    content?: string;            // 输入内容（段落文本）
    creativeBrief?: string;      // 创作思路（章节生成）
    contextCardIds?: string[];   // 上下文卡片
    contextChapterIds?: string[]; // 上下文章节
    templateId?: string;         // 模板ID（使用模板时）

    // AI参数
    temperature?: number;        // 温度参数（0-1）
    maxTokens?: number;          // 最大token数
  };

  // 输出
  output?: {
    generatedContent: string;    // 生成的内容
    alternativeVersions?: string[]; // 备选版本
  };

  // 状态
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  errorMessage?: string;

  // 时间和性能
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
  durationMs?: number;           // 耗时（毫秒）

  // 使用统计
  tokensUsed?: number;           // 消耗token数
  cost?: number;                 // 费用（美元）

  // 用户操作
  userAction?: 'accepted' | 'rejected' | 'modified';
  finalContent?: string;         // 用户最终采用的内容
}

type AIOperationType =
  | 'paragraph-expand'           // 段落扩写
  | 'paragraph-condense'         // 段落缩写
  | 'paragraph-rewrite'          // 段落改写
  | 'chapter-generate'           // 章节生成
  | 'outline-generate'           // 大纲生成
  | 'consistency-check';         // 一致性检查（AI部分）
```

**验证规则**:
- `operationType`: 必须是枚举值之一
- `input.temperature`: 范围0-1
- `status`: 状态转换必须合法（pending→processing→completed/failed）

---

## 实体关系图 (ER Diagram)

```
NovelProject (1) ──┬── (N) Chapter
                   ├── (N) Card
                   ├── (1) OutlineNode (root)
                   └── (N) StoryTemplate

Chapter (N) ──── (N) Card (通过linkedCardIds)
Chapter (N) ──── (1) OutlineNode (通过outlineNodeId)

OutlineNode (1) ──── (N) OutlineNode (parent-child)
OutlineNode (N) ──── (N) Chapter (通过attachedChapterIds)

ConsistencyCheckResult (N) ──── (1) NovelProject
ConsistencyCheckResult (N) ──── (N) Chapter
ConsistencyCheckResult (N) ──── (N) Card

AIOperationRequest (N) ──── (1) NovelProject
AIOperationRequest (N) ──── (N) Card (context)
AIOperationRequest (N) ──── (N) Chapter (context)

StoryTemplate (N) ──── (1) NovelProject (自定义模板)
```

---

## 数据存储策略

### 文件系统结构

```
~/Documents/NovelEditor/
└── projects/
    └── {project-id}/
        ├── project.json              # NovelProject元数据
        ├── chapters/
        │   ├── {chapter-id}.json     # 章节内容
        │   └── snapshots/
        │       └── {chapter-id}/
        │           └── v{version}.json
        ├── cards/
        │   └── {card-id}.json        # 卡片数据
        ├── outline.json              # 大纲树
        ├── templates/
        │   └── {template-id}.json    # 自定义模板
        ├── consistency/
        │   └── {check-id}.json       # 检查结果
        └── .index.db                 # SQLite索引数据库
```

### SQLite索引表

```sql
-- 全文搜索索引
CREATE VIRTUAL TABLE chapter_fts USING fts5(
  chapter_id,
  title,
  content,
  tokenize='porter unicode61'
);

CREATE VIRTUAL TABLE card_fts USING fts5(
  card_id,
  name,
  description,
  attributes,
  tokenize='porter unicode61'
);

-- 元数据索引
CREATE TABLE chapter_meta (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  title TEXT NOT NULL,
  word_count INTEGER,
  created_at INTEGER,
  updated_at INTEGER,
  outline_node_id TEXT
);

CREATE INDEX idx_chapter_project ON chapter_meta(project_id);
CREATE INDEX idx_chapter_outline ON chapter_meta(outline_node_id);

-- 卡片引用索引
CREATE TABLE card_references (
  chapter_id TEXT NOT NULL,
  card_id TEXT NOT NULL,
  reference_count INTEGER DEFAULT 1,
  PRIMARY KEY (chapter_id, card_id)
);

CREATE INDEX idx_cardref_chapter ON card_references(chapter_id);
CREATE INDEX idx_cardref_card ON card_references(card_id);
```

---

## 数据验证

### Zod Schema示例

```typescript
import { z } from 'zod';

// 项目验证Schema
const ProjectSchema = z.object({
  id: z.string().uuid(),
  schemaVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  author: z.string().max(100).optional(),
  genre: z.string().max(50).optional(),
  createdAt: z.number().int().positive(),
  updatedAt: z.number().int().positive(),
  lastOpenedAt: z.number().int().positive().optional(),
  totalWordCount: z.number().int().min(0),
  chapterCount: z.number().int().min(0),
  settings: z.object({
    aiProvider: z.enum(['claude', 'openai', 'custom']),
    aiModel: z.string().optional(),
    aiApiKey: z.string().optional(),
    autoSave: z.boolean(),
    autoSaveInterval: z.number().int().min(1).max(60),
    fontSize: z.number().int().min(10).max(32),
    lineHeight: z.number().min(1.0).max(3.0),
    enableConsistencyCheck: z.boolean(),
    enableAIAssistant: z.boolean(),
    exportFormat: z.enum(['txt', 'md', 'both']),
  }),
  chapters: z.array(ChapterSchema),
  cards: z.array(CardSchema),
  outline: OutlineNodeSchema.nullable(),
  templates: z.array(StoryTemplateSchema),
});

// 章节验证Schema
const ChapterSchema = z.object({
  id: z.string().uuid(),
  projectId: z.string().uuid(),
  title: z.string().min(1).max(200),
  content: ProseMirrorDocSchema,
  creativeBrief: z.string().max(2000).optional(),
  order: z.number().int().min(0),
  wordCount: z.number().int().min(0),
  createdAt: z.number().int().positive(),
  updatedAt: z.number().int().positive(),
  outlineNodeId: z.string().uuid().optional(),
  linkedCardIds: z.array(z.string().uuid()),
  version: z.number().int().min(1),
  snapshots: z.array(ChapterSnapshotSchema),
});
```

---

## 数据迁移

### 版本管理

当数据格式发生变化时，使用迁移脚本：

```typescript
interface Migration {
  fromVersion: string;           // 源版本
  toVersion: string;             // 目标版本
  migrate: (data: any) => any;   // 迁移函数
}

// 示例：1.0.0 → 1.1.0 迁移
const migration_1_0_to_1_1: Migration = {
  fromVersion: '1.0.0',
  toVersion: '1.1.0',
  migrate: (project: any) => {
    // 添加新字段 lastOpenedAt
    return {
      ...project,
      lastOpenedAt: project.updatedAt,
      schemaVersion: '1.1.0',
    };
  },
};
```

---

## 性能考虑

### 懒加载策略

1. **项目列表**: 仅加载元数据（名称、最后修改时间、字数）
2. **章节内容**: 按需加载，不在项目打开时全量加载
3. **卡片**: 延迟加载详细属性，预览仅显示名称和描述前100字
4. **历史快照**: 仅在用户请求时加载

### 缓存策略

1. **内存缓存**: 当前打开的章节和相关卡片
2. **LRU淘汰**: 最多缓存50个章节和200张卡片
3. **失效策略**: 修改时立即失效并更新
4. **预加载**: 预测用户可能打开的相邻章节

---

## 安全性

### 数据加密

- **敏感信息**: AI API密钥使用系统keychain存储
- **本地数据**: 不加密（用户控制文件系统权限）
- **未来扩展**: 支持项目级加密（可选）

### 数据完整性

- **原子操作**: 使用临时文件+重命名保证写入原子性
- **校验和**: 关键文件包含CRC32校验
- **备份**: 自动备份到 `backups/` 目录（保留最近10个版本）

---

## 总结

本数据模型设计遵循以下原则：

✅ **类型安全**: 完整的TypeScript定义
✅ **可扩展**: 支持自定义卡片类型和属性
✅ **高性能**: SQLite索引 + 懒加载
✅ **可维护**: 清晰的验证规则和迁移机制
✅ **用户友好**: 基于文件系统，便于备份和版本控制

下一步：实现API契约定义（`contracts/`）。
