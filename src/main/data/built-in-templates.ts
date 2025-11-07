/**
 * 内置故事模板库
 */

export interface StoryTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  plotPoints: Array<{
    title: string;
    description: string;
    order: number;
  }>;
  premiseFields: Array<{
    key: string;
    label: string;
    type: 'text' | 'textarea';
    placeholder: string;
  }>;
  usageCount?: number;
}

export const BUILT_IN_TEMPLATES: StoryTemplate[] = [
  {
    id: 'revenge',
    name: '复仇故事',
    category: '冲突驱动',
    description: '主角因遭受不公而踏上复仇之路，在过程中面临道德困境和自我救赎。',
    plotPoints: [
      { title: '平静生活', description: '展示主角的正常生活和幸福', order: 1 },
      { title: '遭受不公', description: '主角或其所爱之人受到严重伤害', order: 2 },
      { title: '决心复仇', description: '主角下定决心寻求报复', order: 3 },
      { title: '收集信息', description: '调查仇人，制定计划', order: 4 },
      { title: '第一次对抗', description: '初次尝试，遇到挫折', order: 5 },
      { title: '道德困境', description: '质疑复仇的正当性', order: 6 },
      { title: '最终对决', description: '与仇人的终极对抗', order: 7 },
      { title: '救赎或毁灭', description: '主角选择宽恕或走向毁灭', order: 8 },
    ],
    premiseFields: [
      { key: 'protagonist', label: '主角', type: 'text', placeholder: '主角的姓名和身份' },
      { key: 'injustice', label: '遭受的不公', type: 'textarea', placeholder: '描述主角遭受的具体伤害' },
      { key: 'antagonist', label: '仇人', type: 'text', placeholder: '仇人的身份和动机' },
      { key: 'setting', label: '故事背景', type: 'text', placeholder: '故事发生的时代和地点' },
    ],
  },
  {
    id: 'heros-journey',
    name: '英雄之旅',
    category: '成长转变',
    description: '平凡主角接受使命，历经磨难成长为英雄，最终拯救世界。',
    plotPoints: [
      { title: '平凡世界', description: '主角的日常生活', order: 1 },
      { title: '冒险召唤', description: '出现需要解决的问题或威胁', order: 2 },
      { title: '拒绝召唤', description: '主角起初不愿离开舒适区', order: 3 },
      { title: '遇见导师', description: '智者给予指导和工具', order: 4 },
      { title: '跨越门槛', description: '进入未知的特殊世界', order: 5 },
      { title: '试炼与盟友', description: '面对挑战，结识伙伴', order: 6 },
      { title: '深入洞穴', description: '接近最危险的地方', order: 7 },
      { title: '至暗时刻', description: '面临最大的危机，似乎失败', order: 8 },
      { title: '奖赏收获', description: '战胜挑战，获得力量或宝物', order: 9 },
      { title: '返回之路', description: '带着收获返回', order: 10 },
      { title: '复活重生', description: '最后一次考验，脱胎换骨', order: 11 },
      { title: '携宝而归', description: '用收获改变世界', order: 12 },
    ],
    premiseFields: [
      { key: 'protagonist', label: '主角', type: 'text', placeholder: '平凡主角的身份' },
      { key: 'call', label: '冒险召唤', type: 'textarea', placeholder: '描述需要解决的危机或使命' },
      { key: 'mentor', label: '导师', type: 'text', placeholder: '指引主角的智者' },
      { key: 'goal', label: '最终目标', type: 'text', placeholder: '主角需要达成的目标' },
    ],
  },
  {
    id: 'mystery',
    name: '悬疑推理',
    category: '谜题解密',
    description: '通过层层线索揭开谜团真相的故事。',
    plotPoints: [
      { title: '事件发生', description: '谜案或神秘事件出现', order: 1 },
      { title: '调查开始', description: '侦探或主角介入调查', order: 2 },
      { title: '初步线索', description: '发现第一批证据和线索', order: 3 },
      { title: '嫌疑人登场', description: '出现多个有动机的嫌疑人', order: 4 },
      { title: '误导方向', description: '追踪错误线索，增加曲折', order: 5 },
      { title: '新的发现', description: '找到关键线索', order: 6 },
      { title: '危险逼近', description: '凶手试图阻止调查', order: 7 },
      { title: '真相揭示', description: '推理出真凶和犯罪手法', order: 8 },
      { title: '对决抓捕', description: '与凶手对峙', order: 9 },
      { title: '结局余波', description: '案件影响和反思', order: 10 },
    ],
    premiseFields: [
      { key: 'case', label: '核心谜案', type: 'textarea', placeholder: '描述核心的神秘事件' },
      { key: 'detective', label: '侦探', type: 'text', placeholder: '调查者的身份和特点' },
      { key: 'suspects', label: '嫌疑人', type: 'textarea', placeholder: '列出主要嫌疑人' },
      { key: 'twist', label: '反转要素', type: 'text', placeholder: '故事的关键反转' },
    ],
  },
  {
    id: 'romance',
    name: '浪漫爱情',
    category: '情感关系',
    description: '两个人从相遇到相爱，克服障碍走到一起的故事。',
    plotPoints: [
      { title: '初次相遇', description: '两人在特殊情境下相遇', order: 1 },
      { title: '第一印象', description: '对彼此留下深刻印象（好或坏）', order: 2 },
      { title: '逐渐了解', description: '通过互动发现对方的优点', order: 3 },
      { title: '萌生情愫', description: '意识到对对方的特殊感情', order: 4 },
      { title: '外部障碍', description: '出现阻碍两人在一起的因素', order: 5 },
      { title: '误会冲突', description: '因误解或外力导致关系破裂', order: 6 },
      { title: '成长反思', description: '各自反思和成长', order: 7 },
      { title: '真情表白', description: '一方主动表达真实感情', order: 8 },
      { title: '克服障碍', description: '共同解决问题', order: 9 },
      { title: '幸福结局', description: '两人走到一起', order: 10 },
    ],
    premiseFields: [
      { key: 'protagonist1', label: '主角1', type: 'text', placeholder: '第一位主角的身份和性格' },
      { key: 'protagonist2', label: '主角2', type: 'text', placeholder: '第二位主角的身份和性格' },
      { key: 'meeting', label: '相遇方式', type: 'text', placeholder: '两人如何相遇' },
      { key: 'obstacle', label: '主要障碍', type: 'textarea', placeholder: '阻碍两人在一起的主要因素' },
    ],
  },
  {
    id: 'coming-of-age',
    name: '成长蜕变',
    category: '成长转变',
    description: '年轻主角经历挑战，从幼稚走向成熟的故事。',
    plotPoints: [
      { title: '幼稚开端', description: '展示主角年轻幼稚的一面', order: 1 },
      { title: '舒适破碎', description: '原有的安全环境被打破', order: 2 },
      { title: '面对现实', description: '第一次直面残酷现实', order: 3 },
      { title: '错误尝试', description: '用幼稚方式处理问题失败', order: 4 },
      { title: '寻找方向', description: '探索真正的自我', order: 5 },
      { title: '重大抉择', description: '面临人生重要选择', order: 6 },
      { title: '承担后果', description: '为自己的选择负责', order: 7 },
      { title: '蜕变时刻', description: '真正理解成人世界', order: 8 },
      { title: '新的开始', description: '以成熟的姿态面对未来', order: 9 },
    ],
    premiseFields: [
      { key: 'protagonist', label: '主角', type: 'text', placeholder: '年轻主角的年龄和性格' },
      { key: 'innocence', label: '初始状态', type: 'textarea', placeholder: '主角最初的幼稚表现' },
      { key: 'challenge', label: '成长挑战', type: 'textarea', placeholder: '促使主角成长的事件' },
      { key: 'lesson', label: '成长感悟', type: 'text', placeholder: '主角最终学到的人生道理' },
    ],
  },
  {
    id: 'rags-to-riches',
    name: '咸鱼翻身',
    category: '成功逆袭',
    description: '主角从一无所有到成功逆袭的励志故事。',
    plotPoints: [
      { title: '贫困起点', description: '展示主角的困境和艰难处境', order: 1 },
      { title: '发现机会', description: '偶然发现改变命运的可能', order: 2 },
      { title: '初步尝试', description: '开始努力，遇到困难', order: 3 },
      { title: '小有成就', description: '获得第一次成功', order: 4 },
      { title: '遭遇打击', description: '遇到重大挫折，几乎放弃', order: 5 },
      { title: '坚持不懈', description: '重新振作，更加努力', order: 6 },
      { title: '转折时刻', description: '出现关键机遇', order: 7 },
      { title: '最终成功', description: '实现目标，咸鱼翻身', order: 8 },
      { title: '不忘初心', description: '成功后回馈他人', order: 9 },
    ],
    premiseFields: [
      { key: 'protagonist', label: '主角', type: 'text', placeholder: '主角的身份和起点' },
      { key: 'poverty', label: '困境描述', type: 'textarea', placeholder: '描述主角的艰难处境' },
      { key: 'opportunity', label: '机遇', type: 'text', placeholder: '改变命运的机会' },
      { key: 'goal', label: '成功定义', type: 'text', placeholder: '主角追求的成功是什么' },
    ],
  },
];

/**
 * 根据分类获取模板
 */
export function getTemplatesByCategory(category?: string): StoryTemplate[] {
  if (!category) return BUILT_IN_TEMPLATES;
  return BUILT_IN_TEMPLATES.filter((t) => t.category === category);
}

/**
 * 根据ID获取模板
 */
export function getTemplateById(id: string): StoryTemplate | undefined {
  return BUILT_IN_TEMPLATES.find((t) => t.id === id);
}

/**
 * 获取所有分类
 */
export function getAllCategories(): string[] {
  return Array.from(new Set(BUILT_IN_TEMPLATES.map((t) => t.category)));
}
