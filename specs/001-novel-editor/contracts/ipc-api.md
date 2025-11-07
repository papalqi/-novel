# IPC API 契约定义

**项目**: 001-novel-editor | **日期**: 2025-11-07 | **版本**: 1.0.0

## 概述

本文档定义Electron主进程与渲染进程之间的IPC（进程间通信）接口。所有API基于`electron-typed-ipc`模式，确保类型安全。

## 设计原则

1. **类型安全**: 使用TypeScript严格类型，编译时检查
2. **单向数据流**: 渲染进程请求 → 主进程处理 → 返回结果
3. **错误处理**: 统一错误格式，包含错误码和详细信息
4. **性能优化**: 大数据传输使用流式或分块
5. **安全性**: 主进程验证所有输入，防止注入攻击

---

## 通道命名规范

```
{domain}:{action}
```

- **domain**: 功能域（project、chapter、card、ai、system等）
- **action**: 操作动作（create、read、update、delete、list等）

示例:
- `project:create`
- `chapter:update`
- `ai:generate`

---

## 通用类型定义

### 响应包装器

```typescript
// 成功响应
interface SuccessResponse<T> {
  success: true;
  data: T;
  timestamp: number;  // Unix时间戳
}

// 错误响应
interface ErrorResponse {
  success: false;
  error: {
    code: string;        // 错误码，如 "PROJECT_NOT_FOUND"
    message: string;     // 用户友好的错误信息
    details?: any;       // 详细错误信息（调试用）
    stack?: string;      // 堆栈跟踪（仅开发模式）
  };
  timestamp: number;
}

type IPCResponse<T> = SuccessResponse<T> | ErrorResponse;
```

### 分页参数

```typescript
interface PaginationParams {
  page: number;         // 页码，从1开始
  pageSize: number;     // 每页数量，默认20
  sortBy?: string;      // 排序字段
  sortOrder?: 'asc' | 'desc';
}

interface PaginatedResponse<T> {
  items: T[];
  total: number;        // 总数量
  page: number;
  pageSize: number;
  hasMore: boolean;     // 是否有更多数据
}
```

---

## API 分类

### 1. Project Management (项目管理)

#### 1.1 创建项目

```typescript
// 通道：project:create
interface CreateProjectRequest {
  name: string;
  description?: string;
  author?: string;
  genre?: string;
  settings?: Partial<ProjectSettings>;
}

interface CreateProjectResponse {
  project: NovelProject;
}

// 使用示例
ipcRenderer.invoke('project:create', {
  name: '我的第一部小说',
  author: '张三',
  genre: '玄幻',
}): Promise<IPCResponse<CreateProjectResponse>>
```

#### 1.2 打开项目

```typescript
// 通道：project:open
interface OpenProjectRequest {
  projectId: string;
}

interface OpenProjectResponse {
  project: NovelProject;
  recentChapters: Chapter[];  // 最近编辑的5个章节（不含完整content）
}

// 使用示例
ipcRenderer.invoke('project:open', {
  projectId: 'uuid-123',
}): Promise<IPCResponse<OpenProjectResponse>>
```

#### 1.3 列出所有项目

```typescript
// 通道：project:list
interface ListProjectsRequest {
  sortBy?: 'name' | 'createdAt' | 'updatedAt' | 'lastOpenedAt';
  sortOrder?: 'asc' | 'desc';
}

interface ListProjectsResponse {
  projects: ProjectMetadata[];  // 仅元数据，不含完整内容
}

interface ProjectMetadata {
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

// 使用示例
ipcRenderer.invoke('project:list', {
  sortBy: 'lastOpenedAt',
  sortOrder: 'desc',
}): Promise<IPCResponse<ListProjectsResponse>>
```

#### 1.4 更新项目

```typescript
// 通道：project:update
interface UpdateProjectRequest {
  projectId: string;
  updates: Partial<Pick<NovelProject, 'name' | 'description' | 'author' | 'genre' | 'settings'>>;
}

interface UpdateProjectResponse {
  project: NovelProject;
}
```

#### 1.5 删除项目

```typescript
// 通道：project:delete
interface DeleteProjectRequest {
  projectId: string;
  permanent?: boolean;  // 是否永久删除，默认false（移到回收站）
}

interface DeleteProjectResponse {
  deleted: boolean;
  backupPath?: string;  // 备份路径（如果permanent=false）
}
```

#### 1.6 导出项目

```typescript
// 通道：project:export
interface ExportProjectRequest {
  projectId: string;
  format: 'txt' | 'md';
  options?: {
    includeOutline?: boolean;  // 是否包含大纲
    includeCards?: boolean;    // 是否包含卡片库
    chapterIds?: string[];     // 指定章节（空=全部）
  };
}

interface ExportProjectResponse {
  filePath: string;     // 导出文件路径
  fileSize: number;     // 文件大小（字节）
}
```

---

### 2. Chapter Management (章节管理)

#### 2.1 创建章节

```typescript
// 通道：chapter:create
interface CreateChapterRequest {
  projectId: string;
  title: string;
  order?: number;               // 可选，默认追加到末尾
  outlineNodeId?: string;       // 可选，关联大纲节点
  creativeBrief?: string;
}

interface CreateChapterResponse {
  chapter: Chapter;
}
```

#### 2.2 读取章节

```typescript
// 通道：chapter:read
interface ReadChapterRequest {
  chapterId: string;
  includeSnapshots?: boolean;   // 是否包含历史快照，默认false
}

interface ReadChapterResponse {
  chapter: Chapter;
}
```

#### 2.3 更新章节

```typescript
// 通道：chapter:update
interface UpdateChapterRequest {
  chapterId: string;
  updates: {
    title?: string;
    content?: ProseMirrorDoc;
    creativeBrief?: string;
    outlineNodeId?: string;
    linkedCardIds?: string[];
  };
  createSnapshot?: boolean;     // 是否创建快照，默认false
}

interface UpdateChapterResponse {
  chapter: Chapter;
  wordCountDelta: number;       // 字数变化
}
```

#### 2.4 删除章节

```typescript
// 通道：chapter:delete
interface DeleteChapterRequest {
  chapterId: string;
}

interface DeleteChapterResponse {
  deleted: boolean;
}
```

#### 2.5 批量读取章节

```typescript
// 通道：chapter:batch-read
interface BatchReadChaptersRequest {
  chapterIds: string[];
  fields?: Array<keyof Chapter>;  // 指定字段，默认全部
}

interface BatchReadChaptersResponse {
  chapters: Partial<Chapter>[];
}
```

#### 2.6 搜索章节

```typescript
// 通道：chapter:search
interface SearchChaptersRequest {
  projectId: string;
  query: string;                // 搜索关键词
  pagination?: PaginationParams;
}

interface SearchChaptersResponse {
  results: PaginatedResponse<ChapterSearchResult>;
}

interface ChapterSearchResult {
  chapter: Pick<Chapter, 'id' | 'title' | 'order' | 'wordCount' | 'updatedAt'>;
  matches: SearchMatch[];       // 匹配片段
}

interface SearchMatch {
  excerpt: string;              // 上下文摘录（50字前后）
  highlightStart: number;       // 高亮起始位置
  highlightEnd: number;         // 高亮结束位置
}
```

---

### 3. Card Management (卡片管理)

#### 3.1 创建卡片

```typescript
// 通道：card:create
interface CreateCardRequest {
  projectId: string;
  type: CardType;
  name: string;
  description: string;
  tags?: string[];
  attributes?: Record<string, AttributeValue>;
  customTypeName?: string;      // 自定义类型时必填
}

interface CreateCardResponse {
  card: Card;
}
```

#### 3.2 读取卡片

```typescript
// 通道：card:read
interface ReadCardRequest {
  cardId: string;
}

interface ReadCardResponse {
  card: Card;
  references: CardReference[];  // 引用此卡片的章节
}

interface CardReference {
  chapterId: string;
  chapterTitle: string;
  referenceCount: number;       // 引用次数
}
```

#### 3.3 更新卡片

```typescript
// 通道：card:update
interface UpdateCardRequest {
  cardId: string;
  updates: {
    name?: string;
    description?: string;
    tags?: string[];
    attributes?: Record<string, AttributeValue>;
  };
}

interface UpdateCardResponse {
  card: Card;
  affectedChapters: string[];   // 受影响的章节ID
}
```

#### 3.4 删除卡片

```typescript
// 通道：card:delete
interface DeleteCardRequest {
  cardId: string;
  removeReferences?: boolean;   // 是否删除章节中的引用，默认false
}

interface DeleteCardResponse {
  deleted: boolean;
  orphanedReferences: string[]; // 孤立引用的章节ID（如果removeReferences=false）
}
```

#### 3.5 列出卡片

```typescript
// 通道：card:list
interface ListCardsRequest {
  projectId: string;
  type?: CardType;              // 筛选类型
  tags?: string[];              // 筛选标签（AND逻辑）
  searchQuery?: string;         // 搜索关键词
  pagination?: PaginationParams;
}

interface ListCardsResponse {
  cards: PaginatedResponse<Card>;
}
```

---

### 4. Outline Management (大纲管理)

#### 4.1 创建大纲节点

```typescript
// 通道：outline:create-node
interface CreateOutlineNodeRequest {
  projectId: string;
  parentId: string | null;      // null表示创建根节点
  title: string;
  description?: string;
  order?: number;               // 同级排序，默认追加
}

interface CreateOutlineNodeResponse {
  node: OutlineNode;
}
```

#### 4.2 更新大纲节点

```typescript
// 通道：outline:update-node
interface UpdateOutlineNodeRequest {
  nodeId: string;
  updates: {
    title?: string;
    description?: string;
    order?: number;
    parentId?: string | null;   // 移动节点
    status?: 'planned' | 'in-progress' | 'completed';
    metadata?: Record<string, any>;
  };
}

interface UpdateOutlineNodeResponse {
  node: OutlineNode;
}
```

#### 4.3 删除大纲节点

```typescript
// 通道：outline:delete-node
interface DeleteOutlineNodeRequest {
  nodeId: string;
  deleteChildren?: boolean;     // 是否删除子节点，默认false（提升子节点）
}

interface DeleteOutlineNodeResponse {
  deleted: boolean;
  affectedChapters: string[];   // 被解除关联的章节ID
}
```

#### 4.4 读取大纲树

```typescript
// 通道：outline:read-tree
interface ReadOutlineTreeRequest {
  projectId: string;
  includeChapters?: boolean;    // 是否包含关联章节信息
}

interface ReadOutlineTreeResponse {
  outline: OutlineNode | null;  // 根节点（包含递归子节点）
}
```

#### 4.5 附加章节到大纲

```typescript
// 通道：outline:attach-chapter
interface AttachChapterToOutlineRequest {
  chapterId: string;
  nodeId: string;
}

interface AttachChapterToOutlineResponse {
  success: boolean;
}
```

---

### 5. AI Operations (AI操作)

#### 5.1 段落增强

```typescript
// 通道：ai:enhance-paragraph
interface EnhanceParagraphRequest {
  projectId: string;
  chapterId: string;
  paragraphText: string;
  operation: 'expand' | 'condense' | 'rewrite';
  contextCardIds?: string[];    // 上下文卡片
  options?: {
    temperature?: number;       // 0-1，默认0.7
    style?: string;             // 风格描述，如"更加幽默"
  };
}

interface EnhanceParagraphResponse {
  operationId: string;          // 操作ID，用于追踪
  result: string;               // 生成结果
  alternativeVersions?: string[];  // 备选版本
  tokensUsed: number;
  cost: number;                 // 费用（美元）
}
```

#### 5.2 章节生成

```typescript
// 通道：ai:generate-chapter
interface GenerateChapterRequest {
  projectId: string;
  creativeBrief: string;
  contextCardIds?: string[];
  contextChapterIds?: string[]; // 参考的前文章节
  outlineNodeId?: string;       // 关联的大纲节点
  options?: {
    targetWordCount?: number;   // 目标字数，默认2000-3000
    temperature?: number;
    style?: string;
  };
}

interface GenerateChapterResponse {
  operationId: string;
  content: ProseMirrorDoc;      // 生成的章节内容
  title: string;                // 建议标题
  tokensUsed: number;
  cost: number;
}
```

#### 5.3 大纲生成

```typescript
// 通道：ai:generate-outline
interface GenerateOutlineRequest {
  projectId: string;
  templateId?: string;          // 故事模板ID
  premise: string;              // 故事前提/简介
  options?: {
    chapterCount?: number;      // 期望章节数，默认30
    detailLevel?: 'brief' | 'detailed';  // 详细程度
  };
}

interface GenerateOutlineResponse {
  operationId: string;
  outline: OutlineNode;         // 生成的大纲树
  tokensUsed: number;
  cost: number;
}
```

#### 5.4 取消AI操作

```typescript
// 通道：ai:cancel
interface CancelAIOperationRequest {
  operationId: string;
}

interface CancelAIOperationResponse {
  cancelled: boolean;
}
```

#### 5.5 AI操作状态查询

```typescript
// 通道：ai:status
interface GetAIOperationStatusRequest {
  operationId: string;
}

interface GetAIOperationStatusResponse {
  operation: AIOperationRequest;
  progress?: number;            // 进度百分比（0-100）
}
```

---

### 6. Consistency Check (一致性检查)

#### 6.1 运行一致性检查

```typescript
// 通道：consistency:check
interface RunConsistencyCheckRequest {
  projectId: string;
  checkType: ConsistencyCheckType;
  chapterIds?: string[];        // 指定章节，空=全部
}

interface RunConsistencyCheckResponse {
  checkId: string;              // 检查ID，用于查询进度
}
```

#### 6.2 查询检查进度

```typescript
// 通道：consistency:status
interface GetConsistencyCheckStatusRequest {
  checkId: string;
}

interface GetConsistencyCheckStatusResponse {
  status: 'in-progress' | 'completed' | 'failed';
  progress?: number;            // 进度百分比
  result?: ConsistencyCheckResult;  // 完成时返回
}
```

#### 6.3 解决问题

```typescript
// 通道：consistency:resolve-issue
interface ResolveConsistencyIssueRequest {
  issueId: string;
  action: 'resolve' | 'ignore';
}

interface ResolveConsistencyIssueResponse {
  success: boolean;
}
```

---

### 7. System Operations (系统操作)

#### 7.1 获取应用信息

```typescript
// 通道：system:info
interface GetSystemInfoRequest {}

interface GetSystemInfoResponse {
  appVersion: string;
  platform: 'win32' | 'darwin' | 'linux';
  electronVersion: string;
  nodeVersion: string;
  dataPath: string;             // 数据存储路径
}
```

#### 7.2 打开外部链接

```typescript
// 通道：system:open-external
interface OpenExternalRequest {
  url: string;
}

interface OpenExternalResponse {
  success: boolean;
}
```

#### 7.3 选择文件/文件夹

```typescript
// 通道：system:show-dialog
interface ShowDialogRequest {
  type: 'openFile' | 'openDirectory' | 'saveFile';
  options?: Electron.OpenDialogOptions | Electron.SaveDialogOptions;
}

interface ShowDialogResponse {
  canceled: boolean;
  filePaths?: string[];         // openFile/openDirectory
  filePath?: string;            // saveFile
}
```

#### 7.4 显示通知

```typescript
// 通道：system:notify
interface ShowNotificationRequest {
  title: string;
  body: string;
  urgency?: 'low' | 'normal' | 'critical';
}

interface ShowNotificationResponse {
  success: boolean;
}
```

#### 7.5 查看日志

```typescript
// 通道：system:get-logs
interface GetLogsRequest {
  level?: 'error' | 'warn' | 'info' | 'debug';
  fromTimestamp?: number;
  toTimestamp?: number;
  limit?: number;               // 默认100
}

interface GetLogsResponse {
  logs: LogEntry[];
}

interface LogEntry {
  timestamp: number;
  level: string;
  message: string;
  module: string;
  details?: any;
}
```

---

## 事件监听 (Event Listeners)

### 主进程 → 渲染进程单向通知

```typescript
// 自动保存完成
ipcRenderer.on('autosave:completed', (event, data: {
  chapterId: string;
  timestamp: number;
}) => { /* ... */ });

// AI操作进度更新
ipcRenderer.on('ai:progress', (event, data: {
  operationId: string;
  progress: number;  // 0-100
  message?: string;
}) => { /* ... */ });

// 一致性检查进度
ipcRenderer.on('consistency:progress', (event, data: {
  checkId: string;
  progress: number;
  currentChapter?: string;
}) => { /* ... */ });

// 系统错误通知
ipcRenderer.on('system:error', (event, data: {
  code: string;
  message: string;
  severity: 'error' | 'warning';
}) => { /* ... */ });
```

---

## 错误码定义

```typescript
enum IPCErrorCode {
  // 通用错误
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
  INVALID_REQUEST = 'INVALID_REQUEST',
  UNAUTHORIZED = 'UNAUTHORIZED',

  // 项目错误
  PROJECT_NOT_FOUND = 'PROJECT_NOT_FOUND',
  PROJECT_ALREADY_EXISTS = 'PROJECT_ALREADY_EXISTS',
  PROJECT_LOCKED = 'PROJECT_LOCKED',

  // 章节错误
  CHAPTER_NOT_FOUND = 'CHAPTER_NOT_FOUND',
  CHAPTER_LOCKED = 'CHAPTER_LOCKED',
  INVALID_PROSEMIRROR_DOC = 'INVALID_PROSEMIRROR_DOC',

  // 卡片错误
  CARD_NOT_FOUND = 'CARD_NOT_FOUND',
  CARD_TYPE_INVALID = 'CARD_TYPE_INVALID',
  CARD_HAS_REFERENCES = 'CARD_HAS_REFERENCES',

  // 大纲错误
  OUTLINE_NODE_NOT_FOUND = 'OUTLINE_NODE_NOT_FOUND',
  OUTLINE_CIRCULAR_REFERENCE = 'OUTLINE_CIRCULAR_REFERENCE',
  OUTLINE_MAX_DEPTH_EXCEEDED = 'OUTLINE_MAX_DEPTH_EXCEEDED',

  // AI错误
  AI_SERVICE_UNAVAILABLE = 'AI_SERVICE_UNAVAILABLE',
  AI_RATE_LIMIT_EXCEEDED = 'AI_RATE_LIMIT_EXCEEDED',
  AI_QUOTA_EXCEEDED = 'AI_QUOTA_EXCEEDED',
  AI_TIMEOUT = 'AI_TIMEOUT',

  // 系统错误
  FILE_SYSTEM_ERROR = 'FILE_SYSTEM_ERROR',
  PERMISSION_DENIED = 'PERMISSION_DENIED',
  DISK_FULL = 'DISK_FULL',
}
```

---

## 性能优化

### 批量操作

当需要多次调用时，优先使用批量API：

```typescript
// ❌ 不推荐：多次单独调用
for (const id of chapterIds) {
  await ipcRenderer.invoke('chapter:read', { chapterId: id });
}

// ✅ 推荐：使用批量API
await ipcRenderer.invoke('chapter:batch-read', { chapterIds });
```

### 数据流式传输

对于大型文档，使用流式传输：

```typescript
// 主进程
ipcMain.handle('chapter:read-stream', async (event, { chapterId }) => {
  const stream = createChapterReadStream(chapterId);

  stream.on('data', (chunk) => {
    event.sender.send('chapter:stream-data', { chapterId, chunk });
  });

  stream.on('end', () => {
    event.sender.send('chapter:stream-end', { chapterId });
  });

  return { streaming: true };
});

// 渲染进程
let chapterContent = '';
ipcRenderer.on('chapter:stream-data', (event, { chunk }) => {
  chapterContent += chunk;
});
```

---

## 安全性考虑

### 输入验证

所有主进程handler必须验证输入：

```typescript
ipcMain.handle('chapter:update', async (event, request: UpdateChapterRequest) => {
  // 验证请求
  const validationResult = UpdateChapterRequestSchema.safeParse(request);
  if (!validationResult.success) {
    return {
      success: false,
      error: {
        code: 'INVALID_REQUEST',
        message: '请求参数无效',
        details: validationResult.error,
      },
    };
  }

  // 处理业务逻辑
  // ...
});
```

### 路径安全

防止路径遍历攻击：

```typescript
import path from 'path';

function sanitizePath(userPath: string, baseDir: string): string {
  const resolved = path.resolve(baseDir, userPath);
  if (!resolved.startsWith(baseDir)) {
    throw new Error('PERMISSION_DENIED: Path traversal detected');
  }
  return resolved;
}
```

---

## 总结

本IPC API设计遵循以下原则：

✅ **类型安全**: 所有请求/响应都有TypeScript定义
✅ **错误处理**: 统一的错误格式和错误码
✅ **性能优化**: 批量操作、流式传输、分页
✅ **安全性**: 输入验证、路径安全
✅ **可扩展**: 清晰的命名规范，易于添加新API

下一步：实现插件API契约（`contracts/plugin-api.md`）。
