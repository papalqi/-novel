/**
 * Electron主进程入口
 * 负责窗口创建、生命周期管理和IPC通信
 */

import { app, BrowserWindow } from 'electron';
import * as path from 'path';
import { fileURLToPath } from 'url';

// 开发模式检测
const isDev = process.env.NODE_ENV === 'development';

let mainWindow: BrowserWindow | null = null;

/**
 * 创建主窗口
 */
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    show: false, // 等待ready-to-show事件
  });

  // 窗口准备好后显示
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // 加载应用
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  // 窗口关闭事件
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

/**
 * 应用准备就绪
 */
app.whenReady().then(async () => {
  // 初始化服务
  const { default: FileService } = await import('./services/storage/file-service');
  const { default: SQLiteService } = await import('./services/storage/sqlite-service');
  const { registerProjectHandlers } = await import('./ipc/project-handlers');
  const { registerChapterHandlers } = await import('./ipc/chapter-handlers');
  const { registerCardHandlers } = await import('./ipc/card-handlers');
  const { registerOutlineHandlers } = await import('./ipc/outline-handlers');
  const { registerAIHandlers } = await import('./ipc/ai-handlers');
  const { registerTemplateHandlers } = await import('./ipc/template-handlers');
  const { registerSearchHandlers } = await import('./ipc/search-handlers');
  const { registerExportHandlers } = await import('./ipc/export-handlers');

  await FileService.initialize();
  SQLiteService.initialize();

  // 注册IPC处理器
  registerProjectHandlers();
  registerChapterHandlers();
  registerCardHandlers();
  registerOutlineHandlers();
  registerAIHandlers();
  registerTemplateHandlers();
  registerSearchHandlers();
  registerExportHandlers();

  createMainWindow();

  // macOS 特定：点击dock图标时重新创建窗口
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

/**
 * 所有窗口关闭
 */
app.on('window-all-closed', () => {
  // macOS 特定：除非用户明确退出，否则应用保持活动状态
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

/**
 * 应用退出前清理
 */
app.on('before-quit', () => {
  // 清理资源
  console.log('Application quitting...');
});

// 错误处理
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});
