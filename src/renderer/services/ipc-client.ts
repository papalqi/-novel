/**
 * IPC客户端服务
 * 类型安全的IPC调用封装
 */

import type { IPCResponse } from '../../shared/types/ipc';

/**
 * IPC客户端类
 */
export class IPCClient {
  /**
   * 调用IPC方法
   */
  static async invoke<T = any>(channel: string, ...args: any[]): Promise<T> {
    const response: IPCResponse<T> = await window.electronAPI.invoke(channel, ...args);

    if (response.success) {
      return response.data;
    } else {
      throw new Error(response.error.message);
    }
  }

  /**
   * 监听IPC事件
   */
  static on(channel: string, listener: (...args: any[]) => void): () => void {
    return window.electronAPI.on(channel, listener);
  }

  /**
   * 单次监听IPC事件
   */
  static once(channel: string, listener: (...args: any[]) => void): void {
    window.electronAPI.once(channel, listener);
  }
}

export default IPCClient;
