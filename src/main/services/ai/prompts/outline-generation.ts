/**
 * AI大纲生成提示词模板
 */

import type { StoryTemplate } from '../../../data/built-in-templates';

export interface OutlineGenerationContext {
  template: StoryTemplate;
  premise: Record<string, string>; // 用户填写的前提信息
}

/**
 * 构建大纲生成提示词
 */
export function buildOutlineGenerationPrompt(context: OutlineGenerationContext): string {
  const parts: string[] = [];

  parts.push('你是一位专业的故事结构师，请根据以下模板和用户前提生成详细的故事大纲。');
  parts.push('');

  // 模板信息
  parts.push(`## 故事模板：${context.template.name}`);
  parts.push(context.template.description);
  parts.push('');

  // 标准情节点
  parts.push('### 标准情节点：');
  for (const point of context.template.plotPoints) {
    parts.push(`${point.order}. **${point.title}**：${point.description}`);
  }
  parts.push('');

  // 用户前提
  parts.push('## 用户故事前提：');
  for (const field of context.template.premiseFields) {
    const value = context.premise[field.key];
    if (value) {
      parts.push(`- **${field.label}**：${value}`);
    }
  }
  parts.push('');

  // 生成要求
  parts.push('## 生成要求：');
  parts.push('');
  parts.push('请基于以上模板和前提，生成一个详细的分层故事大纲。');
  parts.push('');
  parts.push('### 大纲格式要求：');
  parts.push('1. 使用JSON格式输出');
  parts.push('2. 包含3-4层的树形结构');
  parts.push('3. 第一层：幕（Act），通常3-5幕');
  parts.push('4. 第二层：序列（Sequence），每幕2-3个序列');
  parts.push('5. 第三层：场景/情节点，每个序列3-5个情节点');
  parts.push('6. 每个节点包含：title（标题）、description（详细描述）');
  parts.push('7. 确保情节点与用户前提紧密结合，融入具体的角色和设定');
  parts.push('');
  parts.push('### JSON格式示例：');
  parts.push('```json');
  parts.push('{');
  parts.push('  "title": "故事总标题",');
  parts.push('  "description": "故事概述",');
  parts.push('  "children": [');
  parts.push('    {');
  parts.push('      "title": "第一幕：开端",');
  parts.push('      "description": "建立世界观和角色",');
  parts.push('      "children": [');
  parts.push('        {');
  parts.push('          "title": "序列1：平静生活",');
  parts.push('          "description": "展示主角的日常",');
  parts.push('          "children": [');
  parts.push('            {');
  parts.push('              "title": "场景1：早晨的日常",');
  parts.push('              "description": "主角起床，准备工作..."');
  parts.push('            }');
  parts.push('          ]');
  parts.push('        }');
  parts.push('      ]');
  parts.push('    }');
  parts.push('  ]');
  parts.push('}');
  parts.push('```');
  parts.push('');
  parts.push('请开始生成大纲：');

  return parts.join('\n');
}

/**
 * 解析AI返回的大纲JSON
 */
export function parseOutlineJSON(response: string): any {
  try {
    // 尝试提取JSON代码块
    const jsonMatch = response.match(/```json\n?([\s\S]*?)\n?```/);
    const jsonText = jsonMatch ? jsonMatch[1] : response;

    const outline = JSON.parse(jsonText);

    // 验证基本结构
    if (!outline.title || !outline.children) {
      throw new Error('大纲格式不正确：缺少title或children字段');
    }

    // 为每个节点添加ID
    const addIds = (node: any): any => {
      return {
        ...node,
        id: `node-${Date.now()}-${Math.random().toString(36).substring(7)}`,
        children: (node.children || []).map(addIds),
      };
    };

    return addIds(outline);
  } catch (error) {
    throw new Error(`解析大纲失败: ${(error as Error).message}`);
  }
}
