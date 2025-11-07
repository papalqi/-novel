# 技术研究：AI驱动的小说创作编辑器

**分支**: `001-novel-editor` | **日期**: 2025-11-07
**状态**: 研究完成

---

## 研究任务4：大文档性能优化

### 大文档性能优化

**决策**: 采用混合优化策略 - ProseMirror原生优化 + 虚拟滚动（react-window）+ Web Worker计算卸载 + 性能监控

**理由**:
1. **ProseMirror原生能力强**: 在压力测试中，ProseMirror处理7000+字仍能保持可用性，在11,642节点时性能仅比Lexical慢19.5%，证明其基础性能稳健
2. **虚拟滚动补充**: 对于超长文档（10万字），完整DOM渲染会导致内存占用过高，虚拟滚动技术可将DOM节点数量降低90%以上
3. **Web Worker隔离计算**: Notion等现代编辑器的成功经验表明，将长运行操作和依赖初始化移到后台线程可释放主线程，提升15-20%响应速度
4. **可观测性保障**: 没有度量就无法优化，内建性能监控可实时识别瓶颈

**考虑的替代方案**:

- **方案A: 纯分页加载（传统文档编辑器）**
  - 优点：实现简单，每页内容有限保证性能
  - 缺点：破坏连续编辑体验，搜索/替换需跨页处理，与Markdown连续流体验不符

- **方案B: 延迟渲染（Lazy Rendering）**
  - 优点：仅渲染可视区域，ProseMirror社区有讨论
  - 缺点：
    - 影响浏览器原生功能（Ctrl+F搜索、打印、快速滚动）
    - ProseMirror核心未原生支持，需深度定制
    - Marijn Haverbeke（ProseMirror作者）指出大部分性能问题在浏览器渲染层，JS层优化空间有限

- **方案C: 切换到Lexical编辑器**
  - 优点：Facebook开发，压力测试显示比ProseMirror快8-19.5%
  - 缺点：
    - 生态成熟度低于ProseMirror（插件、文档、社区支持）
    - 需要从零学习新API，项目风险高
    - 性能差异在实际使用中可能不显著（ProseMirror已能满足7000+字场景）

- **方案D: 纯Web Worker渲染**
  - 优点：最大化利用多线程
  - 缺点：Web Worker无法直接操作DOM，需复杂的消息传递机制，实现复杂度极高

**实现要点**:

#### 1. ProseMirror与虚拟滚动集成方案

**技术选型**: react-window（轻量级，比react-virtualized小且快）

**集成策略**:
```typescript
// 分块渲染策略：将文档按段落分块
interface DocumentChunk {
  id: string;
  startPos: number;
  endPos: number;
  content: ProseMirrorNode[];
  height: number; // 预估高度
}

// 虚拟滚动配置
<VariableSizeList
  height={editorHeight}
  itemCount={chunks.length}
  itemSize={index => chunks[index].height}
  overscanCount={3} // 预渲染上下各3块
>
  {({ index, style }) => (
    <ProseMirrorChunk
      chunk={chunks[index]}
      style={style}
      editorState={editorState}
    />
  )}
</VariableSizeList>
```

**关键挑战与解决**:
- **光标跨块跳转**: 维护全局位置映射表，监听选区变化自动滚动到目标块
- **搜索高亮**: 预先索引所有块，搜索时快速定位并渲染相关块
- **撤销/重做**: ProseMirror的历史插件需与分块同步，通过事务监听更新块边界
- **卡片悬浮**: 悬浮窗口使用React Portal，定位相对视口而非编辑器，避免被裁剪

**性能预期**:
- 10万字文档（约1000段落）→ 仅渲染可视30-50段落
- 内存占用从 ~1.5GB 降至 ~300MB
- 初次渲染时间从 ~5s 降至 ~800ms

#### 2. 需要在Worker中处理的任务类型

**高优先级（必须卸载）**:
1. **Markdown解析**: 10万字解析耗时200-500ms，阻塞UI
   ```typescript
   // main-thread.ts
   const worker = new Worker('./markdown-parser.worker.ts');
   worker.postMessage({ type: 'parse', markdown: rawText });

   // markdown-parser.worker.ts
   self.onmessage = (e) => {
     const ast = parseMarkdown(e.data.markdown); // CPU密集
     self.postMessage({ type: 'parsed', ast });
   };
   ```

2. **一致性检查**: NLP分析（实体识别、时间线检测）可能耗时5-10秒
   ```typescript
   // consistency-checker.worker.ts
   self.onmessage = async (e) => {
     const issues = await analyzeConsistency(e.data.chapters);
     self.postMessage({ type: 'results', issues });
   };
   ```

3. **全文搜索索引**: 构建倒排索引支持快速搜索
   ```typescript
   // search-indexer.worker.ts
   const index = new Map(); // 词条 -> [章节ID, 位置]
   self.onmessage = (e) => {
     buildIndex(e.data.documents, index);
     self.postMessage({ type: 'indexed', size: index.size });
   };
   ```

**中优先级（可选卸载）**:
4. **字数统计**: 实时统计含标点/不含标点/纯字母等多维度字数
5. **AI响应流式处理**: 接收AI SSE流，组装完整响应
6. **自动保存序列化**: JSON.stringify大文档可能耗时100-200ms

**不应卸载**:
- DOM操作（Worker无权限）
- 用户输入处理（需即时反馈）
- 卡片悬浮展示（需访问DOM）

**Worker通信优化**:
- 使用`Transferable Objects`避免大数据拷贝
- 批量处理（debounce 500ms）减少通信频率
- 错误隔离：Worker崩溃不影响主线程

#### 3. 性能监控埋点位置

**关键路径埋点**（参考Notion实践）:

```typescript
// 性能监控服务
class PerformanceMonitor {
  // 1. 启动性能
  trackAppLaunch() {
    performance.mark('app-start');
    // 监控到首次渲染
    window.addEventListener('load', () => {
      performance.mark('app-loaded');
      performance.measure('app-launch', 'app-start', 'app-loaded');
      this.report('app_launch', performance.getEntriesByName('app-launch')[0].duration);
    });
  }

  // 2. 编辑器输入延迟（最关键！）
  trackTypingLatency() {
    let keypressTime = 0;
    editor.on('keydown', () => {
      keypressTime = performance.now();
    });

    editor.on('update', () => {
      const lag = performance.now() - keypressTime;
      this.report('typing_lag', lag); // Notion的核心指标
      if (lag > 100) {
        console.warn('Typing lag detected:', lag);
      }
    });
  }

  // 3. 帧率监控
  trackFPS() {
    let lastFrameTime = performance.now();
    let frames = 0;

    const measureFPS = () => {
      frames++;
      const now = performance.now();
      const delta = now - lastFrameTime;

      if (delta >= 1000) { // 每秒报告
        const fps = Math.round((frames * 1000) / delta);
        this.report('fps', fps);
        if (fps < 30) {
          console.warn('Low FPS detected:', fps);
        }
        frames = 0;
        lastFrameTime = now;
      }
      requestAnimationFrame(measureFPS);
    };
    requestAnimationFrame(measureFPS);
  }

  // 4. 内存使用（需Chrome专有API）
  trackMemory() {
    if ('memory' in performance) {
      setInterval(() => {
        const mem = (performance as any).memory;
        this.report('memory_used_mb', mem.usedJSHeapSize / 1024 / 1024);
        this.report('memory_limit_mb', mem.jsHeapSizeLimit / 1024 / 1024);
      }, 10000); // 每10秒
    }
  }

  // 5. 长任务检测（>50ms）
  trackLongTasks() {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        this.report('long_task', entry.duration);
        console.warn('Long task detected:', entry);
      }
    });
    observer.observe({ entryTypes: ['longtask'] });
  }

  // 6. AI操作性能
  trackAIOperation(type: string) {
    const start = performance.now();
    return () => {
      const duration = performance.now() - start;
      this.report(`ai_${type}_duration`, duration);
    };
  }

  // 7. 卡片悬浮延迟
  trackCardHover() {
    let hoverStartTime = 0;
    cardLink.on('mouseenter', () => {
      hoverStartTime = performance.now();
    });
    cardPopup.on('show', () => {
      const latency = performance.now() - hoverStartTime;
      this.report('card_hover_latency', latency);
    });
  }

  // 8. 自动保存性能
  trackAutoSave() {
    const start = performance.now();
    return () => {
      const duration = performance.now() - start;
      this.report('autosave_duration', duration);
    };
  }

  private report(metric: string, value: number) {
    // 发送到日志系统
    logger.info('performance_metric', { metric, value, timestamp: Date.now() });

    // 可选：发送到远程监控（生产环境）
    if (config.enableRemoteMonitoring) {
      analytics.track('performance', { metric, value });
    }
  }
}
```

**埋点覆盖率目标**:
- 用户交互路径100%覆盖（输入、点击、滚动）
- 关键异步操作100%覆盖（AI调用、文件I/O）
- 后台任务80%覆盖（索引构建、一致性检查）

#### 4. 关键性能指标（FPS, TTI, Memory）

**一级指标（必须满足）**:

| 指标 | 目标值 | 测量方法 | 不达标影响 |
|------|--------|---------|-----------|
| **FPS（帧率）** | ≥ 60fps（持续） | requestAnimationFrame循环测量 | 卡顿感，用户体验差 |
| **Typing Lag（输入延迟）** | < 50ms (P95) | keypress → React render时间差 | 输入不跟手，严重影响创作流 |
| **Card Hover Latency（卡片悬浮延迟）** | < 200ms | mouseenter → popup显示 | 参考体验不流畅 |
| **Memory（内存占用）** | < 500MB（空文档） | performance.memory.usedJSHeapSize | 低配机器无法运行 |
| **Memory Growth（内存增长）** | < 2GB（10万字） | 长时间编辑后内存对比 | 内存泄漏，需重启应用 |

**二级指标（优化目标）**:

| 指标 | 目标值 | 测量方法 | 业务意义 |
|------|--------|---------|---------|
| **TTI（Time to Interactive）** | < 3s | Lighthouse审计 | 启动速度，首次使用体验 |
| **First Contentful Paint** | < 1s | performance.getEntriesByType('paint') | 视觉反馈速度 |
| **Long Task Count** | < 3次/分钟 | PerformanceObserver('longtask') | 主线程健康度 |
| **AI Response Latency** | < 5s（段落）<br>< 30s（章节） | 请求发送 → 响应完成 | AI功能可用性 |
| **Auto Save Duration** | < 500ms | 序列化+写入磁盘时间 | 不阻塞编辑 |
| **Search Index Build** | < 2s（10万字） | Worker索引构建时间 | 搜索功能可用性 |

**性能降级策略**:

```typescript
// 性能自适应系统
class PerformanceAdapter {
  private currentLevel: 'high' | 'medium' | 'low' = 'high';

  adjustPerformanceLevel() {
    const fps = monitor.getAverageFPS();
    const memory = monitor.getMemoryUsage();

    if (fps < 30 || memory > 1800) {
      this.currentLevel = 'low';
      this.applyLowPerformanceMode();
    } else if (fps < 50 || memory > 1000) {
      this.currentLevel = 'medium';
      this.applyMediumPerformanceMode();
    }
  }

  private applyLowPerformanceMode() {
    // 1. 减少虚拟滚动overscan
    virtualList.setOverscanCount(1);

    // 2. 禁用实时预览（仅显示Markdown源码）
    editor.setPreviewMode(false);

    // 3. 降低自动保存频率（2s → 5s）
    autoSave.setDebounceTime(5000);

    // 4. 暂停后台索引更新
    searchIndexer.pause();

    // 5. 提示用户
    ui.showWarning('检测到性能问题，已启用省电模式');
  }

  private applyMediumPerformanceMode() {
    // 1. 减少重渲染频率
    editor.setThrottleInterval(50); // 限制状态更新频率

    // 2. 延迟非关键功能
    consistencyChecker.setEnabled(false);

    // 3. 减少动画效果
    ui.setAnimationDuration(100); // 从300ms降至100ms
  }
}
```

**性能回归测试**:

```typescript
// E2E性能测试（Playwright）
test('10万字文档编辑性能', async ({ page }) => {
  await page.goto('/editor');

  // 1. 加载10万字文档
  await page.evaluate(() => {
    window.loadTestDocument(100000); // 100k字
  });

  // 2. 测量FPS
  const fps = await page.evaluate(() => {
    return new Promise((resolve) => {
      const monitor = new FPSMonitor();
      setTimeout(() => resolve(monitor.getAverage()), 5000);
    });
  });
  expect(fps).toBeGreaterThan(55); // 留5fps容差

  // 3. 测量输入延迟
  const lag = await page.evaluate(async () => {
    const delays = [];
    for (let i = 0; i < 10; i++) {
      const start = performance.now();
      editor.insertText('测试');
      await new Promise(r => requestAnimationFrame(r));
      delays.push(performance.now() - start);
    }
    return delays.reduce((a, b) => a + b) / delays.length;
  });
  expect(lag).toBeLessThan(50);

  // 4. 测量内存
  const memory = await page.evaluate(() => {
    return (performance as any).memory.usedJSHeapSize / 1024 / 1024;
  });
  expect(memory).toBeLessThan(2048); // < 2GB
});
```

**风险与缓解**:

| 风险 | 影响 | 概率 | 缓解策略 |
|------|------|------|---------|
| **虚拟滚动与ProseMirror集成复杂** | 高（核心功能） | 中 | 1. 先实现PoC验证可行性<br>2. 考虑使用Tiptap（封装层更友好）<br>3. 备选：分块编辑器（每块独立ProseMirror实例） |
| **Web Worker通信开销** | 中（性能优化效果） | 低 | 1. 使用Transferable减少拷贝<br>2. 批量处理降低通信频率<br>3. 监控Worker性能，必要时回退主线程 |
| **浏览器性能限制** | 高（无法突破） | 中 | 1. ProseMirror作者指出瓶颈在浏览器渲染层<br>2. 降级策略：禁用预览、减少动画<br>3. 文档：建议用户升级Chrome/Edge最新版 |
| **低端设备兼容** | 中（部分用户） | 高 | 1. 性能自适应系统自动降级<br>2. 启动时检测设备能力（CPU/内存）<br>3. 提供"极简模式"配置项 |
| **内存泄漏** | 高（长期使用崩溃） | 中 | 1. 定期内存快照对比检测泄漏<br>2. 使用React DevTools Profiler监控<br>3. 定时清理ProseMirror历史记录（保留最近100步） |
| **性能监控本身的性能开销** | 低（反向优化） | 低 | 1. 生产环境降低监控频率<br>2. 使用采样策略（10%用户）<br>3. Long Task监控可配置关闭 |

**参考实现**:

1. **Notion**:
   - 使用Palette收集真实用户JS Profiles
   - 将长运行操作移到后台Worker
   - 核心指标`typing_lag`（keypress → render）降低15%

2. **Obsidian**:
   - 处理8百万段落（2459本书）性能良好
   - 插件启动时性能监控
   - 大文件限制（14MB时出现卡顿）

3. **ProseMirror生态**:
   - 7000+字文档保持可用
   - 11,642节点vs Lexical 13,928节点（慢19.5%）
   - 社区探索scroll-based lazy loading

4. **CodeMirror 6**（竞品参考）:
   - 原生支持虚拟滚动
   - 可处理百万行代码
   - 增量解析+增量渲染架构

**实施优先级**:

1. **Phase 1（MVP必需）**:
   - ProseMirror基础优化（React.memo, shouldComponentUpdate）
   - 输入延迟监控埋点
   - 自动保存防抖（debounce 2s）

2. **Phase 2（性能提升）**:
   - 虚拟滚动集成（针对5万字以上文档）
   - Web Worker卸载Markdown解析
   - FPS + Memory监控

3. **Phase 3（极致体验）**:
   - 性能自适应系统
   - 全文搜索索引Worker
   - 一致性检查Worker
   - 性能回归测试CI集成

---

## 总结

大文档性能优化是一个系统工程，需要在多个层面协同优化：

1. **架构层**：虚拟滚动减少DOM节点，Web Worker隔离计算
2. **编辑器层**：ProseMirror原生优化，避免不必要的重渲染
3. **监控层**：全面的性能埋点，发现并解决瓶颈
4. **降级层**：性能自适应，保证低端设备可用

核心原则：**优先保障输入延迟 < 50ms**，这是编辑器体验的生命线。其他优化围绕此目标展开，必要时通过降级策略牺牲次要功能（如禁用预览、减少动画）换取流畅的核心编辑体验。

参考Notion、Obsidian等成熟产品，证明该混合策略能够支撑10万字以上文档的流畅编辑。关键在于持续监控、快速迭代和用户反馈驱动的优化。
