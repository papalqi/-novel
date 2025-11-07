# 实施计划：AI驱动的小说创作编辑器

**分支**: `001-novel-editor` | **日期**: 2025-11-07 | **规范**: [spec.md](./spec.md)

## 概要

构建一个跨平台（Windows/macOS）的AI驱动小说创作编辑器，核心功能包括：
- Markdown编辑器，支持卡片链接系统（人物、地点、物品、技能卡）
- 大纲驱动的章节组织
- AI辅助写作（段落扩写/缩写/改写，章节生成）
- 一致性检查和故事模板库
- 插件化架构，支持高度扩展

**技术路径**: 基于研究决策，采用Electron + React + ProseMirror + SQLite + TypeScript技术栈，确保跨平台一致性和强扩展性。

---

## 技术上下文

**语言/版本**: TypeScript 5.3+ / Node.js 20 LTS
**主要依赖**:
- **前端框架**: React 18.2+
- **编辑器引擎**: ProseMirror（稳定生态，7000+字性能验证）
- **桌面框架**: Electron 28+ (成熟跨平台能力)
- **数据存储**: SQLite3 (better-sqlite3库) + 文件系统（JSON序列化）
- **AI集成**: LangChain.js（适配器模式支持OpenAI/Anthropic/自定义）
- **状态管理**: Zustand（轻量级，TypeScript友好）

**存储方案**:
- 项目元数据：SQLite（支持全文搜索和索引）
- 文档内容：JSON文件（便于版本控制和导出）
- 配置：.env文件（API密钥等敏感信息）

**测试框架**:
- 单元测试：Vitest
- 集成测试：Playwright（E2E，支持跨平台测试）
- AI模拟：LangChain内存模式（避免依赖真实API）

**目标平台**:
- Windows 10/11 (x64)
- macOS 11+ (Apple Silicon + Intel)

**项目类型**: 桌面应用（Electron主进程 + 渲染进程架构）

**性能目标**:
- 启动时间 < 3秒
- 卡片悬浮响应 < 200ms
- 10万字文档编辑无卡顿（60fps）
- AI段落操作 < 5秒（500字以内）
- AI章节生成 < 30秒（2000-3000字）
- 一致性检查 < 2分钟（10万字/100章节）

**约束条件**:
- AI功能需互联网连接（离线模式降级到基础编辑）
- API密钥明文存储（用户需自行保护配置文件）
- 悬浮卡片预览仅适用于桌面交互（鼠标悬停）
- Markdown语法遵循CommonMark规范

**规模/范围**:
- 目标用户：中文小说创作者
- 典型文档：5万-15万字（标准小说长度）
- 支持项目：单用户多项目（预期 < 100个项目）
- 卡片数量：单项目 < 500张卡片
- 初始模板库：20-30个故事模板

---

## 宪法检查

*门禁：必须在Phase 0研究前通过，Phase 1设计后重新检查*

基于 `.specify/memory/constitution.md` 的五大核心原则：

### ✅ I. 中文优先 (Chinese-First Communication)

- **合规状态**: ✅ **通过**
- **验证**:
  - 所有规范文档、任务列表、代码注释均使用中文
  - UI界面文本全部中文（见quickstart.md中的界面设计）
  - 错误日志支持中文输出
  - Git提交信息使用中文
- **例外**: 代码标识符（变量名、函数名、类名）使用英文保持跨平台兼容性 ✅

### ✅ II. 可扩展架构 (Extensible Architecture)

- **合规状态**: ✅ **通过**
- **验证**:
  - 插件系统设计完成（见 contracts/plugin-api.md）
  - 卡片类型支持运行时扩展（见 data-model.md 中的 CardType 扩展机制）
  - AI提供商适配器模式（见 research.md 中的LangChain集成）
  - 核心编辑器与扩展功能分离（见 quickstart.md 架构图）
- **测试标准**: ✅ 新增卡片类型无需修改核心代码（通过插件注册实现）

### ✅ III. 可观测性优先 (Observability-First)

- **合规状态**: ✅ **通过**
- **验证**:
  - 结构化日志设计（见 data-model.md 中的 LogEntry 实体）
  - 四级日志规范（ERROR/WARN/INFO/DEBUG）已定义
  - 关键操作覆盖：AI调用、文件保存、卡片解析均包含日志点
  - 日志包含上下文：模块名、时间戳、调用栈
- **工具**: Winston日志库（支持文件轮转，见 research.md）

### ✅ IV. 用户体验至上 (User Experience Priority)

- **合规状态**: ✅ **通过**
- **验证**:
  - UI遵循简约设计原则（见 quickstart.md UI设计指南）
  - 性能指标符合宪法要求：
    - 卡片预览 < 200ms ✅
    - 自动保存 < 2s ✅
    - 10万字无卡顿 ✅（见 research.md 性能优化方案）
  - 跨平台一致性（Electron统一处理Windows/macOS差异）
  - 长时操作进度反馈（AI操作使用流式响应）

### ✅ V. AI集成标准 (AI Integration Standards)

- **合规状态**: ✅ **通过**
- **验证**:
  - 统一接口层：LangChain.js抽象（见 research.md AI集成研究）
  - 多提供商支持：OpenAI/Anthropic/自定义端点
  - 完整日志：包含token使用量、请求/响应内容
  - 降级策略：
    - 离线模式禁用AI按钮 ✅
    - 超时控制：5秒（段落）/30秒（章节）✅
    - 失败重试机制 ✅
- **可追溯性**: 所有AI生成内容保留生成参数（见 data-model.md AIOperationRequest）

### 📊 宪法合规总结

| 原则 | 状态 | 违规项 | 豁免理由 |
|------|------|--------|----------|
| I. 中文优先 | ✅ 通过 | 无 | - |
| II. 可扩展架构 | ✅ 通过 | 无 | - |
| III. 可观测性优先 | ✅ 通过 | 无 | - |
| IV. 用户体验至上 | ✅ 通过 | 无 | - |
| V. AI集成标准 | ✅ 通过 | 无 | - |

**结论**: ✅ **所有宪法原则已满足，准许进入Phase 0研究阶段**

---

## 项目结构

### 文档结构（当前特性）

```text
specs/001-novel-editor/
├── plan.md                          # 本文件（/speckit.plan 输出）
├── spec.md                          # 功能规范
├── research.md                      # Phase 0 输出 - 主研究文档
├── research-ipc-sync.md             # IPC同步策略研究
├── research-plugin-system.md        # 插件系统研究
├── research-consistency-checker.md  # 一致性检查研究
├── electron-packaging-update-research.md  # 打包和更新研究
├── data-model.md                    # Phase 1 输出 - 数据模型
├── quickstart.md                    # Phase 1 输出 - 快速开始
├── contracts/
│   ├── ipc-api.md                   # Phase 1 输出 - IPC接口定义
│   └── plugin-api.md                # Phase 1 输出 - 插件接口定义
├── checklists/
│   └── requirements.md              # 需求检查清单
└── tasks.md                         # Phase 2 输出（待生成，使用 /speckit.tasks）
```

### 源代码结构（仓库根目录）

基于研究决策，采用 **Electron应用结构（主进程 + 渲染进程分离）**：

```text
novel-editor/
├── src/
│   ├── main/                        # Electron 主进程
│   │   ├── index.ts                 # 主进程入口
│   │   ├── ipc/                     # IPC处理器
│   │   │   ├── project-handlers.ts
│   │   │   ├── chapter-handlers.ts
│   │   │   ├── card-handlers.ts
│   │   │   ├── ai-handlers.ts
│   │   │   └── system-handlers.ts
│   │   ├── services/                # 主进程服务
│   │   │   ├── storage/
│   │   │   │   ├── sqlite-service.ts
│   │   │   │   └── file-service.ts
│   │   │   ├── ai/
│   │   │   │   ├── ai-service.ts
│   │   │   │   ├── openai-adapter.ts
│   │   │   │   └── anthropic-adapter.ts
│   │   │   └── logger/
│   │   │       └── winston-logger.ts
│   │   └── plugins/                 # 插件加载器
│   │       └── plugin-manager.ts
│   │
│   ├── renderer/                    # Electron 渲染进程（React应用）
│   │   ├── index.tsx                # 渲染进程入口
│   │   ├── App.tsx                  # 根组件
│   │   ├── components/              # React组件
│   │   │   ├── editor/
│   │   │   │   ├── MarkdownEditor.tsx
│   │   │   │   ├── CardLinkPopup.tsx
│   │   │   │   └── ProseMirrorEditor.tsx
│   │   │   ├── cards/
│   │   │   │   ├── CardLibrary.tsx
│   │   │   │   ├── CharacterCard.tsx
│   │   │   │   ├── LocationCard.tsx
│   │   │   │   ├── ItemCard.tsx
│   │   │   │   └── SkillCard.tsx
│   │   │   ├── outline/
│   │   │   │   ├── OutlineTree.tsx
│   │   │   │   └── OutlineNode.tsx
│   │   │   ├── ai/
│   │   │   │   ├── AIToolbar.tsx
│   │   │   │   └── TemplateLibrary.tsx
│   │   │   └── layout/
│   │   │       ├── MainLayout.tsx
│   │   │       └── Sidebar.tsx
│   │   ├── services/                # 渲染进程服务（IPC客户端）
│   │   │   ├── ipc-client.ts
│   │   │   └── state-sync.ts
│   │   ├── stores/                  # Zustand状态管理
│   │   │   ├── project-store.ts
│   │   │   ├── editor-store.ts
│   │   │   └── ui-store.ts
│   │   └── hooks/                   # React自定义Hooks
│   │       ├── useCardLink.ts
│   │       ├── useAIOperation.ts
│   │       └── useAutoSave.ts
│   │
│   ├── shared/                      # 共享代码（主进程和渲染进程）
│   │   ├── types/
│   │   │   ├── project.ts           # 对应 data-model.md
│   │   │   ├── chapter.ts
│   │   │   ├── card.ts
│   │   │   ├── outline.ts
│   │   │   └── ai.ts
│   │   ├── constants/
│   │   │   └── ipc-channels.ts      # IPC通道常量
│   │   └── utils/
│   │       ├── validation.ts
│   │       └── markdown-parser.ts
│   │
│   └── preload/                     # Electron preload脚本
│       └── index.ts                 # 安全的IPC桥接
│
├── plugins/                         # 插件目录
│   └── example-plugin/
│       ├── manifest.json
│       └── index.js
│
├── tests/
│   ├── unit/                        # Vitest单元测试
│   │   ├── services/
│   │   ├── stores/
│   │   └── utils/
│   ├── integration/                 # 集成测试
│   │   ├── ipc-integration.test.ts
│   │   └── plugin-integration.test.ts
│   └── e2e/                         # Playwright端到端测试
│       ├── chapter-editing.spec.ts
│       ├── card-system.spec.ts
│       └── ai-operations.spec.ts
│
├── electron-builder.yml             # 打包配置
├── package.json
├── tsconfig.json
├── vite.config.ts                   # Vite构建配置
└── README.md
```

**结构决策**:
- 选择 **Electron应用结构** 因为需要跨平台桌面支持（Windows + macOS）
- 主进程负责文件I/O、AI调用、数据库操作（安全且高性能）
- 渲染进程专注UI渲染（React生态丰富，开发效率高）
- 通过preload脚本安全地桥接IPC（遵循Electron安全最佳实践）
- 插件目录独立，支持运行时加载第三方扩展

---

## 复杂性追踪

> 本节记录所有需要特殊说明的技术复杂度决策

| 潜在复杂度 | 为何需要 | 简化方案被拒绝的原因 |
|-----------|---------|---------------------|
| **Electron双进程架构** | 桌面应用需要访问文件系统、系统菜单和原生功能；同时需要复杂的React UI | 纯Web应用无法访问本地文件系统，不满足项目存储需求；原生开发（Swift/C#）需为两个平台分别开发，成本过高 |
| **ProseMirror编辑器** | 需要自定义卡片链接渲染、悬浮预览、AI操作集成等高级功能 | 简单的textarea无法支持富交互；ContentEditable原生API坑多且不稳定；Draft.js不再维护；Quill不支持复杂自定义节点 |
| **SQLite + JSON混合存储** | SQLite支持全文搜索和索引（卡片、大纲），JSON便于版本控制和人类可读（章节内容） | 纯JSON无法高效搜索；纯SQLite存储大文本时查询性能差且不利于Git版本控制 |
| **LangChain.js适配器** | 需要支持多种AI提供商（OpenAI、Anthropic、自定义）且统一错误处理、流式响应、重试逻辑 | 直接调用各API需为每个提供商重复编写相同逻辑；LangChain提供统一抽象和内存模拟（测试友好） |
| **虚拟滚动 + Web Worker** | 10万字文档需要数千个DOM节点，纯渲染会卡顿；长时AI操作会阻塞主线程 | 分页加载破坏连续编辑体验；不优化则无法达到性能目标（<60fps） |

---

## Phase 0: 大纲与研究

**状态**: ✅ **已完成**

### 已完成的研究任务

根据 Technical Context 中的 NEEDS CLARIFICATION 项，执行了以下研究：

#### 1. ✅ 桌面应用框架选型（Electron vs Tauri）
- **输出**: `research.md` - 研究任务1
- **决策**: Electron 28+
- **理由**:
  - 成熟生态（大量生产案例：VS Code、Figma、Notion）
  - React集成完善（electron-vite工具链）
  - 跨平台一致性经过验证
  - Tauri虽更轻量但Rust生态学习曲线陡峭，项目风险高

#### 2. ✅ Markdown编辑器引擎选型
- **输出**: `research.md` - 研究任务2
- **决策**: ProseMirror
- **理由**:
  - 压力测试验证：7000+字场景可用
  - 丰富的插件生态（prosemirror-tables、prosemirror-markdown等）
  - 支持自定义节点（卡片链接的关键需求）
  - Notion、Confluence等大型应用的成功案例

#### 3. ✅ AI集成策略
- **输出**: `research.md` - 研究任务3
- **决策**: LangChain.js + 适配器模式
- **理由**:
  - 统一抽象层支持多提供商切换
  - 内建流式响应、重试、超时控制
  - 内存模式支持测试（无需真实API）
  - 支持自定义端点（满足用户自建模型需求）

#### 4. ✅ 大文档性能优化
- **输出**: `research.md` - 研究任务4
- **决策**: ProseMirror原生优化 + react-window虚拟滚动 + Web Worker
- **理由**:
  - ProseMirror基础性能稳健（节点优化、事务批处理）
  - 虚拟滚动降低90%+ DOM节点
  - Web Worker卸载计算密集任务（Notion经验）
  - 内建性能监控保障可观测性

#### 5. ✅ IPC同步策略
- **输出**: `research-ipc-sync.md`
- **决策**: 事件驱动 + 本地优先 + 乐观更新
- **理由**:
  - 减少渲染进程阻塞
  - 自动保存场景下用户感知延迟 < 200ms
  - 冲突检测机制（最后写入优先 + 用户选择）

#### 6. ✅ 插件系统架构
- **输出**: `research-plugin-system.md`
- **决策**: 基于Manifest + 沙箱隔离 + 生命周期Hooks
- **理由**:
  - 安全性（插件无法访问核心代码）
  - 动态加载/卸载无需重启
  - VS Code插件系统的成功验证

#### 7. ✅ 一致性检查算法
- **输出**: `research-consistency-checker.md`
- **决策**: NLP混合方法（实体识别 + 规则引擎 + LLM辅助）
- **理由**:
  - 规则引擎处理明显矛盾（时间线、名称）
  - LLM处理语义矛盾（性格描述、场景细节）
  - 性能目标：10万字 < 2分钟

#### 8. ✅ Electron打包与更新
- **输出**: `electron-packaging-update-research.md`
- **决策**: electron-builder + electron-updater
- **理由**:
  - 支持Windows（NSIS安装包）和macOS（DMG + 代码签名）
  - 自动更新机制（静默后台下载）
  - 丰富的配置选项（图标、权限、文件关联）

### 研究成果整合

所有研究结论已整合到以下设计文档：
- ✅ `data-model.md`: TypeScript接口定义，包含所有核心实体
- ✅ `contracts/ipc-api.md`: 主进程与渲染进程IPC接口
- ✅ `contracts/plugin-api.md`: 插件系统API规范
- ✅ `quickstart.md`: 开发环境搭建、项目结构、UI设计指南

---

## Phase 1: 设计与契约

**状态**: ✅ **已完成**

### 已交付的设计文档

#### 1. ✅ 数据模型 (`data-model.md`)

定义了以下核心实体及其关系：

| 实体 | 关键字段 | 验证规则 | 状态转换 |
|------|---------|---------|---------|
| **NovelProject** | id, name, chapters[], cards[], outline | name长度1-100字符 | - |
| **Chapter** | id, title, paragraphs[], outlineNodeId | title必填 | draft → writing → completed |
| **Paragraph** | id, content, aiOperations[] | content最大10,000字符 | - |
| **Card** (基类) | id, type, title, description | title必填，type枚举 | - |
| ↳ CharacterCard | appearance, personality, relationships | - | - |
| ↳ LocationCard | geography, significance | - | - |
| ↳ ItemCard | properties, owner | - | - |
| ↳ SkillCard | category, effects | - | - |
| **OutlineNode** | id, title, children[], attachedChapters[] | title必填，层级<10 | - |
| **StoryTemplate** | id, name, genre, plotPoints[] | 至少5个plotPoints | - |
| **ConsistencyIssue** | type, severity, passages[], suggestion | severity枚举 | pending → resolved |
| **AIOperationRequest** | type, input, status, output | type枚举 | pending → processing → completed/failed |

**关系图**:
```
NovelProject (1)
 ├─ chapters (n) → Chapter
 ├─ cards (n) → Card
 └─ outline (1) → OutlineNode
      └─ children (n) → OutlineNode (递归)

Chapter (1)
 ├─ paragraphs (n) → Paragraph
 │    └─ aiOperations (n) → AIOperationRequest
 └─ outlineNodeId → OutlineNode (外键)

Paragraph (1)
 └─ cardLinks (n) → Card (通过[[CardName]]解析)
```

#### 2. ✅ API契约 (`contracts/ipc-api.md`)

定义了53个IPC通道，覆盖所有主进程与渲染进程交互：

**核心API分组**:
- **项目管理** (8个): `project:create`, `project:open`, `project:save`, `project:list`, 等
- **章节操作** (10个): `chapter:create`, `chapter:update`, `chapter:delete`, `chapter:list`, 等
- **卡片操作** (12个): `card:create`, `card:update`, `card:delete`, `card:search`, 等
- **大纲操作** (8个): `outline:create`, `outline:update`, `outline:attach-chapter`, 等
- **AI功能** (10个): `ai:expand`, `ai:condense`, `ai:rewrite`, `ai:generate-chapter`, 等
- **系统功能** (5个): `system:log`, `system:check-update`, `system:get-settings`, 等

**类型安全示例**:
```typescript
// 创建章节请求
interface CreateChapterRequest {
  projectId: string;
  title: string;
  outlineNodeId?: string;
  creativeBrief?: string;
}

// 创建章节响应
interface CreateChapterResponse {
  chapter: Chapter;
  wordCount: number;
}

// IPC通道定义
ipcMain.handle('chapter:create', async (event, req: CreateChapterRequest) => {
  // 主进程处理逻辑
  return SuccessResponse<CreateChapterResponse>;
});
```

#### 3. ✅ 插件API (`contracts/plugin-api.md`)

定义了插件系统的完整规范：

**插件生命周期**:
1. `onLoad()` - 插件加载时调用
2. `onActivate()` - 插件激活时调用
3. `onDeactivate()` - 插件停用时调用
4. `onUnload()` - 插件卸载时调用

**扩展点**:
- **卡片类型扩展**: 注册自定义卡片类型（如"时间线卡"、"世界观卡"）
- **编辑器命令**: 添加自定义编辑器操作
- **AI提示词模板**: 扩展AI操作的提示词库
- **导出格式**: 支持新的导出格式（如EPUB、PDF）
- **UI扩展**: 侧边栏面板、工具栏按钮、右键菜单

**安全机制**:
- 插件运行在沙箱环境（无法访问文件系统或执行系统命令）
- API权限声明（manifest.json中明确声明所需权限）
- 主进程验证所有插件请求

#### 4. ✅ 快速开始指南 (`quickstart.md`)

包含以下内容：
- 开发环境搭建（Node.js、依赖安装、IDE配置）
- 项目运行命令（dev、build、test）
- 代码组织规范（目录结构、命名约定）
- UI设计原则（Apple风格、组件库、响应式布局）
- 常见开发任务（添加新IPC通道、创建React组件、编写插件）

---

## Phase 1 完成后 - 宪法重新检查

**检查时间**: 2025-11-07（设计完成后）

### 重新验证结果

| 原则 | Phase 0状态 | Phase 1状态 | 变化说明 |
|------|------------|------------|---------|
| I. 中文优先 | ✅ 通过 | ✅ 通过 | 所有新文档（data-model.md, contracts/*.md, quickstart.md）均使用中文 |
| II. 可扩展架构 | ✅ 通过 | ✅ 通过 | 插件API和卡片扩展机制已明确定义 |
| III. 可观测性优先 | ✅ 通过 | ✅ 通过 | LogEntry实体完整定义，Winston配置明确 |
| IV. 用户体验至上 | ✅ 通过 | ✅ 通过 | 性能优化方案细化，UI设计指南完善 |
| V. AI集成标准 | ✅ 通过 | ✅ 通过 | AIOperationRequest实体和IPC接口已规范 |

**结论**: ✅ **所有宪法原则持续满足，准许进入Phase 2任务生成阶段**

---

## Phase 2: 任务生成

**状态**: ⏳ **待执行**

Phase 2由 `/speckit.tasks` 命令负责，基于本计划和设计文档生成可执行的任务列表。

### 预期输出

执行 `/speckit.tasks` 后将生成：
- `tasks.md`: 依赖排序的实现任务列表
  - 包含技术任务、测试任务、文档任务
  - 每个任务包含：描述、优先级、预估工时、依赖关系、验收标准
  - 按用户故事优先级（P1→P2→P3→P4）组织

### 预期任务分组（示例）

基于用户故事优先级，预期任务分为以下几个里程碑：

**里程碑1（P1）- 基础章节写作**:
- 搭建Electron项目脚手架
- 实现ProseMirror编辑器基础集成
- 实现项目创建/打开/保存
- 实现自动保存机制
- 编写E2E测试：基础写作流程

**里程碑2（P2）- 卡片系统和大纲**:
- 实现卡片CRUD（创建/读取/更新/删除）
- 实现卡片链接解析和高亮
- 实现悬浮卡片预览
- 实现大纲树组件
- 实现章节与大纲关联
- 编写E2E测试：卡片和大纲功能

**里程碑3（P3）- AI辅助写作**:
- 集成LangChain.js
- 实现AI适配器（OpenAI、Anthropic）
- 实现段落扩写/缩写/改写
- 实现章节生成
- 实现一致性检查
- 编写E2E测试：AI操作流程

**里程碑4（P4）- 高级功能**:
- 实现故事模板库
- 实现模板驱动大纲生成
- 实现全文搜索
- 实现导出功能（Markdown、纯文本）
- 编写E2E测试：完整工作流

**里程碑5 - 插件系统与打包**:
- 实现插件加载器
- 实现插件API
- 配置electron-builder
- 配置自动更新
- 跨平台测试（Windows + macOS）

---

## 下一步行动

1. **执行 `/speckit.tasks` 命令**: 生成详细的实现任务列表
2. **执行 `/speckit.implement` 命令**: 开始按任务执行实现
3. **迭代开发**: 按里程碑顺序完成功能
4. **持续验证**: 每个里程碑完成后运行 `/speckit.analyze` 检查一致性

---

## 附录

### 关键技术决策记录

| 决策 | 选项A（选中） | 选项B（拒绝） | 理由 |
|------|-------------|--------------|------|
| 桌面框架 | Electron | Tauri | 成熟度、React生态、生产案例 |
| 编辑器引擎 | ProseMirror | Lexical / Draft.js | 性能验证、插件生态、自定义能力 |
| AI集成 | LangChain.js | 直接调用API | 多提供商支持、测试友好、统一抽象 |
| 状态管理 | Zustand | Redux / MobX | 轻量级、TypeScript友好、学习曲线低 |
| 存储方案 | SQLite + JSON | 纯MongoDB / 纯JSON | 搜索性能 + 版本控制友好 |
| 测试框架 | Vitest + Playwright | Jest + Cypress | Vite原生支持、更快的执行速度 |

### 性能基准目标

| 指标 | 目标值 | 测量方法 |
|------|-------|---------|
| 应用启动时间 | < 3秒 | 从点击图标到主窗口可交互 |
| 卡片悬浮响应 | < 200ms | 鼠标悬停到弹窗显示的延迟 |
| 10万字文档FPS | 60fps | 编辑时Chrome DevTools Performance面板 |
| AI段落操作 | < 5秒 | 从点击按钮到结果显示（500字段落） |
| AI章节生成 | < 30秒 | 生成2000-3000字章节的时间 |
| 一致性检查 | < 2分钟 | 10万字文档全量检查 |
| 自动保存延迟 | < 2秒 | 停止输入到触发保存的时间 |
| 文件加载 | < 1秒 | 10万字项目打开时间 |

### 依赖版本锁定

```json
{
  "electron": "^28.0.0",
  "react": "^18.2.0",
  "prosemirror-state": "^1.4.3",
  "prosemirror-view": "^1.32.0",
  "langchain": "^0.1.0",
  "better-sqlite3": "^9.2.0",
  "zustand": "^4.4.0",
  "react-window": "^1.8.10",
  "winston": "^3.11.0",
  "vitest": "^1.0.0",
  "playwright": "^1.40.0"
}
```

### 参考资源

- **Electron官方文档**: https://www.electronjs.org/docs
- **ProseMirror指南**: https://prosemirror.net/docs/guide/
- **LangChain.js文档**: https://js.langchain.com/docs
- **Better-SQLite3**: https://github.com/WiseLibs/better-sqlite3
- **Electron-builder配置**: https://www.electron.build/
- **宪法文件**: `.specify/memory/constitution.md`
- **功能规范**: `specs/001-novel-editor/spec.md`

---

**文档版本**: 1.0.0
**最后更新**: 2025-11-07
**审核状态**: ✅ 已通过宪法检查
**下一步**: 执行 `/speckit.tasks` 生成实现任务
