/**
 * 卡片相关类型定义
 * 基于 specs/001-novel-editor/data-model.md
 */

/**
 * 卡片类型
 */
export type CardType = 'character' | 'location' | 'item' | 'skill' | 'custom';

/**
 * 属性值类型
 */
export type AttributeValue = string | number | boolean | string[] | null;

/**
 * 卡片基类
 */
export interface CardBase {
  // 标识
  id: string; // UUID v4
  projectId: string; // 所属项目ID
  type: CardType; // 卡片类型

  // 基本信息
  name: string; // 名称，1-100字符
  description: string; // 描述，最多5000字符
  tags: string[]; // 标签，用于分类

  // 元数据
  createdAt: number;
  updatedAt: number;

  // 自定义属性（类型特定）
  attributes: Record<string, AttributeValue>;
}

/**
 * 人物卡
 */
export interface CharacterCard extends CardBase {
  type: 'character';
  attributes: {
    // 基础属性
    fullName?: string; // 全名
    aliases?: string[]; // 别名
    age?: number; // 年龄
    gender?: string; // 性别
    occupation?: string; // 职业

    // 外貌
    appearance?: string; // 外貌描述
    height?: string; // 身高

    // 性格特征
    personality?: string; // 性格描述
    motivation?: string; // 动机

    // 关系
    relationships?: string; // 人物关系描述

    // 扩展属性（用户自定义）
    [key: string]: AttributeValue;
  };
}

/**
 * 地点卡
 */
export interface LocationCard extends CardBase {
  type: 'location';
  attributes: {
    locationType?: string; // 地点类型（城市、建筑等）
    geography?: string; // 地理位置
    climate?: string; // 气候
    population?: number; // 人口
    culture?: string; // 文化特征
    notableFeatures?: string[]; // 显著特征

    [key: string]: AttributeValue;
  };
}

/**
 * 物品卡
 */
export interface ItemCard extends CardBase {
  type: 'item';
  attributes: {
    itemType?: string; // 物品类型
    rarity?: string; // 稀有度
    owner?: string; // 持有者
    origin?: string; // 来源
    abilities?: string[]; // 能力/功能

    [key: string]: AttributeValue;
  };
}

/**
 * 技能卡
 */
export interface SkillCard extends CardBase {
  type: 'skill';
  attributes: {
    skillType?: string; // 技能类型
    level?: string; // 等级
    requirements?: string; // 要求
    effects?: string; // 效果
    cooldown?: string; // 冷却时间

    [key: string]: AttributeValue;
  };
}

/**
 * 自定义卡片
 */
export interface CustomCard extends CardBase {
  type: 'custom';
  customTypeName: string; // 自定义类型名称
  attributes: Record<string, AttributeValue>;
}

/**
 * 卡片联合类型
 */
export type Card = CharacterCard | LocationCard | ItemCard | SkillCard | CustomCard;

/**
 * 卡片元数据（用于列表显示）
 */
export interface CardMetadata {
  id: string;
  projectId: string;
  type: CardType;
  name: string;
  description: string; // 截断到100字符
  tags: string[];
  createdAt: number;
  updatedAt: number;
}
