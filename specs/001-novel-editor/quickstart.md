# 快速入门指南

**项目**: 001-novel-editor | **日期**: 2025-11-07 | **版本**: 1.0.0

## 欢迎

欢迎加入AI驱动的小说创作编辑器开发！本指南将帮助你在30分钟内搭建开发环境并运行应用。

---

## 前置要求

### 必需工具

- **Node.js**: 20.x LTS 或更高版本
- **npm**: 10.x 或更高版本（随Node.js安装）
- **Git**: 2.x 或更高版本
- **VSCode**: 推荐的IDE（或其他支持TypeScript的编辑器）

### 可选工具

- **Rust**: 1.70+ （如果需要编译原生模块）
- **Python**: 3.10+ （某些构建脚本需要）

### 系统要求

- **Windows**: Windows 10/11 64位
- **macOS**: macOS 11+ (Big Sur或更新)
- **Linux**: 暂不支持（未来版本）

---

## 安装步骤

### 1. 克隆仓库

```bash
git clone https://github.com/your-org/novel-editor.git
cd novel-editor
```

### 2. 安装依赖

```bash
# 安装npm依赖
npm install

# 可选：安装Rust依赖（如果使用原生模块）
# cd native && cargo build --release
```

### 3. 配置环境变量

复制环境变量模板：

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入你的配置：

```env
# AI服务配置
CLAUDE_API_KEY=your-api-key-here
OPENAI_API_KEY=your-api-key-here

# 开发模式
NODE_ENV=development
LOG_LEVEL=debug

# 数据目录（可选，默认用户文档目录）
# DATA_PATH=/path/to/data
```

### 4. 启动开发服务器

```bash
# 启动渲染进程开发服务器 + 主进程
npm run dev
```

应用会自动打开，默认显示欢迎页面。

---

## 项目结构

```
novel-editor/
├── src/
│   ├── main/                  # Electron主进程
│   │   ├── index.ts          # 主进程入口
│   │   ├── ipc/              # IPC处理器
│   │   ├── services/         # 后端服务（文件、AI、索引）
│   │   └── utils/            # 工具函数
│   ├── renderer/             # Electron渲染进程
│   │   ├── main.tsx          # React入口
│   │   ├── App.tsx           # 根组件
│   │   ├── components/       # UI组件
│   │   ├── features/         # 功能模块
│   │   │   ├── editor/       # 编辑器
│   │   │   ├── cards/        # 卡片系统
│   │   │   ├── outline/      # 大纲
│   │   │   └── ai/           # AI助手
│   │   ├── stores/           # Zustand状态管理
│   │   └── hooks/            # 自定义Hooks
│   ├── shared/               # 共享代码（主进程+渲染进程）
│   │   ├── types/            # TypeScript类型定义
│   │   ├── constants/        # 常量
│   │   └── utils/            # 共享工具函数
│   └── preload/              # Preload脚本
│       └── index.ts          # 暴露IPC API到渲染进程
├── specs/                    # 设计文档
│   └── 001-novel-editor/
│       ├── spec.md           # 功能规范
│       ├── plan.md           # 实施计划
│       ├── data-model.md     # 数据模型
│       ├── contracts/        # API契约
│       └── research*.md      # 技术研究
├── tests/
│   ├── unit/                 # 单元测试（Vitest）
│   └── e2e/                  # 端到端测试（Playwright）
├── plugins/                  # 插件目录
├── public/                   # 静态资源
├── .env.example              # 环境变量模板
├── package.json
├── tsconfig.json
├── vite.config.ts            # Vite配置（渲染进程）
└── electron-builder.yml      # 打包配置
```

---

## 核心概念

### Electron架构

```
┌─────────────────────────────────────────┐
│          Electron应用                    │
├─────────────────────────────────────────┤
│  主进程 (Main Process)                   │
│  - Node.js运行时                         │
│  - 文件系统访问                          │
│  - IPC服务器                             │
│  - AI服务调用                            │
│  - SQLite数据库                          │
├─────────────────────────────────────────┤
│  ←→ IPC通信（electron-typed-ipc）        │
├─────────────────────────────────────────┤
│  渲染进程 (Renderer Process)             │
│  - React 18                             │
│  - ProseMirror编辑器                     │
│  - Zustand状态管理                       │
│  - 无文件系统访问（通过IPC）              │
└─────────────────────────────────────────┘
```

### 数据流

```
用户操作 → React组件 → Zustand Store → IPC调用
                                          ↓
                                      主进程处理
                                          ↓
                                    文件系统/数据库
                                          ↓
                                      IPC响应
                                          ↓
                                    Store更新 → UI重渲染
```

---

## 开发工作流

### 1. 创建新功能

```bash
# 1. 创建功能分支
git checkout -b feature/your-feature-name

# 2. 创建功能模块目录
mkdir -p src/renderer/features/your-feature

# 3. 创建组件、hooks、类型定义
touch src/renderer/features/your-feature/{Component.tsx,hooks.ts,types.ts}
```

### 2. 添加IPC API

#### 主进程Handler

```typescript
// src/main/ipc/handlers/yourFeature.ts
import { ipcMain } from 'electron';
import { YourService } from '../services/YourService';

export function registerYourFeatureHandlers(service: YourService) {
  ipcMain.handle('your-feature:action', async (event, request) => {
    try {
      const result = await service.doSomething(request);
      return { success: true, data: result, timestamp: Date.now() };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'ACTION_FAILED',
          message: error.message,
        },
        timestamp: Date.now(),
      };
    }
  });
}
```

#### Preload暴露

```typescript
// src/preload/index.ts
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  yourFeature: {
    action: (request) => ipcRenderer.invoke('your-feature:action', request),
  },
});
```

#### 渲染进程调用

```typescript
// src/renderer/features/your-feature/hooks.ts
export function useYourFeature() {
  const performAction = async (params) => {
    const response = await window.api.yourFeature.action(params);
    if (response.success) {
      return response.data;
    } else {
      throw new Error(response.error.message);
    }
  };

  return { performAction };
}
```

### 3. 添加UI组件

```typescript
// src/renderer/features/your-feature/Component.tsx
import React from 'react';
import { useYourFeature } from './hooks';

export function YourFeatureComponent() {
  const { performAction } = useYourFeature();

  const handleClick = async () => {
    try {
      const result = await performAction({ param: 'value' });
      console.log('Success:', result);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  return (
    <div>
      <button onClick={handleClick}>执行操作</button>
    </div>
  );
}
```

### 4. 添加测试

```typescript
// tests/unit/features/your-feature.test.ts
import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useYourFeature } from '@/features/your-feature/hooks';

describe('useYourFeature', () => {
  it('should perform action successfully', async () => {
    const { result } = renderHook(() => useYourFeature());
    const data = await result.current.performAction({ param: 'test' });
    expect(data).toBeDefined();
  });
});
```

运行测试：

```bash
npm run test:unit
npm run test:e2e
```

---

## 常用命令

```bash
# 开发
npm run dev                    # 启动开发服务器
npm run dev:main               # 仅启动主进程（需要手动启动渲染进程）
npm run dev:renderer           # 仅启动渲染进程

# 构建
npm run build                  # 构建生产版本
npm run build:main             # 构建主进程
npm run build:renderer         # 构建渲染进程

# 打包
npm run package                # 打包应用（不创建安装包）
npm run make                   # 创建安装包（Windows: .exe, macOS: .dmg）

# 测试
npm run test                   # 运行所有测试
npm run test:unit              # 单元测试
npm run test:e2e               # E2E测试
npm run test:coverage          # 测试覆盖率

# 代码质量
npm run lint                   # ESLint检查
npm run lint:fix               # 自动修复lint问题
npm run type-check             # TypeScript类型检查
npm run format                 # Prettier格式化

# 其他
npm run clean                  # 清理构建产物
npm run reset                  # 重置依赖（删除node_modules并重新安装）
```

---

## 调试技巧

### 主进程调试

#### VSCode配置

创建 `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Electron: Main",
      "type": "node",
      "request": "launch",
      "cwd": "${workspaceFolder}",
      "runtimeExecutable": "${workspaceFolder}/node_modules/.bin/electron",
      "windows": {
        "runtimeExecutable": "${workspaceFolder}/node_modules/.bin/electron.cmd"
      },
      "args": [".", "--remote-debugging-port=9223"],
      "outputCapture": "std",
      "sourceMaps": true,
      "resolveSourceMapLocations": ["${workspaceFolder}/**", "!**/node_modules/**"]
    }
  ]
}
```

使用：
1. 在VSCode中按 `F5`
2. 在代码中设置断点
3. 调试器会自动停在断点处

### 渲染进程调试

#### 使用Chrome DevTools

应用运行时按 `Ctrl+Shift+I` (Windows) 或 `Cmd+Option+I` (macOS) 打开开发者工具。

#### React DevTools

```bash
npm install -D react-devtools

# 启动React DevTools
npx react-devtools
```

在应用中按 `Ctrl+Shift+R` 连接。

### 日志查看

日志文件位置：

- **Windows**: `C:\Users\<用户名>\AppData\Roaming\novel-editor\logs\`
- **macOS**: `~/Library/Logs/novel-editor/`

实时查看日志：

```bash
# Windows (PowerShell)
Get-Content -Path "$env:APPDATA\novel-editor\logs\main.log" -Wait

# macOS/Linux
tail -f ~/Library/Logs/novel-editor/main.log
```

---

## ProseMirror编辑器快速入门

### 基本概念

```typescript
import { EditorState } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { Schema, DOMParser } from 'prosemirror-model';
import { schema } from 'prosemirror-schema-basic';

// 创建编辑器状态
const state = EditorState.create({
  schema,
  doc: DOMParser.fromSchema(schema).parse(document.querySelector('#content')),
});

// 创建编辑器视图
const view = new EditorView(document.querySelector('#editor'), {
  state,
});
```

### 自定义节点（卡片链接）

```typescript
// src/renderer/features/editor/schema.ts
import { Schema } from 'prosemirror-model';

export const novelEditorSchema = new Schema({
  nodes: {
    doc: { content: 'block+' },
    paragraph: {
      content: 'inline*',
      group: 'block',
      parseDOM: [{ tag: 'p' }],
      toDOM() { return ['p', 0]; },
    },
    text: { group: 'inline' },

    // 自定义：卡片链接节点
    cardLink: {
      attrs: { cardId: {}, cardType: {} },
      inline: true,
      group: 'inline',
      parseDOM: [{
        tag: 'span[data-card-id]',
        getAttrs(dom) {
          return {
            cardId: dom.getAttribute('data-card-id'),
            cardType: dom.getAttribute('data-card-type'),
          };
        },
      }],
      toDOM(node) {
        return ['span', {
          'data-card-id': node.attrs.cardId,
          'data-card-type': node.attrs.cardType,
          class: 'card-link',
        }, 0];
      },
    },
  },
  marks: {
    strong: {
      parseDOM: [{ tag: 'strong' }, { tag: 'b' }],
      toDOM() { return ['strong', 0]; },
    },
    em: {
      parseDOM: [{ tag: 'em' }, { tag: 'i' }],
      toDOM() { return ['em', 0]; },
    },
  },
});
```

### 插入卡片链接

```typescript
// src/renderer/features/editor/commands.ts
import { Command } from 'prosemirror-state';

export function insertCardLink(cardId: string, cardType: string, cardName: string): Command {
  return (state, dispatch) => {
    const { schema } = state;
    const node = schema.nodes.cardLink.create(
      { cardId, cardType },
      schema.text(cardName)
    );

    if (dispatch) {
      const tr = state.tr.replaceSelectionWith(node);
      dispatch(tr);
    }

    return true;
  };
}
```

---

## Zustand状态管理

### 创建Store

```typescript
// src/renderer/stores/projectStore.ts
import { create } from 'zustand';
import { NovelProject } from '@/shared/types';

interface ProjectState {
  currentProject: NovelProject | null;
  projects: NovelProject[];

  // Actions
  loadProjects: () => Promise<void>;
  openProject: (projectId: string) => Promise<void>;
  closeProject: () => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  currentProject: null,
  projects: [],

  loadProjects: async () => {
    const response = await window.api.project.list({});
    if (response.success) {
      set({ projects: response.data.projects });
    }
  },

  openProject: async (projectId: string) => {
    const response = await window.api.project.open({ projectId });
    if (response.success) {
      set({ currentProject: response.data.project });
    }
  },

  closeProject: () => {
    set({ currentProject: null });
  },
}));
```

### 在组件中使用

```typescript
// src/renderer/components/ProjectList.tsx
import React, { useEffect } from 'react';
import { useProjectStore } from '@/stores/projectStore';

export function ProjectList() {
  const { projects, loadProjects, openProject } = useProjectStore();

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  return (
    <div>
      {projects.map((project) => (
        <div key={project.id} onClick={() => openProject(project.id)}>
          <h3>{project.name}</h3>
          <p>{project.description}</p>
        </div>
      ))}
    </div>
  );
}
```

---

## 常见问题

### 1. 应用无法启动

**问题**: 运行 `npm run dev` 后应用闪退

**解决**:
1. 检查Node.js版本：`node --version` (应为20.x+)
2. 清理并重装依赖：`npm run reset`
3. 检查环境变量：确保`.env`文件存在且格式正确
4. 查看日志：`~/Library/Logs/novel-editor/main.log`

### 2. IPC调用失败

**问题**: `window.api is undefined`

**解决**:
1. 确保preload脚本正确配置：
   ```typescript
   // src/main/index.ts
   const win = new BrowserWindow({
     webPreferences: {
       preload: path.join(__dirname, '../preload/index.js'),
       contextIsolation: true,
       nodeIntegration: false,
     },
   });
   ```
2. 检查TypeScript类型定义：
   ```typescript
   // src/renderer/global.d.ts
   declare global {
     interface Window {
       api: typeof api;
     }
   }
   ```

### 3. 热重载不工作

**问题**: 修改代码后应用未自动刷新

**解决**:
1. 主进程更改需要手动重启（`Ctrl+C` 然后 `npm run dev`）
2. 渲染进程应自动热重载，如果不行：
   - 检查Vite配置中的HMR设置
   - 手动刷新：`Ctrl+R` (Windows) 或 `Cmd+R` (macOS)

### 4. ProseMirror编辑器卡顿

**问题**: 输入延迟或滚动不流畅

**解决**:
1. 检查文档大小（>10万字时启用虚拟滚动）
2. 减少不必要的插件和装饰器
3. 使用`React.memo`优化组件渲染
4. 检查性能监控：
   ```typescript
   view.dom.addEventListener('input', () => {
     console.time('input-handling');
     // ... 处理逻辑
     console.timeEnd('input-handling');  // 应 < 50ms
   });
   ```

---

## 下一步

现在你已经掌握了基础知识，可以：

1. **阅读设计文档**:
   - [`spec.md`](./spec.md) - 功能规范
   - [`data-model.md`](./data-model.md) - 数据模型
   - [`contracts/ipc-api.md`](./contracts/ipc-api.md) - IPC API
   - [`contracts/plugin-api.md`](./contracts/plugin-api.md) - 插件API

2. **查看研究文档**:
   - [`research.md`](./research.md) - 大文档性能优化
   - [`research-plugin-system.md`](./research-plugin-system.md) - 插件系统设计
   - [`research-consistency-checker.md`](./research-consistency-checker.md) - 一致性检查

3. **开始实现**:
   - 运行 `/speckit.tasks` 生成任务列表
   - 按优先级实现用户故事（P1 → P2 → P3 → P4）

4. **加入社区**:
   - GitHub Issues: 报告Bug或提建议
   - Discord: 实时交流讨论
   - 文档贡献: 改进本文档

---

## 资源链接

### 官方文档

- [Electron](https://www.electronjs.org/docs/latest/)
- [React](https://react.dev/)
- [ProseMirror](https://prosemirror.net/docs/)
- [Zustand](https://docs.pmnd.rs/zustand/)
- [Vite](https://vitejs.dev/)
- [TypeScript](https://www.typescriptlang.org/docs/)

### 教程

- [ProseMirror Guide](https://prosemirror.net/docs/guide/)
- [Electron IPC通信](https://www.electronjs.org/docs/latest/tutorial/ipc)
- [React性能优化](https://react.dev/learn/render-and-commit)

### 工具

- [ProseMirror Dev Tools](https://github.com/d4rkr00t/prosemirror-dev-tools)
- [React DevTools](https://react.dev/learn/react-developer-tools)
- [Electron DevTools](https://www.electronjs.org/docs/latest/tutorial/devtools-extension)

---

## 贡献指南

欢迎贡献代码！请遵循以下流程：

1. Fork仓库
2. 创建功能分支：`git checkout -b feature/amazing-feature`
3. 提交更改：`git commit -m '添加某个功能'`
4. 推送分支：`git push origin feature/amazing-feature`
5. 创建Pull Request

代码规范：
- 使用ESLint和Prettier
- 提交前运行 `npm run lint` 和 `npm run type-check`
- 编写测试覆盖新功能
- 提交信息使用中文

---

## 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](../../LICENSE) 文件。

---

**祝编码愉快！** 🎉

如有问题，请查阅文档或在GitHub Issues中提问。
