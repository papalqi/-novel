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

/**
 * 大纲节点标题验证
 */
export const outlineTitleSchema = z.string().min(1).max(200);

/**
 * 大纲节点描述验证
 */
export const outlineDescriptionSchema = z.string().max(2000).optional();

/**
 * 最大大纲层级深度
 */
export const MAX_OUTLINE_DEPTH = 10;

/**
 * 验证结果接口
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * 检测大纲树中的循环引用
 */
export function detectCircularReference(
  node: { id: string; children: any[] },
  visited: Set<string> = new Set()
): ValidationResult {
  const errors: string[] = [];

  if (visited.has(node.id)) {
    errors.push(`检测到循环引用: 节点 ID ${node.id}`);
    return { valid: false, errors };
  }

  visited.add(node.id);

  for (const child of node.children) {
    const childResult = detectCircularReference(child, new Set(visited));
    if (!childResult.valid) {
      errors.push(...childResult.errors);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * 检查大纲树的层级深度
 */
export function checkOutlineDepth(
  node: { title: string; children: any[] },
  currentDepth: number = 1
): ValidationResult {
  const errors: string[] = [];

  if (currentDepth > MAX_OUTLINE_DEPTH) {
    errors.push(`节点 "${node.title}" 超过最大层级深度 ${MAX_OUTLINE_DEPTH}，当前深度: ${currentDepth}`);
    return { valid: false, errors };
  }

  for (const child of node.children) {
    const childResult = checkOutlineDepth(child, currentDepth + 1);
    if (!childResult.valid) {
      errors.push(...childResult.errors);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * 验证大纲节点
 */
export function validateOutlineNode(node: {
  id: string;
  title: string;
  description?: string;
  children: any[];
  order: number;
}): ValidationResult {
  const errors: string[] = [];

  // 验证标题
  try {
    outlineTitleSchema.parse(node.title);
  } catch (error) {
    errors.push(`节点 ${node.id} 标题验证失败`);
  }

  // 验证描述
  if (node.description) {
    try {
      outlineDescriptionSchema.parse(node.description);
    } catch (error) {
      errors.push(`节点 "${node.title}" 描述验证失败`);
    }
  }

  // 验证子节点排序
  for (let i = 0; i < node.children.length - 1; i++) {
    const current = node.children[i];
    const next = node.children[i + 1];
    if (current.order > next.order) {
      errors.push(`节点 "${node.title}" 的子节点排序不正确`);
      break;
    }
  }

  // 递归验证子节点
  for (const child of node.children) {
    const childResult = validateOutlineNode(child);
    if (!childResult.valid) {
      errors.push(...childResult.errors);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * 完整验证大纲树
 */
export function validateOutline(outline: any | null): ValidationResult {
  if (!outline) {
    return { valid: true, errors: [] };
  }

  const errors: string[] = [];

  // 检查循环引用
  const circularResult = detectCircularReference(outline);
  if (!circularResult.valid) {
    errors.push(...circularResult.errors);
  }

  // 检查层级深度
  const depthResult = checkOutlineDepth(outline);
  if (!depthResult.valid) {
    errors.push(...depthResult.errors);
  }

  // 验证节点
  const nodeResult = validateOutlineNode(outline);
  if (!nodeResult.valid) {
    errors.push(...nodeResult.errors);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
