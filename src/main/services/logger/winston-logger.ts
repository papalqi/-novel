/**
 * Winston日志服务
 * 提供四级日志（ERROR/WARN/INFO/DEBUG）和文件轮转
 */

import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import * as path from 'path';
import { app } from 'electron';

// 日志级别
export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

// 日志目录
const LOG_DIR = path.join(app.getPath('userData'), 'logs');

/**
 * 创建日志格式
 */
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, stack, ...metadata }) => {
    let log = `${timestamp} [${level.toUpperCase()}]: ${message}`;

    // 添加元数据
    if (Object.keys(metadata).length > 0) {
      log += ` ${JSON.stringify(metadata)}`;
    }

    // 添加堆栈跟踪（如果有）
    if (stack) {
      log += `\n${stack}`;
    }

    return log;
  })
);

/**
 * 创建日志传输器
 */
const transports: winston.transport[] = [
  // 控制台输出
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      logFormat
    ),
  }),

  // 错误日志文件（仅ERROR级别）
  new DailyRotateFile({
    filename: path.join(LOG_DIR, 'error-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    level: 'error',
    maxFiles: '30d', // 保留30天
    maxSize: '20m', // 单文件最大20MB
    format: logFormat,
  }),

  // 综合日志文件（所有级别）
  new DailyRotateFile({
    filename: path.join(LOG_DIR, 'combined-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    maxFiles: '14d', // 保留14天
    maxSize: '50m', // 单文件最大50MB
    format: logFormat,
  }),
];

/**
 * 创建Logger实例
 */
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  transports,
  exitOnError: false,
});

/**
 * 日志服务类
 */
export class LoggerService {
  /**
   * 记录错误日志
   */
  static error(message: string, error?: Error | unknown, context?: Record<string, any>): void {
    if (error instanceof Error) {
      logger.error(message, { ...context, error: error.message, stack: error.stack });
    } else {
      logger.error(message, { ...context, error });
    }
  }

  /**
   * 记录警告日志
   */
  static warn(message: string, context?: Record<string, any>): void {
    logger.warn(message, context);
  }

  /**
   * 记录信息日志
   */
  static info(message: string, context?: Record<string, any>): void {
    logger.info(message, context);
  }

  /**
   * 记录调试日志
   */
  static debug(message: string, context?: Record<string, any>): void {
    logger.debug(message, context);
  }

  /**
   * 设置日志级别
   */
  static setLevel(level: LogLevel): void {
    logger.level = level;
  }

  /**
   * 获取当前日志级别
   */
  static getLevel(): string {
    return logger.level;
  }
}

// 导出默认实例
export default LoggerService;
