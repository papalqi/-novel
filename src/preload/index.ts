/**
 * Electron Preload脚本
 * 安全地将IPC API暴露给渲染进程
 */

import { contextBridge, ipcRenderer } from 'electron';
import type { IPCResponse } from '../shared/types/ipc';

/**
 * IPC API接口
 */
export interface ElectronAPI {
  // 通用IPC调用
  invoke<T = any>(channel: string, ...args: any[]): Promise<IPCResponse<T>>;

  // 监听事件
  on(channel: string, listener: (...args: any[]) => void): () => void;

  // 单次监听
  once(channel: string, listener: (...args: any[]) => void): void;

  // 发送消息
  send(channel: string, ...args: any[]): void;
}

// 允许的IPC通道前缀（安全验证）
const ALLOWED_CHANNELS = [
  'project:',
  'chapter:',
  'card:',
  'outline:',
  'ai:',
  'template:',
  'system:',
  'search:',
  'export:',
  'plugin:',
];

/**
 * 验证通道是否允许
 */
function isChannelAllowed(channel: string): boolean {
  return ALLOWED_CHANNELS.some((prefix) => channel.startsWith(prefix));
}

/**
 * 暴露的Electron API
 */
const electronAPI: ElectronAPI = {
  invoke: async <T = any>(channel: string, ...args: any[]): Promise<IPCResponse<T>> => {
    if (!isChannelAllowed(channel)) {
      throw new Error(`IPC channel "${channel}" is not allowed`);
    }
    return ipcRenderer.invoke(channel, ...args);
  },

  on: (channel: string, listener: (...args: any[]) => void) => {
    if (!isChannelAllowed(channel)) {
      throw new Error(`IPC channel "${channel}" is not allowed`);
    }
    ipcRenderer.on(channel, (_event, ...args) => listener(...args));
    // 返回移除监听器的函数
    return () => {
      ipcRenderer.removeListener(channel, listener);
    };
  },

  once: (channel: string, listener: (...args: any[]) => void) => {
    if (!isChannelAllowed(channel)) {
      throw new Error(`IPC channel "${channel}" is not allowed`);
    }
    ipcRenderer.once(channel, (_event, ...args) => listener(...args));
  },

  send: (channel: string, ...args: any[]) => {
    if (!isChannelAllowed(channel)) {
      throw new Error(`IPC channel "${channel}" is not allowed`);
    }
    ipcRenderer.send(channel, ...args);
  },
};

// 将API暴露到渲染进程
contextBridge.exposeInMainWorld('electronAPI', electronAPI);

// TypeScript类型声明
declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
