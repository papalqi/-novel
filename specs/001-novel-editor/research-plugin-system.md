# 研究：小说编辑器插件系统架构设计

**功能**: `001-novel-editor`
**研究任务**: 插件系统架构
**日期**: 2025-11-07
**研究者**: Claude Code

## 问题定义

如何设计插件API支持卡片类型和AI操作扩展，同时保证安全性、可扩展性和良好的开发者体验？

### 核心需求

1. **扩展能力**:
   - 注册自定义卡片类型（如武器卡、势力卡）
   - 注册自定义AI操作（如诗歌生成、对话润色）
   - 扩展UI（侧边栏面板、右键菜单、工具栏按钮）
   - 添加自定义命令和快捷键

2. **安全性**:
   - 限制插件权限（文件系统、网络、AI服务）
   - 隔离插件运行环境（避免影响主程序）
   - 防止恶意代码执行

3. **可观测性**:
   - 插件加载/卸载生命周期管理
   - 插件性能监控（CPU、内存占用）
   - 插件错误隔离和日志记录

4. **开发者体验**:
   - 简洁的API设计
   - 完善的TypeScript类型定义
   - 热重载支持（开发模式）
   - 清晰的文档和示例

## 决策：轻量级Hooks系统 + 受限API沙箱

**选择方案**: 基于事件驱动的Hooks系统，配合权限控制API和进程隔离

**核心原则**:
- 插件在主进程中加载（共享Node.js能力）
- 通过API代理层控制权限
- 事件总线解耦插件与核心模块
- 声明式配置（manifest）+ 命令式API

## 理由

### 1. 参考VSCode Extension API的最佳实践

#### 1.1 Extension Host架构

VSCode的Extension Host运行在独立进程中，通过RPC与主进程通信：

```typescript
// VSCode架构启发
┌─────────────────────┐
│   主进程 (Main)      │
│   - 文件系统         │
│   - 窗口管理         │
└─────────┬───────────┘
          │ IPC
┌─────────┴───────────┐
│ Extension Host      │
│ - 插件沙箱          │
│ - API代理           │
└─────────────────────┘
```

**适配到本项目**:
- 小说编辑器不需要独立Extension Host进程（复杂度过高）
- 插件直接在主进程加载，但通过API代理限制权限
- 使用Electron的contextBridge安全暴露API到渲染进程

#### 1.2 声明式Contribution Points

VSCode的package.json定义插件能力：

```json
{
  "contributes": {
    "commands": [
      { "command": "extension.sayHello", "title": "Hello World" }
    ],
    "menus": {
      "editor/context": [
        { "command": "extension.sayHello", "group": "navigation" }
      ]
    },
    "views": {
      "explorer": [
        { "id": "myView", "name": "My View" }
      ]
    }
  },
  "activationEvents": ["onCommand:extension.sayHello"]
}
```

**借鉴优势**:
- 声明式配置便于插件市场展示和权限审查
- 惰性加载（按需激活）节省资源
- 结构化元数据支持自动生成文档

#### 1.3 Activation Events（按需激活）

VSCode插件支持多种激活时机：
- `onLanguage:python` - 打开特定语言文件时
- `onCommand:myCommand` - 执行命令时
- `onView:myView` - 打开视图时
- `*` - 启动时立即激活（不推荐）

**本项目映射**:
- `onCardType:character` - 打开人物卡时激活
- `onAIOperation:expand` - 执行AI扩写时激活
- `onChapterOpen` - 打开章节时激活
- `onStartup` - 应用启动时激活

### 2. 参考Obsidian Plugin API的简洁设计

#### 2.1 Plugin基类和生命周期

Obsidian的核心设计非常简洁：

```typescript
export default class MyPlugin extends Plugin {
  async onload() {
    // 注册命令
    this.addCommand({
      id: 'open-sample-modal',
      name: 'Open Sample Modal',
      callback: () => { /* ... */ }
    });

    // 注册视图
    this.registerView('my-view', (leaf) => new MyView(leaf));

    // 注册事件
    this.registerEvent(
      this.app.vault.on('modify', (file) => {
        console.log('File modified:', file.path);
      })
    );
  }

  onunload() {
    // 自动清理资源
  }
}
```

**优势**:
1. **自动资源管理**: `register*`方法会在onunload时自动清理
2. **简单的API**: 不需要手动管理事件监听器
3. **this.app全局访问**: 方便访问核心功能

**本项目借鉴**:
```typescript
export default class NovelPlugin extends Plugin {
  async onload() {
    // 注册自定义卡片类型
    this.registerCardType({
      type: 'weapon',
      label: '武器',
      icon: 'sword',
      schema: {
        name: { type: 'string', required: true },
        damage: { type: 'number', default: 0 },
        description: { type: 'text' }
      },
      template: (card) => `<div>...</div>`
    });

    // 注册AI操作
    this.registerAIOperation({
      id: 'poetic-rewrite',
      name: '诗意改写',
      scope: ['paragraph', 'selection'],
      handler: async (context) => {
        const result = await this.ai.generate({
          prompt: `将以下文本改写为诗意风格：${context.text}`,
          model: 'claude-3-5-sonnet'
        });
        return result;
      }
    });

    // 注册UI扩展
    this.addRibbonIcon('dice', '随机灵感', () => {
      this.generateRandomIdea();
    });

    // 监听编辑器事件
    this.registerEvent(
      this.app.editor.on('selection-change', (selection) => {
        // 响应选区变化
      })
    );
  }
}
```

#### 2.2 Settings Tab模式

Obsidian的插件设置非常直观：

```typescript
class MyPluginSettingTab extends PluginSettingTab {
  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName('API Key')
      .setDesc('Your API key')
      .addText(text => text
        .setValue(this.plugin.settings.apiKey)
        .onChange(async (value) => {
          this.plugin.settings.apiKey = value;
          await this.plugin.saveSettings();
        })
      );
  }
}
```

**本项目采用**: 类似的声明式设置面板API

### 3. 安全沙箱机制选择

#### 3.1 方案对比

| 隔离方案 | 安全性 | 性能 | 开发体验 | 适用场景 |
|---------|--------|------|----------|---------|
| **独立进程（Extension Host）** | 高 | 中（IPC开销） | 中（需要序列化） | VSCode、多用户环境 |
| **Worker线程** | 中 | 高（共享内存） | 低（无DOM访问） | 纯计算任务 |
| **iframe沙箱** | 中 | 低（额外渲染） | 高（标准Web API） | UI扩展 |
| **API代理层** | 低-中 | 高（直接调用） | 高（标准Node.js） | 桌面应用、受信插件 |
| **VM2/QuickJS** | 高 | 低（解释执行） | 低（兼容性问题） | 不受信代码 |

#### 3.2 选择API代理层的理由

对于桌面应用的受信插件生态：

**优势**:
1. **性能最优**: 插件直接调用核心API，无序列化开销
2. **开发简单**: 插件使用标准Node.js和TypeScript
3. **功能完整**: 可以访问文件系统、网络、Node模块
4. **调试友好**: 插件错误栈清晰，易于定位

**安全保障**:
1. **白名单API**: 只暴露安全的API，不直接暴露fs、child_process
2. **权限声明**: manifest中声明所需权限，用户安装时提示
3. **代码审查**: 插件市场强制审查，不接受未审核插件
4. **用户控制**: 提供禁用/卸载功能，插件错误不影响核心

**风险接受**:
- 恶意插件理论上可以执行任意代码（桌面应用固有风险）
- 通过社区审查和用户评价机制降低风险
- 类似于VSCode、Obsidian、Figma的信任模型

#### 3.3 混合方案（未来扩展）

对于不受信的第三方插件，可以引入额外隔离：

```typescript
// 受信插件（内置/官方）
class TrustedPlugin extends Plugin {
  // 完整API访问
  async onload() {
    const fs = require('fs'); // 允许直接使用Node.js
  }
}

// 社区插件（限制权限）
class CommunityPlugin extends SandboxedPlugin {
  async onload() {
    // 仅能访问代理API
    const data = await this.app.vault.readFile('path');
    // require('fs') 会抛出错误
  }
}
```

### 4. 插件生命周期设计

#### 4.1 加载流程

```typescript
/**
 * 插件加载状态机
 */
enum PluginState {
  UNLOADED = 'unloaded',       // 未加载
  LOADING = 'loading',         // 加载中
  LOADED = 'loaded',           // 已加载（未激活）
  ACTIVATING = 'activating',   // 激活中
  ACTIVE = 'active',           // 已激活
  DEACTIVATING = 'deactivating', // 停用中
  ERROR = 'error'              // 错误状态
}

class PluginLoader {
  async loadPlugin(pluginPath: string): Promise<Plugin> {
    try {
      // 1. 读取manifest
      const manifest = await this.loadManifest(pluginPath);

      // 2. 验证manifest
      this.validateManifest(manifest);

      // 3. 检查依赖
      await this.checkDependencies(manifest.dependencies);

      // 4. 检查权限
      if (manifest.permissions?.length > 0) {
        const granted = await this.requestPermissions(manifest.permissions);
        if (!granted) {
          throw new Error('用户拒绝权限');
        }
      }

      // 5. 加载插件代码
      const PluginClass = await this.requirePlugin(pluginPath);

      // 6. 实例化
      const plugin = new PluginClass(this.app, manifest);
      plugin.setState(PluginState.LOADED);

      // 7. 注册到插件管理器
      this.pluginManager.register(plugin);

      return plugin;

    } catch (error) {
      logger.error('插件加载失败', { pluginPath, error });
      throw error;
    }
  }

  async activatePlugin(plugin: Plugin): Promise<void> {
    plugin.setState(PluginState.ACTIVATING);

    try {
      // 8. 调用onload生命周期
      await plugin.onload();

      plugin.setState(PluginState.ACTIVE);
      logger.info('插件已激活', { id: plugin.manifest.id });

    } catch (error) {
      plugin.setState(PluginState.ERROR);
      logger.error('插件激活失败', { id: plugin.manifest.id, error });
      throw error;
    }
  }
}
```

#### 4.2 卸载流程

```typescript
class PluginLoader {
  async unloadPlugin(plugin: Plugin): Promise<void> {
    try {
      plugin.setState(PluginState.DEACTIVATING);

      // 1. 调用onunload生命周期
      await plugin.onunload();

      // 2. 清理注册的资源
      this.cleanupRegistrations(plugin);

      // 3. 移除事件监听器
      this.removeEventListeners(plugin);

      // 4. 清理UI扩展
      this.removeUIExtensions(plugin);

      // 5. 释放内存
      plugin.dispose();

      plugin.setState(PluginState.UNLOADED);
      logger.info('插件已卸载', { id: plugin.manifest.id });

    } catch (error) {
      logger.error('插件卸载失败', { id: plugin.manifest.id, error });
      // 强制清理
      this.forceCleanup(plugin);
    }
  }

  private cleanupRegistrations(plugin: Plugin): void {
    // 清理通过register*方法注册的所有资源
    plugin._registrations.forEach(registration => {
      try {
        registration.dispose();
      } catch (error) {
        logger.warn('资源清理失败', { registration, error });
      }
    });
    plugin._registrations.clear();
  }
}
```

#### 4.3 更新流程

```typescript
class PluginLoader {
  async updatePlugin(plugin: Plugin, newVersion: string): Promise<void> {
    const oldManifest = plugin.manifest;

    try {
      // 1. 下载新版本
      const newPluginPath = await this.downloadPlugin(plugin.id, newVersion);

      // 2. 卸载旧版本
      await this.unloadPlugin(plugin);

      // 3. 加载新版本
      const newPlugin = await this.loadPlugin(newPluginPath);

      // 4. 激活新版本
      await this.activatePlugin(newPlugin);

      logger.info('插件已更新', {
        id: plugin.id,
        oldVersion: oldManifest.version,
        newVersion
      });

    } catch (error) {
      logger.error('插件更新失败', { id: plugin.id, error });

      // 回滚：重新加载旧版本
      try {
        const oldPlugin = await this.loadPlugin(plugin.path);
        await this.activatePlugin(oldPlugin);
        logger.info('已回滚到旧版本', { id: plugin.id });
      } catch (rollbackError) {
        logger.error('回滚失败', { id: plugin.id, error: rollbackError });
      }

      throw error;
    }
  }
}
```

### 5. Hook点和扩展能力设计

#### 5.1 编辑器事件Hook

```typescript
interface EditorHooks {
  // 文档生命周期
  'editor:document-open': (document: Document) => void;
  'editor:document-close': (document: Document) => void;
  'editor:document-save': (document: Document) => void;

  // 编辑操作
  'editor:selection-change': (selection: Selection) => void;
  'editor:content-change': (change: ContentChange) => void;
  'editor:before-input': (event: InputEvent) => boolean | void; // 返回false取消操作

  // 光标和焦点
  'editor:focus': (editor: Editor) => void;
  'editor:blur': (editor: Editor) => void;
  'editor:cursor-move': (position: Position) => void;
}

// 插件使用
class MyPlugin extends Plugin {
  onload() {
    this.registerEvent(
      this.app.editor.on('content-change', (change) => {
        // 实时分析内容变化
        this.analyzeText(change.newText);
      })
    );
  }
}
```

#### 5.2 数据变更Hook

```typescript
interface DataHooks {
  // 卡片事件
  'card:create': (card: Card) => void;
  'card:update': (card: Card, oldCard: Card) => void;
  'card:delete': (card: Card) => void;

  // 章节事件
  'chapter:create': (chapter: Chapter) => void;
  'chapter:update': (chapter: Chapter) => void;
  'chapter:delete': (chapter: Chapter) => void;

  // 大纲事件
  'outline:node-create': (node: OutlineNode) => void;
  'outline:node-move': (node: OutlineNode, newParent: OutlineNode) => void;
  'outline:node-delete': (node: OutlineNode) => void;

  // 项目事件
  'project:open': (project: Project) => void;
  'project:close': (project: Project) => void;
  'project:settings-change': (settings: ProjectSettings) => void;
}
```

#### 5.3 UI扩展Hook

```typescript
interface UIExtensionAPI {
  // 侧边栏
  registerView(id: string, factory: ViewFactory): void;

  // 右键菜单
  registerContextMenu(
    selector: string,
    builder: (menu: Menu, target: Element) => void
  ): void;

  // 工具栏
  addRibbonIcon(icon: string, title: string, callback: () => void): void;

  // 状态栏
  addStatusBarItem(): StatusBarItem;

  // 命令面板
  addCommand(command: Command): void;

  // 设置面板
  addSettingTab(tab: SettingTab): void;
}

// 示例：添加自定义侧边栏
class MyPlugin extends Plugin {
  onload() {
    this.registerView('weapon-library', (leaf) => {
      return new WeaponLibraryView(leaf);
    });

    this.addRibbonIcon('crossed-swords', '武器库', () => {
      this.app.workspace.revealView('weapon-library');
    });
  }
}

class WeaponLibraryView extends ItemView {
  getViewType(): string {
    return 'weapon-library';
  }

  getDisplayText(): string {
    return '武器库';
  }

  async onOpen(): Promise<void> {
    const container = this.containerEl.children[1];
    container.empty();
    container.createEl('h4', { text: '武器列表' });

    const weapons = await this.plugin.app.cards.getByType('weapon');
    weapons.forEach(weapon => {
      this.renderWeaponCard(container, weapon);
    });
  }
}
```

#### 5.4 AI操作扩展

```typescript
interface AIOperationDefinition {
  id: string;
  name: string;
  description?: string;
  scope: ('paragraph' | 'selection' | 'chapter')[];
  icon?: string;

  // 操作处理器
  handler: (context: AIOperationContext) => Promise<AIOperationResult>;

  // 可选：自定义UI
  renderSettings?: (container: HTMLElement) => void;
}

interface AIOperationContext {
  text: string;
  selection?: Selection;
  chapter?: Chapter;
  cards: Card[]; // 关联的卡片
  outline?: OutlineNode; // 关联的大纲节点

  // AI服务访问
  ai: AIService;

  // 进度反馈
  progress: (percent: number, message?: string) => void;

  // 取消信号
  signal: AbortSignal;
}

interface AIOperationResult {
  text: string;
  metadata?: Record<string, any>;
}

// 示例：注册诗歌生成操作
class PoetryPlugin extends Plugin {
  onload() {
    this.registerAIOperation({
      id: 'generate-poetry',
      name: '生成诗歌',
      description: '将选中文本转换为诗歌形式',
      scope: ['selection', 'paragraph'],
      icon: 'feather',

      handler: async (context) => {
        context.progress(0, '正在分析文本...');

        const prompt = `
          将以下文本改写为中国古典诗歌风格（五言或七言）：

          ${context.text}

          要求：
          1. 保留原文核心意境
          2. 使用古典意象
          3. 押韵自然
        `;

        context.progress(30, '正在生成诗歌...');

        const result = await context.ai.generate({
          prompt,
          model: 'claude-3-5-sonnet',
          maxTokens: 500
        });

        context.progress(100, '完成');

        return {
          text: result.text,
          metadata: {
            originalLength: context.text.length,
            generatedLength: result.text.length,
            tokensUsed: result.tokensUsed
          }
        };
      },

      renderSettings(container) {
        new Setting(container)
          .setName('诗歌风格')
          .setDesc('选择生成的诗歌风格')
          .addDropdown(dropdown => dropdown
            .addOption('classic', '古典')
            .addOption('modern', '现代')
            .setValue(this.settings.style)
          );
      }
    });
  }
}
```

#### 5.5 自定义卡片类型

```typescript
interface CardTypeDefinition {
  type: string; // 唯一标识符
  label: string; // 显示名称
  icon?: string; // 图标
  color?: string; // 主题色

  // 字段定义
  schema: CardSchema;

  // 卡片渲染（悬浮预览）
  renderPreview: (card: Card, container: HTMLElement) => void;

  // 卡片编辑器
  renderEditor: (card: Card, container: HTMLElement, onChange: (card: Card) => void) => void;

  // 链接语法（可选，默认 [[type:name]]）
  linkPattern?: RegExp;
  parseLinkText?: (text: string) => { type: string; id: string };

  // 验证器
  validate?: (card: Card) => string[] | null; // 返回错误列表
}

interface CardSchema {
  [fieldName: string]: CardFieldDefinition;
}

interface CardFieldDefinition {
  type: 'string' | 'number' | 'boolean' | 'text' | 'select' | 'multiselect' | 'date' | 'image';
  label: string;
  required?: boolean;
  default?: any;
  options?: Array<{ value: any; label: string }>; // for select
  placeholder?: string;
  min?: number; // for number
  max?: number;
  pattern?: RegExp; // for string
}

// 示例：武器卡片类型
class WeaponPlugin extends Plugin {
  onload() {
    this.registerCardType({
      type: 'weapon',
      label: '武器',
      icon: 'crossed-swords',
      color: '#ff6b6b',

      schema: {
        name: {
          type: 'string',
          label: '名称',
          required: true,
          placeholder: '例如：青龙偃月刀'
        },
        damage: {
          type: 'number',
          label: '攻击力',
          required: true,
          min: 0,
          max: 9999,
          default: 100
        },
        type: {
          type: 'select',
          label: '类型',
          options: [
            { value: 'sword', label: '剑' },
            { value: 'blade', label: '刀' },
            { value: 'spear', label: '枪' },
            { value: 'bow', label: '弓' }
          ],
          default: 'sword'
        },
        rarity: {
          type: 'select',
          label: '稀有度',
          options: [
            { value: 'common', label: '普通' },
            { value: 'rare', label: '稀有' },
            { value: 'epic', label: '史诗' },
            { value: 'legendary', label: '传说' }
          ],
          default: 'common'
        },
        description: {
          type: 'text',
          label: '描述',
          placeholder: '描述武器的外观和特性...'
        },
        image: {
          type: 'image',
          label: '图片'
        },
        skills: {
          type: 'multiselect',
          label: '技能',
          options: [] // 动态加载技能卡片列表
        }
      },

      renderPreview(card, container) {
        container.empty();

        // 标题
        const header = container.createDiv({ cls: 'card-preview-header' });
        header.createEl('h3', { text: card.attributes.name });

        // 稀有度徽章
        const rarity = card.attributes.rarity || 'common';
        header.createEl('span', {
          cls: `rarity-badge rarity-${rarity}`,
          text: card.attributes.rarity
        });

        // 属性列表
        const stats = container.createDiv({ cls: 'weapon-stats' });
        stats.createEl('div', {
          text: `类型：${this.getTypeLabel(card.attributes.type)}`
        });
        stats.createEl('div', {
          text: `攻击力：${card.attributes.damage}`
        });

        // 描述
        if (card.attributes.description) {
          container.createEl('p', {
            text: card.attributes.description,
            cls: 'card-description'
          });
        }

        // 图片
        if (card.attributes.image) {
          container.createEl('img', {
            attr: { src: card.attributes.image },
            cls: 'weapon-image'
          });
        }

        // 相关技能
        if (card.attributes.skills?.length > 0) {
          const skillsSection = container.createDiv({ cls: 'related-skills' });
          skillsSection.createEl('h4', { text: '技能' });
          card.attributes.skills.forEach(skillId => {
            const skill = this.app.cards.get(skillId);
            if (skill) {
              skillsSection.createEl('a', {
                text: skill.name,
                attr: { href: `#skill:${skillId}` }
              });
            }
          });
        }
      },

      renderEditor(card, container, onChange) {
        // 使用Setting API构建表单
        new Setting(container)
          .setName('名称')
          .addText(text => text
            .setValue(card.attributes.name || '')
            .onChange(value => {
              card.attributes.name = value;
              onChange(card);
            })
          );

        new Setting(container)
          .setName('攻击力')
          .addSlider(slider => slider
            .setLimits(0, 9999, 10)
            .setValue(card.attributes.damage || 100)
            .onChange(value => {
              card.attributes.damage = value;
              onChange(card);
            })
          );

        // ... 其他字段
      },

      validate(card) {
        const errors: string[] = [];

        if (!card.attributes.name) {
          errors.push('武器名称不能为空');
        }

        if (card.attributes.damage < 0) {
          errors.push('攻击力不能为负数');
        }

        if (card.attributes.damage > 9999) {
          errors.push('攻击力不能超过9999');
        }

        return errors.length > 0 ? errors : null;
      }
    });
  }

  private getTypeLabel(type: string): string {
    const labels = {
      sword: '剑',
      blade: '刀',
      spear: '枪',
      bow: '弓'
    };
    return labels[type] || type;
  }
}
```

### 6. 权限控制机制

#### 6.1 权限声明（manifest.json）

```json
{
  "id": "my-plugin",
  "name": "我的插件",
  "version": "1.0.0",
  "permissions": [
    "filesystem:read",
    "filesystem:write",
    "network:fetch",
    "ai:generate",
    "editor:modify"
  ],
  "optional_permissions": [
    "clipboard:read",
    "shell:execute"
  ]
}
```

**权限类型**:

| 权限 | 描述 | 风险等级 |
|------|------|---------|
| `filesystem:read` | 读取项目文件 | 低 |
| `filesystem:write` | 写入项目文件 | 中 |
| `filesystem:external` | 访问项目外文件 | 高 |
| `network:fetch` | 发起HTTP请求 | 中 |
| `network:websocket` | 建立WebSocket连接 | 中 |
| `ai:generate` | 调用AI服务 | 中（成本） |
| `editor:read` | 读取编辑器内容 | 低 |
| `editor:modify` | 修改编辑器内容 | 中 |
| `clipboard:read` | 读取剪贴板 | 高（隐私） |
| `clipboard:write` | 写入剪贴板 | 低 |
| `shell:execute` | 执行系统命令 | 高（危险） |
| `notification:show` | 显示系统通知 | 低 |

#### 6.2 权限代理实现

```typescript
class PermissionProxy {
  private grantedPermissions: Set<string>;

  constructor(private plugin: Plugin) {
    this.grantedPermissions = new Set(plugin.manifest.permissions || []);
  }

  /**
   * 创建受限的API对象
   */
  createRestrictedAPI(): PluginAPI {
    return {
      vault: this.createVaultProxy(),
      editor: this.createEditorProxy(),
      network: this.createNetworkProxy(),
      ai: this.createAIProxy(),
      clipboard: this.createClipboardProxy(),
      // ...
    };
  }

  private createVaultProxy(): VaultAPI {
    return {
      readFile: (path: string) => {
        this.requirePermission('filesystem:read');
        this.validatePath(path); // 防止路径遍历攻击
        return this.app.vault.readFile(path);
      },

      writeFile: (path: string, content: string) => {
        this.requirePermission('filesystem:write');
        this.validatePath(path);
        return this.app.vault.writeFile(path, content);
      },

      // 不暴露危险方法
      // delete: undefined, // 需要额外权限
      // executeCommand: undefined // 绝不暴露
    };
  }

  private createNetworkProxy(): NetworkAPI {
    return {
      fetch: async (url: string, options?: RequestInit) => {
        this.requirePermission('network:fetch');
        this.validateURL(url); // 防止SSRF攻击

        // 记录网络请求
        logger.info('插件网络请求', {
          plugin: this.plugin.manifest.id,
          url,
          method: options?.method || 'GET'
        });

        // 限流
        await this.rateLimiter.acquire(this.plugin.manifest.id, 'network');

        return fetch(url, options);
      }
    };
  }

  private createAIProxy(): AIAPI {
    return {
      generate: async (request: AIRequest) => {
        this.requirePermission('ai:generate');

        // 成本控制
        const cost = this.estimateCost(request);
        if (cost > this.plugin.settings.maxCostPerRequest) {
          throw new Error('AI请求成本超出限制');
        }

        // 记录AI调用
        logger.info('插件AI请求', {
          plugin: this.plugin.manifest.id,
          model: request.model,
          estimatedCost: cost
        });

        return this.app.ai.generate(request);
      }
    };
  }

  private requirePermission(permission: string): void {
    if (!this.grantedPermissions.has(permission)) {
      throw new PermissionDeniedError(
        `插件 ${this.plugin.manifest.id} 缺少权限: ${permission}`
      );
    }
  }

  private validatePath(path: string): void {
    // 防止路径遍历攻击
    const normalized = normalizePath(path);
    if (normalized.includes('..') || normalized.startsWith('/')) {
      throw new SecurityError('非法路径');
    }

    // 确保路径在项目目录内
    const projectRoot = this.app.project.getRoot();
    const fullPath = join(projectRoot, normalized);
    if (!fullPath.startsWith(projectRoot)) {
      throw new SecurityError('路径超出项目范围');
    }
  }

  private validateURL(url: string): void {
    const parsed = new URL(url);

    // 禁止访问本地地址（防止SSRF）
    const blockedHosts = [
      'localhost',
      '127.0.0.1',
      '0.0.0.0',
      '192.168.',
      '10.',
      '172.16.'
    ];

    if (blockedHosts.some(host => parsed.hostname.includes(host))) {
      throw new SecurityError('禁止访问本地地址');
    }
  }
}
```

#### 6.3 运行时权限请求

```typescript
class PluginAPI {
  async requestPermission(permission: string): Promise<boolean> {
    // 检查是否在optional_permissions中声明
    if (!this.manifest.optional_permissions?.includes(permission)) {
      throw new Error('权限未在manifest中声明');
    }

    // 检查是否已授权
    if (this.permissions.has(permission)) {
      return true;
    }

    // 弹窗请求用户授权
    const granted = await this.showPermissionDialog(permission);

    if (granted) {
      this.permissions.add(permission);
      await this.savePermissions();
    }

    return granted;
  }

  private async showPermissionDialog(permission: string): Promise<boolean> {
    return new Promise((resolve) => {
      const modal = new Modal(this.app);
      modal.titleEl.setText('权限请求');
      modal.contentEl.createEl('p', {
        text: `插件 "${this.manifest.name}" 请求以下权限：`
      });

      const permissionEl = modal.contentEl.createEl('div', {
        cls: 'permission-request'
      });

      permissionEl.createEl('strong', { text: permission });
      permissionEl.createEl('p', {
        text: this.getPermissionDescription(permission)
      });

      // 按钮
      const buttonContainer = modal.contentEl.createDiv({ cls: 'button-container' });

      new ButtonComponent(buttonContainer)
        .setButtonText('允许')
        .setCta()
        .onClick(() => {
          modal.close();
          resolve(true);
        });

      new ButtonComponent(buttonContainer)
        .setButtonText('拒绝')
        .onClick(() => {
          modal.close();
          resolve(false);
        });

      modal.open();
    });
  }
}
```

### 7. 插件加载和管理流程

#### 7.1 插件发现和安装

```typescript
class PluginManager {
  private plugins: Map<string, Plugin> = new Map();
  private pluginStates: Map<string, PluginState> = new Map();

  /**
   * 扫描插件目录
   */
  async discoverPlugins(): Promise<PluginManifest[]> {
    const pluginsDir = path.join(this.app.vault.configDir, 'plugins');
    const discovered: PluginManifest[] = [];

    const entries = await fs.readdir(pluginsDir, { withFileTypes: true });

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;

      const manifestPath = path.join(pluginsDir, entry.name, 'manifest.json');

      try {
        const manifestText = await fs.readFile(manifestPath, 'utf-8');
        const manifest = JSON.parse(manifestText);

        this.validateManifest(manifest);
        discovered.push(manifest);

      } catch (error) {
        logger.warn('无法加载插件manifest', {
          plugin: entry.name,
          error
        });
      }
    }

    return discovered;
  }

  /**
   * 从插件市场安装插件
   */
  async installPlugin(pluginId: string): Promise<void> {
    try {
      // 1. 从市场获取插件信息
      const pluginInfo = await this.marketplace.getPluginInfo(pluginId);

      // 2. 检查依赖
      await this.checkDependencies(pluginInfo.dependencies);

      // 3. 下载插件包
      const zipBuffer = await this.marketplace.downloadPlugin(pluginId, pluginInfo.version);

      // 4. 解压到插件目录
      const pluginDir = path.join(this.getPluginsDir(), pluginId);
      await this.extractZip(zipBuffer, pluginDir);

      // 5. 验证签名（可选，增强安全性）
      await this.verifySignature(pluginDir, pluginInfo.signature);

      // 6. 加载插件
      await this.loadPlugin(pluginId);

      logger.info('插件安装成功', { pluginId, version: pluginInfo.version });

    } catch (error) {
      logger.error('插件安装失败', { pluginId, error });
      throw error;
    }
  }

  /**
   * 卸载插件
   */
  async uninstallPlugin(pluginId: string): Promise<void> {
    // 1. 停用插件
    if (this.plugins.has(pluginId)) {
      await this.disablePlugin(pluginId);
    }

    // 2. 删除插件文件
    const pluginDir = path.join(this.getPluginsDir(), pluginId);
    await fs.rm(pluginDir, { recursive: true });

    // 3. 清理设置
    await this.app.settings.deletePluginSettings(pluginId);

    logger.info('插件已卸载', { pluginId });
  }
}
```

#### 7.2 插件启用/禁用

```typescript
class PluginManager {
  /**
   * 启用插件
   */
  async enablePlugin(pluginId: string): Promise<void> {
    try {
      // 1. 检查是否已加载
      if (!this.plugins.has(pluginId)) {
        await this.loadPlugin(pluginId);
      }

      const plugin = this.plugins.get(pluginId)!;

      // 2. 检查依赖
      await this.checkPluginDependencies(plugin);

      // 3. 激活插件
      await this.activatePlugin(plugin);

      // 4. 保存状态
      this.app.settings.setPluginEnabled(pluginId, true);

      // 5. 触发事件
      this.app.events.emit('plugin:enabled', { pluginId });

      logger.info('插件已启用', { pluginId });

    } catch (error) {
      logger.error('插件启用失败', { pluginId, error });

      // 显示用户友好的错误信息
      this.showErrorNotice(
        `插件 "${pluginId}" 启用失败`,
        error.message
      );

      throw error;
    }
  }

  /**
   * 禁用插件
   */
  async disablePlugin(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) return;

    try {
      // 1. 停用插件
      await this.deactivatePlugin(plugin);

      // 2. 保存状态
      this.app.settings.setPluginEnabled(pluginId, false);

      // 3. 触发事件
      this.app.events.emit('plugin:disabled', { pluginId });

      logger.info('插件已禁用', { pluginId });

    } catch (error) {
      logger.error('插件禁用失败', { pluginId, error });
      throw error;
    }
  }

  /**
   * 检查插件依赖
   */
  private async checkPluginDependencies(plugin: Plugin): Promise<void> {
    const deps = plugin.manifest.dependencies || {};

    for (const [depId, requiredVersion] of Object.entries(deps)) {
      if (depId === 'app') {
        // 检查应用版本
        if (!this.isVersionCompatible(this.app.version, requiredVersion)) {
          throw new Error(
            `插件需要应用版本 ${requiredVersion}，当前版本 ${this.app.version}`
          );
        }
      } else {
        // 检查其他插件依赖
        const depPlugin = this.plugins.get(depId);
        if (!depPlugin) {
          throw new Error(`缺少依赖插件: ${depId}`);
        }

        if (!this.isVersionCompatible(depPlugin.manifest.version, requiredVersion)) {
          throw new Error(
            `插件 ${depId} 版本不兼容，需要 ${requiredVersion}，当前 ${depPlugin.manifest.version}`
          );
        }

        // 确保依赖插件已启用
        if (this.pluginStates.get(depId) !== PluginState.ACTIVE) {
          await this.enablePlugin(depId);
        }
      }
    }
  }

  private isVersionCompatible(current: string, required: string): boolean {
    // 使用semver库进行版本比较
    return semver.satisfies(current, required);
  }
}
```

#### 7.3 热重载（开发模式）

```typescript
class PluginDevServer {
  private watchers: Map<string, FSWatcher> = new Map();

  /**
   * 启动插件热重载
   */
  async startHotReload(pluginId: string): Promise<void> {
    const pluginDir = path.join(this.getPluginsDir(), pluginId);

    // 监听文件变化
    const watcher = chokidar.watch(pluginDir, {
      ignored: /(^|[\/\\])\../, // 忽略隐藏文件
      persistent: true,
      ignoreInitial: true
    });

    watcher.on('change', async (filePath) => {
      logger.info('检测到插件文件变化', { pluginId, filePath });

      try {
        // 1. 清除require缓存
        this.clearRequireCache(pluginDir);

        // 2. 重新加载插件
        await this.pluginManager.reloadPlugin(pluginId);

        // 3. 通知渲染进程
        this.app.workspace.sendNotice(`插件 ${pluginId} 已重新加载`);

        logger.info('插件热重载成功', { pluginId });

      } catch (error) {
        logger.error('插件热重载失败', { pluginId, error });

        this.app.workspace.sendNotice(
          `插件 ${pluginId} 重载失败: ${error.message}`,
          5000
        );
      }
    });

    this.watchers.set(pluginId, watcher);
  }

  /**
   * 停止热重载
   */
  async stopHotReload(pluginId: string): Promise<void> {
    const watcher = this.watchers.get(pluginId);
    if (watcher) {
      await watcher.close();
      this.watchers.delete(pluginId);
    }
  }

  /**
   * 清除Node.js require缓存
   */
  private clearRequireCache(pluginDir: string): void {
    Object.keys(require.cache).forEach(key => {
      if (key.startsWith(pluginDir)) {
        delete require.cache[key];
      }
    });
  }
}

// 插件管理器中的重载方法
class PluginManager {
  async reloadPlugin(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      throw new Error(`插件 ${pluginId} 未加载`);
    }

    // 1. 卸载旧版本
    await this.unloadPlugin(plugin);

    // 2. 加载新版本
    const newPlugin = await this.loadPlugin(pluginId);

    // 3. 激活新版本
    await this.activatePlugin(newPlugin);
  }
}
```

## 实现要点总结

### 1. 插件接口定义（TypeScript）

```typescript
// src/shared/types/plugin.ts

/**
 * 插件清单（manifest.json）
 */
export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  minAppVersion: string;
  description?: string;
  author?: string;
  authorUrl?: string;
  isDesktopOnly?: boolean;

  // 权限声明
  permissions?: string[];
  optional_permissions?: string[];

  // 依赖
  dependencies?: Record<string, string>;

  // 激活事件
  activationEvents?: string[];
}

/**
 * 插件基类
 */
export abstract class Plugin {
  app: App;
  manifest: PluginManifest;

  // 内部使用
  _registrations: Set<Registration>;
  _state: PluginState;

  constructor(app: App, manifest: PluginManifest) {
    this.app = app;
    this.manifest = manifest;
    this._registrations = new Set();
    this._state = PluginState.UNLOADED;
  }

  // 生命周期钩子（子类实现）
  abstract onload(): Promise<void> | void;
  abstract onunload(): Promise<void> | void;

  // 辅助方法
  registerCardType(def: CardTypeDefinition): void;
  registerAIOperation(def: AIOperationDefinition): void;
  registerCommand(command: Command): void;
  registerView(id: string, factory: ViewFactory): void;
  registerEvent(ref: EventRef): void;
  addRibbonIcon(icon: string, title: string, callback: () => void): HTMLElement;
  addSettingTab(tab: PluginSettingTab): void;

  // 数据持久化
  async loadData<T>(): Promise<T | null>;
  async saveData<T>(data: T): Promise<void>;
}

/**
 * 插件上下文（传递给插件的API）
 */
export interface PluginContext {
  app: App;
  vault: VaultAPI;
  editor: EditorAPI;
  workspace: WorkspaceAPI;
  cards: CardAPI;
  ai: AIAPI;
  events: EventBus;
}
```

### 2. 生命周期钩子列表

| 钩子 | 时机 | 用途 |
|------|------|------|
| `onload()` | 插件激活时 | 初始化插件，注册功能 |
| `onunload()` | 插件停用时 | 清理资源，移除注册 |
| `onSettingsChange()` | 设置变更时 | 响应配置变化 |
| `onLayoutReady()` | UI布局完成后 | 安全操作DOM |

**自动清理机制**:
- 所有通过`register*`方法注册的资源会在`onunload`时自动清理
- 插件开发者无需手动管理生命周期

### 3. Hook点和扩展能力清单

#### 3.1 编辑器Hook

- `editor:document-open` - 文档打开
- `editor:document-close` - 文档关闭
- `editor:document-save` - 文档保存
- `editor:selection-change` - 选区变化
- `editor:content-change` - 内容变化
- `editor:before-input` - 输入前（可拦截）

#### 3.2 数据Hook

- `card:create/update/delete` - 卡片CRUD
- `chapter:create/update/delete` - 章节CRUD
- `outline:node-create/move/delete` - 大纲操作
- `project:open/close/settings-change` - 项目操作

#### 3.3 UI扩展

- `registerView()` - 自定义侧边栏视图
- `registerContextMenu()` - 右键菜单项
- `addRibbonIcon()` - 工具栏按钮
- `addStatusBarItem()` - 状态栏项
- `addCommand()` - 命令面板命令

#### 3.4 核心扩展

- `registerCardType()` - 自定义卡片类型
- `registerAIOperation()` - 自定义AI操作
- `registerMarkdownProcessor()` - 自定义Markdown解析
- `registerLinkHandler()` - 自定义链接处理

### 4. 安全限制机制

#### 4.1 权限分级

- **低风险**（默认授予）:
  - 读取项目数据
  - 显示UI元素
  - 注册命令和菜单

- **中风险**（需声明）:
  - 修改编辑器内容
  - 调用AI服务
  - 发起网络请求
  - 写入文件

- **高风险**（需声明+用户确认）:
  - 访问项目外文件
  - 读取剪贴板
  - 执行系统命令

#### 4.2 技术限制

- **路径限制**: 只能访问项目目录内文件
- **网络限制**: 禁止访问本地地址（防SSRF）
- **限流**: AI请求和网络请求有频率限制
- **成本控制**: AI请求有单次成本上限
- **超时**: 长时间运行的操作自动超时

#### 4.3 代码审查

- 插件市场强制人工审查
- 检查恶意代码模式
- 验证权限声明合理性
- 用户评价和举报机制

### 5. 插件加载和管理流程

```
发现 → 安装 → 加载 → 激活 → 运行 → 停用 → 卸载
  ↓      ↓      ↓      ↓      ↓      ↓      ↓
扫描   下载   require onload  工作  onunload 删除
```

**关键步骤**:
1. **发现**: 扫描插件目录，解析manifest
2. **安装**: 从市场下载，解压到插件目录
3. **加载**: require插件代码，实例化Plugin类
4. **激活**: 调用onload，注册功能
5. **运行**: 响应事件，执行用户操作
6. **停用**: 调用onunload，清理资源
7. **卸载**: 删除插件文件和设置

## 风险与缓解

### 风险1：插件恶意代码执行

**描述**: 恶意插件可能窃取用户数据、破坏文件或发起攻击

**影响**: 高（用户数据和隐私）

**概率**: 中（取决于审查机制）

**缓解策略**:
1. **插件市场审查**: 所有插件强制人工审核
2. **权限系统**: 限制插件访问范围
3. **代码签名**: 验证插件来源
4. **用户教育**: 提示只安装信任的插件
5. **沙箱隔离**（可选）: 高风险插件运行在隔离环境

### 风险2：插件性能问题

**描述**: 低质量插件消耗大量CPU/内存，影响主程序性能

**影响**: 中（用户体验下降）

**概率**: 高（插件质量参差不齐）

**缓解策略**:
1. **性能监控**: 实时监控插件CPU和内存占用
2. **自动限制**: 超过阈值自动禁用插件
3. **用户反馈**: 显示插件性能数据，让用户决策
4. **开发指南**: 提供性能最佳实践文档

### 风险3：插件API破坏性变更

**描述**: 应用更新后API变化，导致插件不兼容

**影响**: 中（插件功能失效）

**概率**: 中（迭代过程中）

**缓解策略**:
1. **语义化版本**: 严格遵循semver
2. **API兼容层**: 旧API保留一段时间
3. **弃用警告**: 提前通知开发者API变更
4. **自动化测试**: CI中测试核心插件兼容性
5. **迁移指南**: 提供详细的升级文档

### 风险4：插件依赖冲突

**描述**: 不同插件依赖相同库的不同版本，导致冲突

**影响**: 中（插件无法共存）

**概率**: 低（npm依赖隔离）

**缓解策略**:
1. **依赖隔离**: 每个插件使用独立的node_modules
2. **版本检测**: 加载时检查依赖冲突
3. **共享库**: 常用库由应用提供（如React）
4. **文档说明**: 建议插件尽量少依赖外部库

### 风险5：插件市场维护成本

**描述**: 审查、托管、更新插件需要持续投入

**影响**: 高（运营成本）

**概率**: 高（确定性）

**缓解策略**:
1. **社区驱动**: 开放插件仓库，社区维护
2. **自动化**: CI/CD自动构建和测试
3. **付费模式**: 商业插件分成，支持运营
4. **去中心化**: 支持第三方插件源

## 考虑的替代方案

### 方案A：轻量级Hooks系统（当前选择）

**优点**:
- 实现简单，易于理解
- 性能开销小
- 灵活性高，插件可以做任何事
- 类似Obsidian，开发者体验好

**缺点**:
- 安全性依赖代码审查
- 插件质量难以保证
- 需要信任插件开发者

**适用场景**: 桌面应用，受信插件生态

### 方案B：iframe沙箱隔离

**优点**:
- 安全性高，插件无法访问主程序
- 浏览器原生支持
- 崩溃隔离（iframe崩溃不影响主程序）

**缺点**:
- 性能开销大（每个插件独立渲染）
- 功能受限（无法访问Node.js API）
- 通信复杂（需要postMessage）
- 不适合编辑器深度集成

**适用场景**: Web应用，不受信插件（如Figma插件）

### 方案C：WebAssembly沙箱

**优点**:
- 性能接近原生
- 安全性好（受限的系统调用）
- 跨语言（可以用Rust/C++写插件）

**缺点**:
- 开发复杂度极高
- 生态不成熟
- 调试困难
- 不支持动态加载

**适用场景**: 性能关键的计算密集型插件

### 方案D：进程隔离（Extension Host）

**优点**:
- 安全性最高
- 崩溃隔离
- 资源限制（CPU/内存配额）

**缺点**:
- 架构复杂（需要IPC通信）
- 性能开销（序列化/反序列化）
- 调试复杂（跨进程调试）
- 实现成本高

**适用场景**: 大型IDE（如VSCode），不受信插件

## 参考资料

### VSCode Extension API
- [Extension API Overview](https://code.visualstudio.com/api)
- [Extension Anatomy](https://code.visualstudio.com/api/get-started/extension-anatomy)
- [Extension Capabilities](https://code.visualstudio.com/api/extension-capabilities/overview)
- [Extension Host Process](https://stackoverflow.com/questions/62241119/architecture-of-vs-code)

### Obsidian Plugin API
- [Obsidian API Repository](https://github.com/obsidianmd/obsidian-api)
- [Plugin Developer Docs](https://docs.obsidian.md/)
- [Sample Plugin](https://github.com/obsidianmd/obsidian-sample-plugin)
- [Community Plugins](https://obsidian.md/plugins)

### 安全沙箱技术
- [Chrome Extension Security](https://developer.chrome.com/docs/extensions/mv3/security/)
- [Electron Context Isolation](https://www.electronjs.org/docs/latest/tutorial/context-isolation)
- [WebAssembly Security](https://webassembly.org/docs/security/)
- [Node.js VM Module](https://nodejs.org/api/vm.html)

### 插件架构模式
- [Plugin Architecture Pattern](https://www.oreilly.com/library/view/software-architecture-patterns/9781491971437/ch03.html)
- [Microkernel Architecture](https://herbertograca.com/2017/11/16/explicit-architecture-01-ddd-hexagonal-onion-clean-cqrs-how-i-put-it-all-together/)

## 结论

**推荐方案**: 轻量级Hooks系统 + API权限代理

**核心理由**:
1. **适合桌面应用**: 性能优先，信任插件开发者
2. **开发体验好**: 简单直观的API，类似Obsidian
3. **扩展性强**: 支持深度集成（卡片类型、AI操作、UI扩展）
4. **可控风险**: 通过权限系统和代码审查保障安全

**实施路径**:
1. **MVP阶段**: 实现基础插件系统（加载、卸载、基本API）
2. **扩展阶段**: 添加权限系统、插件市场、热重载
3. **优化阶段**: 性能监控、错误隔离、开发者工具

**安全保障**:
- 插件市场强制审查
- 声明式权限系统
- 路径和网络访问限制
- 用户评价和举报机制

**未来扩展**:
- 如果需要支持不受信插件，可以引入iframe或Extension Host隔离
- 保持API设计的灵活性，便于迁移到更安全的方案

此方案完全满足功能需求（FR-021插件架构），同时平衡了性能、安全性和开发体验。
