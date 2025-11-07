/**
 * 数据验证工具 (基于Zod)
 */

import { z } from 'zod';

/**
 * UUID验证
 */
export const uuidSchema = z.string().uuid();

/**
 * 项目名称验证
 */
export const projectNameSchema = z.string().min(1).max(100);

/**
 * 章节标题验证
 */
export const chapterTitleSchema = z.string().min(1).max(200);

/**
 * 卡片名称验证
 */
export const cardNameSchema = z.string().min(1).max(100);

/**
 * 验证项目数据
 */
export function validateProject(data: unknown): boolean {
  try {
    // 简化验证
    const schema = z.object({
      id: uuidSchema,
      name: projectNameSchema,
      schemaVersion: z.string(),
      createdAt: z.number(),
      updatedAt: z.number(),
    });
    schema.parse(data);
    return true;
  } catch {
    return false;
  }
}

/**
 * 验证章节数据
 */
export function validateChapter(data: unknown): boolean {
  try {
    const schema = z.object({
      id: uuidSchema,
      projectId: uuidSchema,
      title: chapterTitleSchema,
      order: z.number().min(0),
    });
    schema.parse(data);
    return true;
  } catch {
    return false;
  }
}
