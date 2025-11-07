/**
 * IPC通信类型定义
 * 基于 specs/001-novel-editor/contracts/ipc-api.md
 */

/**
 * 成功响应
 */
export interface SuccessResponse<T> {
  success: true;
  data: T;
  timestamp: number; // Unix时间戳
}

/**
 * 错误响应
 */
export interface ErrorResponse {
  success: false;
  error: {
    code: string; // 错误码，如 "PROJECT_NOT_FOUND"
    message: string; // 用户友好的错误信息
    details?: any; // 详细错误信息（调试用）
    stack?: string; // 堆栈跟踪（仅开发模式）
  };
  timestamp: number;
}

/**
 * IPC响应联合类型
 */
export type IPCResponse<T> = SuccessResponse<T> | ErrorResponse;

/**
 * 分页参数
 */
export interface PaginationParams {
  page: number; // 页码，从1开始
  pageSize: number; // 每页数量，默认20
  sortBy?: string; // 排序字段
  sortOrder?: 'asc' | 'desc';
}

/**
 * 分页响应
 */
export interface PaginatedResponse<T> {
  items: T[];
  total: number; // 总数量
  page: number;
  pageSize: number;
  hasMore: boolean; // 是否有更多数据
}

/**
 * 创建成功响应的辅助函数
 */
export function createSuccessResponse<T>(data: T): SuccessResponse<T> {
  return {
    success: true,
    data,
    timestamp: Date.now(),
  };
}

/**
 * 创建错误响应的辅助函数
 */
export function createErrorResponse(
  code: string,
  message: string,
  details?: any,
  stack?: string
): ErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
      details,
      stack: process.env.NODE_ENV === 'development' ? stack : undefined,
    },
    timestamp: Date.now(),
  };
}

/**
 * 类型守卫：判断是否为成功响应
 */
export function isSuccessResponse<T>(response: IPCResponse<T>): response is SuccessResponse<T> {
  return response.success === true;
}

/**
 * 类型守卫：判断是否为错误响应
 */
export function isErrorResponse<T>(response: IPCResponse<T>): response is ErrorResponse {
  return response.success === false;
}
