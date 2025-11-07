# Tasks: AI驱动的小说创作编辑器

**Input**: 设计文档来自 `/specs/001-novel-editor/`
**Prerequisites**: plan.md, spec.md, data-model.md, contracts/ipc-api.md, contracts/plugin-api.md, quickstart.md

**Tests**: 本规范**不包含测试任务**。根据spec.md，没有明确要求TDD方法或测试任务。

**Organization**: 任务按用户故事分组,以实现每个故事的独立实施和测试。

## 格式: `[ID] [P?] [Story] 描述`

- **[P]**: 可并行运行(不同文件,无依赖)
- **[Story]**: 任务所属的用户故事(如 US1, US2, US3)
- 描述中包含精确的文件路径

---

## Phase 1: Setup (项目初始化)

**目的**: 项目脚手架和基础结构搭建

- [x] T001 创建Electron + Vite + React项目结构,配置package.json依赖
- [x] T002 配置TypeScript编译选项(tsconfig.json用于main/renderer/preload)
- [x] T003 [P] 配置Vite构建系统(vite.config.ts用于渲染进程热更新)
- [x] T004 [P] 配置ESLint和Prettier代码规范工具
- [x] T005 [P] 创建.env.example环境变量模板文件
- [x] T006 [P] 配置electron-builder.yml打包配置(Windows NSIS + macOS DMG)
- [x] T007 创建src/shared/types目录并定义基础类型(来自data-model.md)
- [x] T008 创建src/shared/constants/ipc-channels.ts定义IPC通道常量

---

## Phase 2: Foundational (阻塞性前置任务)

**目的**: 所有用户故事依赖的核心基础设施

**⚠️ 关键**: 此阶段完成前,任何用户故事工作都无法开始

### 主进程基础设施

- [x] T009 实现主进程入口src/main/index.ts(窗口创建、生命周期管理)
- [x] T010 实现Preload脚本src/preload/index.ts(安全IPC桥接)
- [x] T011 [P] 实现日志服务src/main/services/logger/winston-logger.ts(四级日志、文件轮转)
- [x] T012 实现文件服务src/main/services/storage/file-service.ts(项目文件读写、原子操作)
- [x] T013 实现SQLite服务src/main/services/storage/sqlite-service.ts(索引数据库初始化、FTS5配置)

### 共享类型系统

- [x] T014 [P] 定义NovelProject和ProjectSettings类型src/shared/types/project.ts
- [x] T015 [P] 定义Chapter和ProseMirrorDoc类型src/shared/types/chapter.ts
- [x] T016 [P] 定义Card基类及子类型src/shared/types/card.ts
- [x] T017 [P] 定义OutlineNode类型src/shared/types/outline.ts
- [x] T018 [P] 定义AIOperationRequest类型src/shared/types/ai.ts
- [x] T019 [P] 定义IPC请求/响应类型src/shared/types/ipc.ts(SuccessResponse、ErrorResponse、PaginationParams)

### 渲染进程基础设施

- [x] T020 创建React根组件src/renderer/App.tsx(路由、全局布局)
- [x] T021 创建主布局组件src/renderer/components/layout/MainLayout.tsx(侧边栏、编辑器区域)
- [x] T022 实现IPC客户端服务src/renderer/services/ipc-client.ts(类型安全的IPC调用封装)
- [x] T023 [P] 创建项目状态管理src/renderer/stores/project-store.ts(Zustand store)
- [x] T024 [P] 创建UI状态管理src/renderer/stores/ui-store.ts(侧边栏、对话框状态)

### 数据验证

- [x] T025 [P] 实现数据验证工具src/shared/utils/validation.ts(基于Zod的schema验证)

**检查点**: 基础设施就绪 - 用户故事实施现在可以开始

---

## Phase 3: User Story 1 - 基础Markdown章节写作 (Priority: P1) 🎯 MVP

**目标**: 用户可以使用Markdown格式创建和编辑章节,内容自动保存并持久化

**独立测试**: 创建新文档 → 输入Markdown文本(标题、粗体、斜体) → 关闭应用 → 重新打开 → 验证内容完整保留且格式正确

### 实现 User Story 1

- [x] T026 [P] [US1] 实现项目创建IPC处理器src/main/ipc/project-handlers.ts(project:create)
- [x] T027 [P] [US1] 实现项目打开IPC处理器src/main/ipc/project-handlers.ts(project:open、project:list)
- [x] T028 [P] [US1] 实现项目保存IPC处理器src/main/ipc/project-handlers.ts(project:update、自动保存逻辑)
- [x] T029 [P] [US1] 实现章节CRUD IPC处理器src/main/ipc/chapter-handlers.ts(chapter:create、chapter:read、chapter:update、chapter:delete)
- [x] T030 [US1] 集成ProseMirror编辑器src/renderer/components/editor/ProseMirrorEditor.tsx(基础schema、markdown插件)
- [x] T031 [US1] 实现Markdown渲染配置src/renderer/components/editor/markdown-schema.ts(标题、粗体、斜体、列表、代码块)
- [x] T032 [US1] 创建章节编辑器容器组件src/renderer/components/editor/MarkdownEditor.tsx(集成ProseMirror、工具栏)
- [x] T033 [US1] 实现编辑器状态管理src/renderer/stores/editor-store.ts(当前章节、脏状态检测)
- [x] T034 [US1] 实现自动保存Hook src/renderer/hooks/useAutoSave.ts(2秒防抖、失败重试)
- [x] T035 [US1] 实现项目选择/创建界面src/renderer/components/project/ProjectPicker.tsx(项目列表、新建项目对话框)
- [x] T036 [US1] 实现章节列表侧边栏src/renderer/components/layout/Sidebar.tsx(章节树、点击切换)
- [x] T037 [US1] 添加项目和章节操作的日志记录(创建、打开、保存事件)
- [x] T038 [US1] 实现字数统计功能src/renderer/components/editor/WordCount.tsx(实时更新、状态栏显示)

**检查点**: 此时User Story 1应完全功能并可独立测试 - 基础写作流程完整可用

---

## Phase 4: User Story 2 - 创建和链接参考卡片 (Priority: P2)

**目标**: 用户可以创建人物/地点/物品/技能卡片,在文本中链接卡片,悬停显示卡片详情

**独立测试**: 创建多张卡片(人物、地点、物品) → 在章节中插入卡片链接 → 悬停链接验证弹窗显示 → 编辑卡片详情确保变更反映在弹窗中

### 实现 User Story 2

- [ ] T039 [P] [US2] 实现卡片CRUD IPC处理器src/main/ipc/card-handlers.ts(card:create、card:read、card:update、card:delete、card:list)
- [ ] T040 [P] [US2] 实现卡片搜索IPC处理器src/main/ipc/card-handlers.ts(card:search使用SQLite FTS5)
- [ ] T041 [US2] 创建卡片状态管理src/renderer/stores/card-store.ts(卡片库、当前选中卡片)
- [ ] T042 [P] [US2] 实现CharacterCard组件src/renderer/components/cards/CharacterCard.tsx(显示人物属性)
- [ ] T043 [P] [US2] 实现LocationCard组件src/renderer/components/cards/LocationCard.tsx(显示地点属性)
- [ ] T044 [P] [US2] 实现ItemCard组件src/renderer/components/cards/ItemCard.tsx(显示物品属性)
- [ ] T045 [P] [US2] 实现SkillCard组件src/renderer/components/cards/SkillCard.tsx(显示技能属性)
- [ ] T046 [US2] 创建卡片库管理界面src/renderer/components/cards/CardLibrary.tsx(卡片列表、筛选、新建)
- [ ] T047 [US2] 实现卡片编辑对话框src/renderer/components/cards/CardEditor.tsx(表单、属性编辑、验证)
- [ ] T048 [US2] 实现卡片链接ProseMirror节点src/renderer/components/editor/card-link-node.ts(自定义节点类型、双括号解析)
- [ ] T049 [US2] 实现卡片链接输入插件src/renderer/components/editor/card-link-input-plugin.ts([[语法触发自动完成)
- [ ] T050 [US2] 实现卡片悬浮预览组件src/renderer/components/editor/CardLinkPopup.tsx(Popover定位、卡片详情显示)
- [ ] T051 [US2] 实现卡片链接高亮渲染src/renderer/components/editor/card-link-decoration.ts(颜色区分、移除括号显示)
- [ ] T052 [US2] 实现useCardLink Hook src/renderer/hooks/useCardLink.ts(卡片引用追踪、悬停状态)
- [ ] T053 [US2] 更新Markdown解析器src/shared/utils/markdown-parser.ts(识别[[CardName]]语法)
- [ ] T054 [US2] 更新SQLite索引src/main/services/storage/sqlite-service.ts(card_references表维护)
- [ ] T055 [US2] 添加卡片操作日志(创建、更新、删除、链接解析事件)

**检查点**: 此时User Stories 1和2应同时独立工作 - 基础写作 + 卡片系统完整

---

## Phase 5: User Story 3 - 大纲驱动的章节组织 (Priority: P2)

**目标**: 用户可以创建层级大纲结构,将章节挂载到大纲节点,可视化跟踪叙事流程

**独立测试**: 创建多级大纲(第一幕 > 章节弧 > 情节点) → 创建多个章节 → 将每章挂载到不同大纲节点 → 在导航界面验证章节-大纲关联关系

### 实现 User Story 3

- [ ] T056 [P] [US3] 实现大纲CRUD IPC处理器src/main/ipc/outline-handlers.ts(outline:create、outline:update、outline:delete)
- [ ] T057 [P] [US3] 实现大纲关联IPC处理器src/main/ipc/outline-handlers.ts(outline:attach-chapter、outline:detach-chapter)
- [ ] T058 [US3] 创建大纲状态管理src/renderer/stores/outline-store.ts(树结构、展开/折叠状态)
- [ ] T059 [US3] 实现大纲节点组件src/renderer/components/outline/OutlineNode.tsx(递归渲染、拖拽重排)
- [ ] T060 [US3] 实现大纲树组件src/renderer/components/outline/OutlineTree.tsx(树视图、添加/删除节点)
- [ ] T061 [US3] 实现章节-大纲关联UI src/renderer/components/outline/ChapterAttachment.tsx(下拉选择、关联显示)
- [ ] T062 [US3] 在章节编辑器添加大纲信息显示src/renderer/components/editor/OutlineIndicator.tsx(当前章节所属大纲节点)
- [ ] T063 [US3] 实现大纲编辑对话框src/renderer/components/outline/OutlineEditor.tsx(节点标题、描述、状态)
- [ ] T064 [US3] 实现大纲视图布局src/renderer/components/outline/OutlinePanel.tsx(左侧面板、章节映射高亮)
- [ ] T065 [US3] 添加大纲数据验证src/shared/utils/validation.ts(循环引用检测、层级限制10层)
- [ ] T066 [US3] 实现大纲导航逻辑(点击节点 → 显示关联章节列表 → 快速跳转)
- [ ] T067 [US3] 添加大纲操作日志(创建、更新、删除、章节挂载事件)

**检查点**: 所有用户故事(1、2、3)应独立功能 - 写作 + 卡片 + 大纲完整

---

## Phase 6: User Story 4 - AI辅助段落增强 (Priority: P3)

**目标**: 用户选择段落后可请求AI扩写/缩写/改写,AI返回建议,用户可接受/拒绝/迭代

**独立测试**: 编写段落 → 选中文本 → 请求AI扩写/缩写/改写 → 验证AI返回上下文相关建议 → 接受建议替换原文

### 实现 User Story 4

- [ ] T068 [P] [US4] 集成LangChain.js依赖src/main/services/ai/langchain-setup.ts(初始化配置)
- [ ] T069 [P] [US4] 实现OpenAI适配器src/main/services/ai/openai-adapter.ts(流式响应、错误处理)
- [ ] T070 [P] [US4] 实现Anthropic适配器src/main/services/ai/anthropic-adapter.ts(Claude API集成)
- [ ] T071 [US4] 实现AI服务基类src/main/services/ai/ai-service.ts(提供商抽象、重试逻辑、超时控制)
- [ ] T072 [P] [US4] 实现段落扩写IPC处理器src/main/ipc/ai-handlers.ts(ai:expand,5秒超时)
- [ ] T073 [P] [US4] 实现段落缩写IPC处理器src/main/ipc/ai-handlers.ts(ai:condense,5秒超时)
- [ ] T074 [P] [US4] 实现段落改写IPC处理器src/main/ipc/ai-handlers.ts(ai:rewrite,5秒超时)
- [ ] T075 [US4] 创建AI操作状态管理src/renderer/stores/ai-store.ts(请求队列、处理状态)
- [ ] T076 [US4] 实现AI工具栏组件src/renderer/components/ai/AIToolbar.tsx(扩写/缩写/改写按钮)
- [ ] T077 [US4] 实现AI结果展示对话框src/renderer/components/ai/AIResultDialog.tsx(建议预览、接受/拒绝/重试)
- [ ] T078 [US4] 实现useAIOperation Hook src/renderer/hooks/useAIOperation.ts(操作触发、加载状态、错误处理)
- [ ] T079 [US4] 实现AI操作进度指示器src/renderer/components/ai/AIProgressIndicator.tsx(流式响应显示)
- [ ] T080 [US4] 在编辑器集成AI工具栏(选中文本时显示浮动工具栏)
- [ ] T081 [US4] 实现AI操作历史记录src/renderer/components/ai/AIHistory.tsx(记录用户操作、token使用)
- [ ] T082 [US4] 添加AI配置界面src/renderer/components/settings/AISettings.tsx(API密钥、提供商选择、模型参数)
- [ ] T083 [US4] 实现AI操作日志(请求、响应、token使用、用户操作)
- [ ] T084 [US4] 实现离线检测和AI功能禁用逻辑src/renderer/utils/network-status.ts(状态栏指示器)

**检查点**: User Story 4完成 - AI段落增强功能可用

---

## Phase 7: User Story 5 - AI驱动的章节生成 (Priority: P3)

**目标**: 用户提供创作思路、关联卡片和大纲,AI生成完整章节草稿,用户可编辑

**独立测试**: 创建章节brief(情节描述) → 关联人物/地点卡片和大纲节点 → 请求AI生成 → 验证生成章节包含brief要素和卡片细节一致

### 实现 User Story 5

- [ ] T085 [P] [US5] 实现章节生成IPC处理器src/main/ipc/ai-handlers.ts(ai:generate-chapter,30秒超时)
- [ ] T086 [US5] 实现章节生成提示词模板src/main/services/ai/prompts/chapter-generation.ts(卡片上下文、大纲集成)
- [ ] T087 [US5] 创建创作思路编辑器src/renderer/components/editor/CreativeBriefEditor.tsx(章节元数据区域)
- [ ] T088 [US5] 实现章节生成对话框src/renderer/components/ai/ChapterGenerateDialog.tsx(brief输入、卡片选择、大纲关联)
- [ ] T089 [US5] 实现章节生成进度组件src/renderer/components/ai/ChapterGenerateProgress.tsx(实时流式显示、字数统计)
- [ ] T090 [US5] 在章节列表添加"AI生成章节"按钮(快速访问)
- [ ] T091 [US5] 实现生成参数配置src/renderer/components/ai/GenerationSettings.tsx(温度、最大token、语气风格)
- [ ] T092 [US5] 实现生成结果预览src/renderer/components/ai/GeneratedChapterPreview.tsx(接受 → 替换内容,拒绝 → 重新生成)
- [ ] T093 [US5] 添加章节生成历史记录(保存多个版本供对比)
- [ ] T094 [US5] 实现卡片上下文注入逻辑(自动提取关联卡片属性到提示词)
- [ ] T095 [US5] 添加章节生成操作日志(brief、上下文、生成内容、用户操作)

**检查点**: User Story 5完成 - AI章节生成功能可用

---

## Phase 8: User Story 6 - 一致性检查和警报 (Priority: P3)

**目标**: 用户运行一致性检查后,系统分析多章节中的矛盾(人物描述、时间线、地点),提供具体警报和段落引用

**独立测试**: 编写包含故意矛盾的多章节(人物眼睛颜色变化、时间线冲突) → 运行一致性检查 → 验证系统标记矛盾并提供章节段落引用

### 实现 User Story 6

- [ ] T096 [P] [US6] 实现一致性检查IPC处理器src/main/ipc/ai-handlers.ts(ai:check-consistency,2分钟超时)
- [ ] T097 [US6] 实现实体识别服务src/main/services/consistency/entity-extractor.ts(从章节提取人物、地点、事件)
- [ ] T098 [US6] 实现规则引擎src/main/services/consistency/rule-engine.ts(时间线矛盾、名称不一致检测)
- [ ] T099 [US6] 实现LLM辅助检查src/main/services/consistency/llm-checker.ts(语义矛盾检测,如性格描述冲突)
- [ ] T100 [US6] 创建一致性检查状态管理src/renderer/stores/consistency-store.ts(检查结果、过滤器)
- [ ] T101 [US6] 实现一致性检查触发按钮src/renderer/components/consistency/CheckButton.tsx(工具栏、侧边栏)
- [ ] T102 [US6] 实现检查结果面板src/renderer/components/consistency/ConsistencyPanel.tsx(问题列表、严重程度标记)
- [ ] T103 [US6] 实现问题详情卡片src/renderer/components/consistency/IssueCard.tsx(描述、位置、建议)
- [ ] T104 [US6] 实现段落导航功能(点击问题 → 跳转到冲突段落并高亮)
- [ ] T105 [US6] 实现问题解决标记src/renderer/components/consistency/IssueActions.tsx(已解决、忽略、待处理)
- [ ] T106 [US6] 实现检查历史记录src/renderer/components/consistency/CheckHistory.tsx(保存检查结果供后续查看)
- [ ] T107 [US6] 添加过滤和排序功能(按类型、严重程度、章节筛选问题)
- [ ] T108 [US6] 实现检查进度指示器src/renderer/components/consistency/CheckProgress.tsx(分析章节数、当前进度)
- [ ] T109 [US6] 添加一致性检查日志(检查范围、发现问题、解决状态)

**检查点**: User Story 6完成 - 一致性检查功能可用

---

## Phase 9: User Story 7 - AI故事模板库 (Priority: P4)

**目标**: 用户浏览故事模板库(复仇、英雄之旅、悬疑),选择模板后AI根据用户前提生成自定义大纲

**独立测试**: 浏览模板库 → 选择"复仇故事"模板 → 提供故事前提 → 验证AI生成包含模板情节点的自定义大纲

### 实现 User Story 7

- [ ] T110 [P] [US7] 创建内置模板数据src/main/data/built-in-templates.ts(20-30个预定义模板JSON)
- [ ] T111 [P] [US7] 实现模板管理IPC处理器src/main/ipc/template-handlers.ts(template:list、template:get)
- [ ] T112 [US7] 实现大纲生成IPC处理器src/main/ipc/ai-handlers.ts(ai:generate-outline,基于模板)
- [ ] T113 [US7] 实现大纲生成提示词模板src/main/services/ai/prompts/outline-generation.ts(模板结构 + 用户前提融合)
- [ ] T114 [US7] 创建模板库界面src/renderer/components/templates/TemplateLibrary.tsx(分类浏览、搜索)
- [ ] T115 [US7] 实现模板卡片组件src/renderer/components/templates/TemplateCard.tsx(名称、描述、情节点预览)
- [ ] T116 [US7] 实现模板详情对话框src/renderer/components/templates/TemplateDetail.tsx(完整情节点列表、使用示例)
- [ ] T117 [US7] 实现故事前提输入表单src/renderer/components/templates/PremiseForm.tsx(主角、冲突、目标等字段)
- [ ] T118 [US7] 实现大纲生成预览src/renderer/components/templates/OutlinePreview.tsx(生成的大纲树预览、编辑)
- [ ] T119 [US7] 实现模板应用流程(选择模板 → 输入前提 → 生成大纲 → 导入到项目)
- [ ] T120 [US7] 添加自定义模板功能src/renderer/components/templates/CustomTemplateEditor.tsx(用户可创建模板)
- [ ] T121 [US7] 实现模板使用统计(跟踪流行模板)
- [ ] T122 [US7] 添加模板操作日志(使用模板、生成大纲、自定义模板)

**检查点**: User Story 7完成 - 模板库和AI大纲生成功能可用

---

## Phase 10: Polish & Cross-Cutting Concerns (润色和跨功能改进)

**目的**: 影响多个用户故事的改进和完善

### UI/UX 完善

- [ ] T123 [P] 实现全局搜索功能src/renderer/components/search/GlobalSearch.tsx(章节、卡片、大纲全文搜索)
- [ ] T124 [P] 实现导出功能src/main/ipc/export-handlers.ts(Markdown、纯文本导出)
- [ ] T125 [P] 实现设置界面src/renderer/components/settings/SettingsPanel.tsx(AI配置、编辑器配置、导出配置)
- [ ] T126 [P] 优化性能 - 实现虚拟滚动src/renderer/components/editor/VirtualizedEditor.tsx(10万字文档优化)
- [ ] T127 [P] 实现快捷键系统src/renderer/hooks/useKeyboardShortcuts.ts(常用操作快捷键)
- [ ] T128 [P] 添加撤销/重做功能src/renderer/stores/history-store.ts(基于ProseMirror history插件)

### 插件系统(扩展性)

- [ ] T129 实现插件加载器src/main/plugins/plugin-manager.ts(扫描、加载、生命周期管理)
- [ ] T130 实现插件API接口src/main/plugins/plugin-api.ts(按contracts/plugin-api.md定义)
- [ ] T131 创建示例插件plugins/example-plugin/index.js(演示卡片类型扩展)
- [ ] T132 实现插件配置UI src/renderer/components/plugins/PluginManager.tsx(启用/禁用、配置)

### 打包和更新

- [ ] T133 配置Windows打包electron-builder.yml(NSIS安装器、图标、文件关联)
- [ ] T134 配置macOS打包electron-builder.yml(DMG、代码签名、公证)
- [ ] T135 集成electron-updater自动更新src/main/services/updater/auto-updater.ts(后台下载、更新提示)

### 文档和验证

- [ ] T136 [P] 创建README.md用户文档(安装、功能介绍、快速开始)
- [ ] T137 [P] 验证quickstart.md中的开发环境搭建步骤(确保可执行)
- [ ] T138 [P] 创建用户手册docs/user-guide.md(功能说明、最佳实践)

### 代码质量

- [ ] T139 [P] 代码审查和重构(提取重复逻辑、优化性能热点)
- [ ] T140 [P] 安全加固(输入验证、XSS防护、API密钥安全提示)
- [ ] T141 [P] 日志完善(确保所有关键操作覆盖,日志级别正确)

---

## 依赖关系与执行顺序

### 阶段依赖

- **Setup (Phase 1)**: 无依赖 - 可立即开始
- **Foundational (Phase 2)**: 依赖Setup完成 - **阻塞所有用户故事**
- **User Stories (Phase 3-9)**: 所有依赖Foundational完成
  - 用户故事间可并行(如有足够人力)
  - 或按优先级顺序(P1 → P2 → P3 → P4)
- **Polish (Phase 10)**: 依赖所有期望用户故事完成

### 用户故事依赖

- **User Story 1 (P1)**: Foundational完成后即可开始 - 无其他故事依赖
- **User Story 2 (P2)**: Foundational完成后即可开始 - 独立于US1(但可集成)
- **User Story 3 (P2)**: Foundational完成后即可开始 - 独立于US1/US2(但可集成)
- **User Story 4 (P3)**: Foundational完成后即可开始 - 可独立测试段落AI操作
- **User Story 5 (P3)**: Foundational完成后即可开始 - 建议US2/US3先完成以提供卡片和大纲上下文
- **User Story 6 (P3)**: Foundational完成后即可开始 - 建议US1/US2完成以有内容可检查
- **User Story 7 (P4)**: Foundational完成后即可开始 - 建议US3完成以导入生成的大纲

### 每个用户故事内部

- 模型/类型定义在服务之前
- 服务在IPC处理器之前
- IPC处理器在UI组件之前
- 核心实现在集成之前
- 故事完成后再进入下一优先级

### 并行机会

- Setup阶段所有标记[P]的任务可并行
- Foundational阶段所有标记[P]的任务可并行(Phase 2内)
- Foundational完成后,所有用户故事可并行开始(如团队容量允许)
- 每个用户故事内标记[P]的任务可并行(不同文件、无依赖)
- 不同用户故事可由不同团队成员并行工作

---

## 并行示例: User Story 1

```bash
# 并行启动User Story 1的IPC处理器(不同文件):
Task: "实现项目创建IPC处理器src/main/ipc/project-handlers.ts(project:create)"
Task: "实现项目打开IPC处理器src/main/ipc/project-handlers.ts(project:open、project:list)"
Task: "实现章节CRUD IPC处理器src/main/ipc/chapter-handlers.ts"

# 并行启动UI组件(不同文件):
Task: "实现项目选择/创建界面src/renderer/components/project/ProjectPicker.tsx"
Task: "实现章节列表侧边栏src/renderer/components/layout/Sidebar.tsx"
Task: "实现字数统计功能src/renderer/components/editor/WordCount.tsx"
```

---

## 实施策略

### MVP优先 (仅User Story 1)

1. 完成Phase 1: Setup
2. 完成Phase 2: Foundational (关键 - 阻塞所有故事)
3. 完成Phase 3: User Story 1
4. **停止并验证**: 独立测试User Story 1
5. 准备好则部署/演示

### 增量交付

1. 完成Setup + Foundational → 基础就绪
2. 添加User Story 1 → 独立测试 → 部署/演示 (MVP!)
3. 添加User Story 2 → 独立测试 → 部署/演示
4. 添加User Story 3 → 独立测试 → 部署/演示
5. 添加User Story 4 → 独立测试 → 部署/演示
6. 添加User Story 5 → 独立测试 → 部署/演示
7. 添加User Story 6 → 独立测试 → 部署/演示
8. 添加User Story 7 → 独立测试 → 部署/演示
9. 每个故事增加价值而不破坏之前故事

### 并行团队策略

多开发者情况:

1. 团队共同完成Setup + Foundational
2. Foundational完成后:
   - 开发者A: User Story 1
   - 开发者B: User Story 2
   - 开发者C: User Story 3
   - 开发者D: User Story 4
3. 故事独立完成和集成

---

## 注意事项

- [P]任务 = 不同文件,无依赖
- [Story]标签将任务映射到特定用户故事以便追溯
- 每个用户故事应可独立完成和测试
- 每个任务或逻辑组完成后提交
- 在任何检查点停止以独立验证故事
- 避免:模糊任务、相同文件冲突、破坏独立性的跨故事依赖

---

## 总结统计

- **总任务数**: 141个任务
- **User Story 1任务数**: 13个任务 (T026-T038) 🎯 MVP
- **User Story 2任务数**: 17个任务 (T039-T055)
- **User Story 3任务数**: 12个任务 (T056-T067)
- **User Story 4任务数**: 17个任务 (T068-T084)
- **User Story 5任务数**: 11个任务 (T085-T095)
- **User Story 6任务数**: 14个任务 (T096-T109)
- **User Story 7任务数**: 13个任务 (T110-T122)
- **Setup任务数**: 8个任务 (T001-T008)
- **Foundational任务数**: 17个任务 (T009-T025)
- **Polish任务数**: 19个任务 (T123-T141)

### 建议MVP范围

**MVP = Phase 1 (Setup) + Phase 2 (Foundational) + Phase 3 (User Story 1)**

- 总计38个任务
- 提供基础Markdown写作和自动保存功能
- 可独立验证和演示
- 为后续故事奠定坚实基础

### 并行机会识别

- **Setup阶段**: 6个任务可并行 (T003-T006, T007, T008)
- **Foundational阶段**: 12个任务可并行 (所有类型定义T014-T019, T011, T023-T025)
- **User Story 2**: 7个任务可并行 (T039-T040, T042-T045)
- **User Story 3**: 2个任务可并行 (T056-T057)
- **User Story 4**: 5个任务可并行 (T068-T070, T072-T074)
- **User Story 7**: 2个任务可并行 (T110-T111)
- **Polish阶段**: 9个任务可并行 (T123-T128, T136-T138, T139-T141)

### 独立测试标准

每个用户故事都定义了明确的独立测试标准:

- ✅ **US1**: 创建文档 → 写入Markdown → 重启 → 验证持久化
- ✅ **US2**: 创建卡片 → 插入链接 → 悬停 → 验证弹窗显示
- ✅ **US3**: 创建大纲 → 挂载章节 → 验证关联可视化
- ✅ **US4**: 写段落 → 选中 → AI操作 → 验证建议质量
- ✅ **US5**: 写brief → 关联卡片/大纲 → AI生成 → 验证章节质量
- ✅ **US6**: 写矛盾内容 → 运行检查 → 验证问题标记
- ✅ **US7**: 选模板 → 输入前提 → 验证生成大纲符合模板

---

**格式验证**: ✅ 所有141个任务遵循检查表格式 (复选框、任务ID、标签、文件路径)

**下一步**: 执行 `/speckit.implement` 开始按任务实施
