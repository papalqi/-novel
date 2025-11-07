# Plugin API 契约定义

**项目**: 001-novel-editor | **日期**: 2025-11-07 | **版本**: 1.0.0

## 概述

本文档定义插件系统的API接口，允许第三方开发者扩展编辑器功能。插件可以注册自定义卡片类型、AI操作、UI组件和菜单项。

## 设计理念

1. **简单优先**: 类似Obsidian的简洁API设计
2. **类型安全**: 完整的TypeScript支持
3. **沙箱隔离**: 插件运行在受限环境中
4. **声明式权限**: 明确声明需要的权限
5. **热重载**: 开发模式支持即时重载

---

## 插件结构

### 基本文件结构

```
my-plugin/
├── manifest.json          # 插件清单
├── main.ts               # 入口文件
├── package.json          # npm依赖
└── README.md             # 插件说明
```

### manifest.json

```json
{
  "id": "my-awesome-plugin",
  "name": "我的超棒插件",
  "version": "1.0.0",
  "minAppVersion": "1.0.0",
  "description": "这是一个示例插件",
  "author": "张三",
  "authorUrl": "https://github.com/zhangsan",
  "main": "main.js",

  "permissions": [
    "cards:read",
    "cards:write",
    "ui:command",
    "ai:invoke"
  ],

  "contributes": {
    "cardTypes": ["weapon", "magic"],
    "commands": ["insert-timestamp"],
    "settings": ["weaponDamageMultiplier"]
  }
}
```

---

## 核心API

### Plugin接口

```typescript
interface Plugin {
  // 元数据
  id: string;
  name: string;
  version: string;

  // 生命周期钩子
  onLoad(context: PluginContext): void | Promise<void>;
  onUnload?(): void | Promise<void>;
  onEnable?(): void;
  onDisable?(): void;

  // 配置
  settings?: PluginSettings;
  onSettingsChange?(settings: any): void;
}

interface PluginSettings {
  schema: SettingSchema[];
  defaults: Record<string, any>;
}

interface SettingSchema {
  key: string;
  type: 'string' | 'number' | 'boolean' | 'select';
  label: string;
  description?: string;
  default: any;
  options?: Array<{ label: string; value: any }>;  // type=select时必填
}
```

---

### PluginContext (插件上下文)

插件的核心API访问点，提供所有可用功能。

```typescript
interface PluginContext {
  // 应用信息
  app: {
    version: string;
    platform: 'win32' | 'darwin' | 'linux';
  };

  // 插件信息
  plugin: {
    id: string;
    dataPath: string;           // 插件数据目录
    configPath: string;         // 插件配置文件路径
  };

  // API访问
  cards: CardAPI;
  chapters: ChapterAPI;
  projects: ProjectAPI;
  outline: OutlineAPI;
  ai: AIAPI;
  ui: UIAPI;

  // 工具函数
  logger: Logger;
  storage: PluginStorage;
  http: HTTPClient;             // 受限的HTTP客户端
}
```

---

## 卡片API (CardAPI)

### 注册自定义卡片类型

```typescript
interface CardAPI {
  // 注册卡片类型
  registerCardType(config: CardTypeConfig): void;

  // CRUD操作
  create(card: Partial<Card>): Promise<Card>;
  read(cardId: string): Promise<Card>;
  update(cardId: string, updates: Partial<Card>): Promise<Card>;
  delete(cardId: string): Promise<void>;
  list(filter?: CardFilter): Promise<Card[]>;

  // 事件监听
  onCardCreated(callback: (card: Card) => void): Disposable;
  onCardUpdated(callback: (card: Card) => void): Disposable;
  onCardDeleted(callback: (cardId: string) => void): Disposable;
}

interface CardTypeConfig {
  type: string;                 // 类型标识，如 "weapon"
  label: string;                // 显示名称，如 "武器"
  icon?: string;                // 图标（emoji或图标名）
  color?: string;               // 主题色

  // 属性定义
  schema: CardAttributeSchema[];

  // 自定义渲染（可选）
  renderPreview?: (card: Card) => HTMLElement | ReactNode;
  renderEditor?: (card: Card, onChange: (updates: Partial<Card>) => void) => HTMLElement | ReactNode;
}

interface CardAttributeSchema {
  key: string;
  label: string;
  type: 'string' | 'number' | 'boolean' | 'text' | 'select' | 'multiselect';
  required?: boolean;
  default?: any;
  options?: Array<{ label: string; value: any }>;
  validation?: {
    min?: number;               // number类型
    max?: number;
    pattern?: string;           // string类型，正则表达式
    minLength?: number;
    maxLength?: number;
  };
}

// 使用示例
context.cards.registerCardType({
  type: 'weapon',
  label: '武器',
  icon: '⚔️',
  color: '#ff6b6b',
  schema: [
    {
      key: 'name',
      label: '武器名称',
      type: 'string',
      required: true,
    },
    {
      key: 'damage',
      label: '伤害值',
      type: 'number',
      default: 10,
      validation: { min: 1, max: 9999 },
    },
    {
      key: 'rarity',
      label: '稀有度',
      type: 'select',
      options: [
        { label: '普通', value: 'common' },
        { label: '稀有', value: 'rare' },
        { label: '史诗', value: 'epic' },
        { label: '传说', value: 'legendary' },
      ],
    },
  ],
});
```

---

## 章节API (ChapterAPI)

```typescript
interface ChapterAPI {
  // CRUD操作
  read(chapterId: string): Promise<Chapter>;
  update(chapterId: string, updates: Partial<Chapter>): Promise<Chapter>;
  list(projectId: string): Promise<Chapter[]>;

  // ProseMirror操作
  getEditorView(chapterId: string): EditorView | null;
  insertText(chapterId: string, position: number, text: string): void;
  replaceRange(chapterId: string, from: number, to: number, text: string): void;

  // 事件监听
  onChapterOpened(callback: (chapter: Chapter) => void): Disposable;
  onChapterClosed(callback: (chapterId: string) => void): Disposable;
  onChapterUpdated(callback: (chapter: Chapter) => void): Disposable;
}

// 使用示例：在当前光标位置插入文本
context.chapters.onChapterOpened((chapter) => {
  const view = context.chapters.getEditorView(chapter.id);
  if (view) {
    const { from } = view.state.selection;
    context.chapters.insertText(chapter.id, from, '插入的内容');
  }
});
```

---

## AI API (AIAPI)

```typescript
interface AIAPI {
  // 注册自定义AI操作
  registerOperation(config: AIOperationConfig): void;

  // 调用AI服务
  invoke(request: AIInvokeRequest): Promise<AIInvokeResponse>;

  // 监听AI操作
  onOperationStart(callback: (operation: AIOperationRequest) => void): Disposable;
  onOperationComplete(callback: (operation: AIOperationRequest) => void): Disposable;
}

interface AIOperationConfig {
  id: string;                   // 操作ID，如 "translate-to-english"
  label: string;                // 显示名称，如 "翻译为英文"
  icon?: string;
  category?: string;            // 分类，如 "翻译"

  // 操作函数
  execute: (context: AIOperationContext) => Promise<string>;
}

interface AIOperationContext {
  input: string;                // 输入内容
  selectedText?: string;        // 选中的文本
  chapter?: Chapter;            // 当前章节
  cards?: Card[];               // 相关卡片
  aiService: AIService;         // AI服务调用接口
}

interface AIService {
  // 通用AI调用
  complete(prompt: string, options?: AICompletionOptions): Promise<string>;

  // 流式调用
  streamComplete(
    prompt: string,
    onChunk: (chunk: string) => void,
    options?: AICompletionOptions
  ): Promise<void>;
}

interface AICompletionOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
}

// 使用示例：注册翻译操作
context.ai.registerOperation({
  id: 'translate-zh-to-en',
  label: '翻译为英文',
  icon: '🌐',
  category: '翻译',
  execute: async (ctx) => {
    const prompt = `请将以下中文翻译为英文，保持原文风格：\n\n${ctx.input}`;
    return await ctx.aiService.complete(prompt, {
      temperature: 0.3,
      maxTokens: 2000,
    });
  },
});
```

---

## UI API (UIAPI)

```typescript
interface UIAPI {
  // 注册命令
  registerCommand(config: CommandConfig): void;

  // 注册菜单项
  registerMenuItem(config: MenuItemConfig): void;

  // 注册侧边栏视图
  registerSidebar(config: SidebarConfig): void;

  // 通知
  showNotification(message: string, type?: 'info' | 'success' | 'warning' | 'error'): void;

  // 对话框
  showDialog(config: DialogConfig): Promise<DialogResult>;

  // 输入框
  showInputDialog(config: InputDialogConfig): Promise<string | null>;

  // 确认框
  showConfirmDialog(message: string, confirmText?: string): Promise<boolean>;
}

interface CommandConfig {
  id: string;
  name: string;
  icon?: string;
  hotkey?: string;              // 快捷键，如 "Ctrl+Shift+T"
  execute: () => void | Promise<void>;
  when?: () => boolean;         // 条件判断，返回false时禁用
}

interface MenuItemConfig {
  id: string;
  label: string;
  icon?: string;
  location: 'editor-context' | 'card-context' | 'main-menu' | 'toolbar';
  submenu?: string;             // 子菜单路径，如 "编辑/插件"
  command: string;              // 关联的命令ID
  when?: () => boolean;
}

interface SidebarConfig {
  id: string;
  title: string;
  icon?: string;
  position: 'left' | 'right';
  render: () => HTMLElement | ReactNode;
  onOpen?: () => void;
  onClose?: () => void;
}

// 使用示例：注册命令和菜单
context.ui.registerCommand({
  id: 'insert-current-time',
  name: '插入当前时间',
  icon: '🕐',
  hotkey: 'Ctrl+Shift+T',
  execute: async () => {
    const time = new Date().toLocaleTimeString('zh-CN');
    const activeChapter = await context.chapters.getActive();
    if (activeChapter) {
      const view = context.chapters.getEditorView(activeChapter.id);
      const pos = view.state.selection.from;
      context.chapters.insertText(activeChapter.id, pos, time);
    }
  },
});

context.ui.registerMenuItem({
  id: 'menu-insert-time',
  label: '插入当前时间',
  location: 'editor-context',
  command: 'insert-current-time',
});
```

---

## 存储API (PluginStorage)

```typescript
interface PluginStorage {
  // 键值存储（持久化）
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;

  // 列出所有键
  keys(): Promise<string[]>;

  // 文件存储
  readFile(relativePath: string): Promise<string>;
  writeFile(relativePath: string, content: string): Promise<void>;
  deleteFile(relativePath: string): Promise<void>;
  exists(relativePath: string): Promise<boolean>;
}

// 使用示例
await context.storage.set('lastUsedTemplate', 'revenge-story');
const template = await context.storage.get<string>('lastUsedTemplate');
```

---

## HTTP API (HTTPClient)

受限的HTTP客户端，仅允许访问白名单域名。

```typescript
interface HTTPClient {
  get(url: string, options?: RequestOptions): Promise<Response>;
  post(url: string, body: any, options?: RequestOptions): Promise<Response>;

  // 请求白名单（插件manifest中声明）
  allowedDomains: string[];
}

interface RequestOptions {
  headers?: Record<string, string>;
  timeout?: number;             // 默认10秒
}

interface Response {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  text(): Promise<string>;
  json<T>(): Promise<T>;
}

// manifest.json中声明
{
  "permissions": ["http:api.example.com", "http:cdn.example.com"]
}

// 使用示例
const response = await context.http.get('https://api.example.com/data');
const data = await response.json();
```

---

## 日志API (Logger)

```typescript
interface Logger {
  debug(message: string, ...args: any[]): void;
  info(message: string, ...args: any[]): void;
  warn(message: string, ...args: any[]): void;
  error(message: string, error?: Error): void;

  // 创建子logger（带命名空间）
  child(namespace: string): Logger;
}

// 使用示例
const logger = context.logger.child('CardProcessor');
logger.info('Processing card', { cardId: 'uuid-123' });
logger.error('Failed to process card', error);
```

---

## 事件系统

### Disposable接口

所有事件监听器返回`Disposable`，用于取消订阅。

```typescript
interface Disposable {
  dispose(): void;
}

// 使用示例
const subscription = context.cards.onCardCreated((card) => {
  console.log('New card created:', card.name);
});

// 取消订阅
subscription.dispose();
```

### 插件卸载时自动清理

```typescript
export default class MyPlugin implements Plugin {
  private subscriptions: Disposable[] = [];

  onLoad(context: PluginContext) {
    this.subscriptions.push(
      context.cards.onCardCreated(this.handleCardCreated),
      context.chapters.onChapterOpened(this.handleChapterOpened)
    );
  }

  onUnload() {
    // 清理所有订阅
    this.subscriptions.forEach(sub => sub.dispose());
  }

  private handleCardCreated = (card: Card) => {
    // ...
  };

  private handleChapterOpened = (chapter: Chapter) => {
    // ...
  };
}
```

---

## 权限系统

### 权限列表

插件必须在`manifest.json`中声明所需权限：

```json
{
  "permissions": [
    "cards:read",              // 读取卡片
    "cards:write",             // 创建/更新/删除卡片
    "chapters:read",           // 读取章节
    "chapters:write",          // 更新章节
    "projects:read",           // 读取项目信息
    "outline:read",            // 读取大纲
    "outline:write",           // 修改大纲
    "ai:invoke",               // 调用AI服务
    "ui:command",              // 注册命令
    "ui:menu",                 // 注册菜单
    "ui:sidebar",              // 注册侧边栏
    "storage:read",            // 读取存储
    "storage:write",           // 写入存储
    "http:example.com",        // 访问指定域名（可多个）
    "fs:read",                 // 读取文件系统
    "fs:write"                 // 写入文件系统
  ]
}
```

### 权限检查

运行时自动检查权限，无权限时抛出异常：

```typescript
// 如果插件没有 "cards:write" 权限
try {
  await context.cards.create({ /* ... */ });
} catch (error) {
  // PermissionDeniedError: Plugin 'my-plugin' lacks permission 'cards:write'
}
```

---

## 完整示例：武器卡片插件

```typescript
// main.ts
import { Plugin, PluginContext, Card } from '@novel-editor/plugin-api';

export default class WeaponCardPlugin implements Plugin {
  id = 'weapon-card-plugin';
  name = '武器卡片插件';
  version = '1.0.0';

  async onLoad(context: PluginContext) {
    // 注册武器卡片类型
    context.cards.registerCardType({
      type: 'weapon',
      label: '武器',
      icon: '⚔️',
      color: '#e74c3c',
      schema: [
        {
          key: 'weaponName',
          label: '武器名称',
          type: 'string',
          required: true,
        },
        {
          key: 'damage',
          label: '基础伤害',
          type: 'number',
          default: 10,
          validation: { min: 1, max: 9999 },
        },
        {
          key: 'damageType',
          label: '伤害类型',
          type: 'select',
          options: [
            { label: '物理', value: 'physical' },
            { label: '魔法', value: 'magic' },
            { label: '真实', value: 'true' },
          ],
        },
        {
          key: 'rarity',
          label: '稀有度',
          type: 'select',
          options: [
            { label: '普通', value: 'common' },
            { label: '稀有', value: 'rare' },
            { label: '史诗', value: 'epic' },
            { label: '传说', value: 'legendary' },
          ],
        },
        {
          key: 'specialAbilities',
          label: '特殊能力',
          type: 'text',
        },
      ],
      renderPreview: (card: Card) => {
        const damage = card.attributes.damage || 0;
        const rarity = card.attributes.rarity || 'common';
        const rarityColors = {
          common: '#95a5a6',
          rare: '#3498db',
          epic: '#9b59b6',
          legendary: '#f39c12',
        };

        return (
          <div style={{ borderLeft: `4px solid ${rarityColors[rarity]}` }}>
            <h3>{card.name}</h3>
            <p>伤害: {damage}</p>
            <p>稀有度: {rarity}</p>
            {card.attributes.specialAbilities && (
              <p>特殊能力: {card.attributes.specialAbilities}</p>
            )}
          </div>
        );
      },
    });

    // 注册命令：快速创建武器
    context.ui.registerCommand({
      id: 'quick-create-weapon',
      name: '快速创建武器卡片',
      icon: '⚔️',
      hotkey: 'Ctrl+Shift+W',
      execute: async () => {
        const name = await context.ui.showInputDialog({
          title: '武器名称',
          placeholder: '输入武器名称',
        });

        if (name) {
          const weapon = await context.cards.create({
            type: 'weapon',
            name,
            description: '',
            attributes: {
              damage: 10,
              damageType: 'physical',
              rarity: 'common',
            },
          });

          context.ui.showNotification(`武器「${name}」创建成功！`, 'success');
          context.logger.info('Created weapon card', { weaponId: weapon.id });
        }
      },
    });

    // 注册AI操作：生成武器描述
    context.ai.registerOperation({
      id: 'generate-weapon-description',
      label: '生成武器描述',
      icon: '✨',
      category: '武器',
      execute: async (ctx) => {
        const card = ctx.cards?.[0];
        if (!card || card.type !== 'weapon') {
          throw new Error('请选择一个武器卡片');
        }

        const prompt = `
请为以下武器生成详细的描述文本：

武器名称：${card.name}
伤害值：${card.attributes.damage}
伤害类型：${card.attributes.damageType}
稀有度：${card.attributes.rarity}

要求：
1. 描述武器的外观和材质
2. 说明武器的历史或来源
3. 如果是高稀有度，添加传奇故事
4. 字数控制在200字以内
`;

        const description = await ctx.aiService.complete(prompt, {
          temperature: 0.8,
          maxTokens: 500,
        });

        await context.cards.update(card.id, { description });
        return description;
      },
    });

    context.logger.info('Weapon Card Plugin loaded successfully');
  }

  onUnload() {
    console.log('Weapon Card Plugin unloaded');
  }
}
```

### manifest.json

```json
{
  "id": "weapon-card-plugin",
  "name": "武器卡片插件",
  "version": "1.0.0",
  "minAppVersion": "1.0.0",
  "description": "为小说编辑器添加武器卡片类型，支持快速创建和AI生成描述",
  "author": "示例作者",
  "main": "main.js",

  "permissions": [
    "cards:read",
    "cards:write",
    "ui:command",
    "ai:invoke"
  ],

  "contributes": {
    "cardTypes": ["weapon"],
    "commands": ["quick-create-weapon"],
    "aiOperations": ["generate-weapon-description"]
  }
}
```

---

## 插件加载流程

```typescript
// 1. 读取manifest.json
const manifest = JSON.parse(await fs.readFile('manifest.json', 'utf-8'));

// 2. 权限检查
validatePermissions(manifest.permissions);

// 3. 加载插件代码
const pluginModule = await import(manifest.main);
const plugin: Plugin = new pluginModule.default();

// 4. 创建隔离的上下文
const context = createPluginContext(plugin, manifest);

// 5. 调用onLoad
await plugin.onLoad(context);

// 6. 标记为已加载
pluginRegistry.set(plugin.id, plugin);
```

---

## 插件发布与安装

### 发布到插件市场

```bash
# 1. 构建插件
npm run build

# 2. 打包
npm pack

# 3. 上传到插件市场
npx novel-editor-cli publish weapon-card-plugin-1.0.0.tgz
```

### 用户安装

```typescript
// 方式1：从市场安装
应用内 -> 设置 -> 插件 -> 浏览市场 -> 搜索 "武器卡片" -> 安装

// 方式2：从文件安装
应用内 -> 设置 -> 插件 -> 从文件安装 -> 选择 .tgz 文件

// 方式3：手动安装（开发模式）
将插件文件夹复制到：
~/Documents/NovelEditor/plugins/weapon-card-plugin/
```

---

## 安全限制

1. **沙箱隔离**: 插件无法访问主进程API
2. **文件系统限制**: 仅能访问插件数据目录
3. **网络限制**: 仅能访问manifest中声明的域名
4. **CPU/内存限制**: 超时或内存溢出时自动终止
5. **代码审查**: 上传到市场的插件需人工审查

---

## 调试插件

### 开发模式

```typescript
// 启用开发模式
应用内 -> 设置 -> 开发者 -> 启用插件开发模式

// 查看插件日志
应用内 -> 设置 -> 开发者 -> 插件日志查看器

// 热重载
修改代码后，插件自动重新加载（无需重启应用）
```

### 调试工具

```typescript
// 插件上下文包含调试工具
context.debug.breakpoint();           // 设置断点
context.debug.inspect(object);        // 检查对象
context.debug.trace();                // 打印堆栈跟踪
```

---

## 最佳实践

### 1. 错误处理

```typescript
try {
  await context.cards.create({ /* ... */ });
} catch (error) {
  context.logger.error('Failed to create card', error);
  context.ui.showNotification('创建卡片失败：' + error.message, 'error');
}
```

### 2. 性能优化

```typescript
// ❌ 避免频繁调用
context.chapters.onChapterUpdated((chapter) => {
  // 每次输入都触发，性能差
  expensiveOperation();
});

// ✅ 使用防抖
import { debounce } from 'lodash';

const debouncedHandler = debounce((chapter) => {
  expensiveOperation();
}, 500);

context.chapters.onChapterUpdated(debouncedHandler);
```

### 3. 资源清理

```typescript
onUnload() {
  // 清理定时器
  clearInterval(this.timer);

  // 取消订阅
  this.subscriptions.forEach(sub => sub.dispose());

  // 释放大对象
  this.cache = null;
}
```

---

## 总结

本插件API设计遵循以下原则：

✅ **简单易用**: 类似Obsidian的简洁API
✅ **类型安全**: 完整的TypeScript支持
✅ **权限明确**: 声明式权限系统
✅ **安全隔离**: 沙箱环境运行
✅ **可扩展**: 支持卡片、AI、UI全方位扩展

下一步：创建快速入门文档（`quickstart.md`）。
