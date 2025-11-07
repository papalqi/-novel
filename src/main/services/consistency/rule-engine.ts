/**
 * 规则引擎
 * 检测时间线矛盾、名称不一致等结构性问题
 */

import type { ExtractedEntity } from './entity-extractor';

export interface ConsistencyIssue {
  id: string;
  type: 'attribute_conflict' | 'name_inconsistency' | 'timeline_conflict' | 'semantic_conflict';
  severity: 'high' | 'medium' | 'low';
  entity: string;
  description: string;
  locations: Array<{
    chapterId: string;
    context: string;
    position: number;
  }>;
  suggestion?: string;
}

/**
 * 运行规则引擎
 */
export function runRuleEngine(entities: ExtractedEntity[]): ConsistencyIssue[] {
  const issues: ConsistencyIssue[] = [];

  for (const entity of entities) {
    // 检查属性冲突
    issues.push(...checkAttributeConflicts(entity));

    // 检查名称变体
    issues.push(...checkNameVariations(entity));
  }

  return issues;
}

/**
 * 检查属性冲突
 * 例如：同一角色在不同章节中年龄、性别、外貌描述不一致
 */
function checkAttributeConflicts(entity: ExtractedEntity): ConsistencyIssue[] {
  const issues: ConsistencyIssue[] = [];

  // 检查每个属性是否有多个不同的值
  for (const [attrName, values] of entity.attributes) {
    if (values.size > 1) {
      const issue: ConsistencyIssue = {
        id: `${entity.name}-${attrName}-conflict`,
        type: 'attribute_conflict',
        severity: getSeverityForAttribute(attrName),
        entity: entity.name,
        description: `"${entity.name}"的${getAttributeLabel(attrName)}存在不一致：${Array.from(values).join('、')}`,
        locations: entity.mentions.slice(0, 5), // 显示前5个提及位置
        suggestion: `请检查"${entity.name}"的${getAttributeLabel(attrName)}设定，确保在所有章节中保持一致`,
      };
      issues.push(issue);
    }
  }

  return issues;
}

/**
 * 检查名称变体
 * 例如：张三 vs 张三丰，李四 vs 小李
 */
function checkNameVariations(entity: ExtractedEntity): ConsistencyIssue[] {
  const issues: ConsistencyIssue[] = [];

  // 收集所有提及中使用的名称变体
  const nameVariations = new Set<string>();
  for (const mention of entity.mentions) {
    // 从上下文中提取实际使用的名称
    const match = mention.context.match(new RegExp(`\\b(${escapeRegex(entity.name)}[^\\s。，、；：！？]*)\\b`, 'i'));
    if (match && match[1] !== entity.name) {
      nameVariations.add(match[1]);
    }
  }

  if (nameVariations.size > 0) {
    const issue: ConsistencyIssue = {
      id: `${entity.name}-name-variation`,
      type: 'name_inconsistency',
      severity: 'low',
      entity: entity.name,
      description: `"${entity.name}"可能存在名称变体：${Array.from(nameVariations).join('、')}`,
      locations: entity.mentions.slice(0, 3),
      suggestion: `确认是否是同一${entity.type === 'character' ? '人物' : '实体'}，建议统一使用标准名称`,
    };
    issues.push(issue);
  }

  return issues;
}

/**
 * 获取属性严重程度
 */
function getSeverityForAttribute(attrName: string): 'high' | 'medium' | 'low' {
  const highSeverity = ['gender', 'age'];
  const mediumSeverity = ['appearance', 'type'];

  if (highSeverity.includes(attrName)) return 'high';
  if (mediumSeverity.includes(attrName)) return 'medium';
  return 'low';
}

/**
 * 获取属性标签
 */
function getAttributeLabel(attrName: string): string {
  const labels: Record<string, string> = {
    age: '年龄',
    gender: '性别',
    appearance: '外貌',
    type: '类型',
    climate: '气候',
  };
  return labels[attrName] || attrName;
}

/**
 * 转义正则表达式特殊字符
 */
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
