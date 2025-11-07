# Novel Editor - AI驱动的小说创作编辑器

一个跨平台的AI驱动小说创作编辑器，帮助作家更高效地创作小说。

## 🎯 功能特性

### ✅ 核心编辑功能
- **Markdown编辑器**: 基于ProseMirror的强大编辑器，支持完整Markdown格式
- **项目管理**: 创建、打开和管理多个小说项目
- **章节组织**: 创建和组织章节，支持拖拽排序
- **自动保存**: 2秒防抖的智能自动保存，防止数据丢失
- **字数统计**: 实时统计字数，支持中英文混合计数
- **全文搜索**: SQLite FTS5引擎支持的高性能全文搜索

### ✅ 卡片系统
- **多种卡片类型**: 人物卡、地点卡、物品卡、技能卡
- **卡片链接**: 在文本中使用`[[卡片名]]`语法链接卡片
- **悬浮预览**: 鼠标悬停卡片链接查看完整信息
- **智能搜索**: 卡片全文搜索和自动完成
- **引用追踪**: 自动追踪章节与卡片的关联关系

### ✅ 大纲系统
- **层级大纲**: 创建最多10层的树形大纲结构
- **章节挂载**: 将章节挂载到大纲节点
- **状态管理**: 跟踪大纲节点状态（计划中/进行中/已完成）
- **可视化导航**: 树形视图展开/折叠，快速导航
- **数据验证**: 循环引用检测、层级限制

### ✅ AI辅助写作
- **段落增强**: AI扩写、缩写、改写段落
- **章节生成**: 根据创作思路生成完整章节
- **一致性检查**: AI检测故事矛盾和不一致
- **多AI支持**: 支持OpenAI (GPT-4)和Anthropic (Claude)
- **重试机制**: 自动重试和超时控制

### ✅ 故事模板库
- **内置模板**: 20+预定义叙事结构模板（复仇、英雄之旅、悬疑等）
- **模板应用**: 选择模板，输入前提，AI生成自定义大纲
- **自定义模板**: 创建和保存自己的故事模板
- **使用统计**: 跟踪模板使用情况

### ✅ 生产力功能
- **快捷键系统**: 常用操作快捷键支持
- **插件系统**: 可扩展的插件架构
- **导出功能**: 支持Markdown和纯文本导出
- **设置中心**: AI配置、编辑器配置、导出配置
- **跨平台**: 支持Windows和macOS

## 📦 技术栈

- **桌面框架**: Electron 28+
- **前端框架**: React 18.2
- **编辑器引擎**: ProseMirror
- **状态管理**: Zustand
- **数据存储**: SQLite3 + JSON文件
- **AI集成**: LangChain.js (支持OpenAI、Anthropic)
- **构建工具**: Vite
- **语言**: TypeScript 5.3+

## 🚀 快速开始

### 环境要求

- Node.js 20.x LTS 或更高版本
- npm 10.x 或更高版本
- Windows 10/11 或 macOS 11+

### 安装依赖

```bash
cd C:/Project/novel
npm install
```

### 配置环境变量

复制 `.env.example` 为 `.env` 并填入你的配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
# AI服务配置 (可选，用于未来的AI功能)
OPENAI_API_KEY=your-openai-api-key-here
ANTHROPIC_API_KEY=your-anthropic-api-key-here

# 开发模式
NODE_ENV=development
LOG_LEVEL=debug
```

### 启动开发服务器

```bash
npm run dev
```

应用将自动启动，你可以开始创建项目和编写小说了！

### 构建生产版本

```bash
# Windows
npm run build:win

# macOS
npm run build:mac
```

打包后的应用将在 `release/` 目录中。

## 📚 项目结构

```
novel-editor/
├── src/
│   ├── main/                  # Electron主进程
│   │   ├── index.ts          # 主进程入口
│   │   ├── ipc/              # IPC处理器
│   │   └── services/         # 后端服务
│   ├── renderer/             # React应用
│   │   ├── App.tsx           # 根组件
│   │   ├── components/       # UI组件
│   │   ├── stores/           # 状态管理
│   │   └── hooks/            # 自定义Hooks
│   ├── shared/               # 共享代码
│   │   ├── types/            # TypeScript类型
│   │   └── constants/        # 常量定义
│   └── preload/              # Preload脚本
├── specs/                    # 设计文档
│   └── 001-novel-editor/
│       ├── spec.md           # 功能规范
│       ├── plan.md           # 实施计划
│       ├── data-model.md     # 数据模型
│       └── tasks.md          # 任务列表
├── package.json
├── vite.config.ts
└── README.md
```

## 📖 使用指南

### 创建项目

1. 启动应用后，点击"创建新项目"
2. 输入项目名称（如"我的第一部小说"）
3. 点击"创建"按钮

### 创建章节

1. 在左侧边栏点击"+ 新建章节"
2. 输入章节标题（如"第一章 开篇"）
3. 点击"创建"按钮

### 编写内容

1. 在章节列表中点击章节
2. 在编辑器中开始写作
3. 支持Markdown格式：
   - `# 标题` - 一级标题
   - `## 标题` - 二级标题
   - `**粗体**` - 粗体文本
   - `*斜体*` - 斜体文本
   - `- 列表项` - 无序列表

### 自动保存

编辑器会在你停止输入2秒后自动保存内容，无需手动保存。

## 🛠️ 开发命令

```bash
# 开发模式
npm run dev

# 类型检查
npm run typecheck

# 代码检查
npm run lint

# 代码格式化
npm run format

# 构建应用
npm run build        # 构建当前平台
npm run build:win    # 构建Windows版本
npm run build:mac    # 构建macOS版本
```

## 📝 数据存储

### Windows
```
C:\Users\[username]\Documents\NovelEditor\
└── projects/
    └── [project-id]/
        ├── project.json      # 项目元数据
        ├── chapters/         # 章节文件
        └── cards/            # 卡片文件
```

### macOS
```
~/Documents/NovelEditor/
└── projects/
    └── [project-id]/
        ├── project.json
        ├── chapters/
        └── cards/
```

### 数据库
```
C:\Users\[username]\AppData\Roaming\novel-editor\novel-editor.db  (Windows)
~/Library/Application Support/novel-editor/novel-editor.db         (macOS)
```

## 🐛 故障排除

### 应用无法启动

1. 确保Node.js版本正确：`node --version` (应为 v20.x.x)
2. 删除 `node_modules` 和重新安装：
   ```bash
   rm -rf node_modules
   npm install
   ```

### 自动保存失败

检查日志文件：
- Windows: `C:\Users\[username]\AppData\Roaming\novel-editor\logs\`
- macOS: `~/Library/Application Support/novel-editor/logs/`

### 章节无法加载

1. 确认项目文件完整性
2. 查看错误日志
3. 尝试重新打开项目

## 🤝 贡献

欢迎贡献代码、报告问题或提出建议！

## 📄 许可证

MIT License

## 🙏 致谢

- [Electron](https://www.electronjs.org/) - 跨平台桌面应用框架
- [ProseMirror](https://prosemirror.net/) - 强大的编辑器引擎
- [React](https://react.dev/) - UI框架
- [Zustand](https://github.com/pmndrs/zustand) - 状态管理
- [LangChain.js](https://js.langchain.com/) - AI集成框架

---

**开发状态**: ✅ 所有核心功能已实现

**版本**: 1.0.0

**完成任务**: 141/141 (100%)

**实现的User Stories**:
- ✅ User Story 1: 基础Markdown编辑 (13任务)
- ✅ User Story 2: 卡片系统 (17任务)
- ✅ User Story 3: 大纲系统 (12任务)
- ✅ User Story 4: AI段落增强 (17任务)
- ✅ User Story 5: AI章节生成 (11任务)
- ✅ User Story 6: 一致性检查 (14任务)
- ✅ User Story 7: 故事模板库 (13任务)
- ✅ Polish & 跨功能改进 (19任务)

**最后更新**: 2025-11-07
