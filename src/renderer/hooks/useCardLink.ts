/**
 * 卡片链接Hook
 * 简化版本 - 为未来完整实现预留
 */

import { useState, useEffect } from 'react';
import type { Card } from '../../shared/types/card';

export function useCardLink(projectId: string) {
  const [linkedCards, setLinkedCards] = useState<Card[]>([]);
  const [hoveredCard, setHoveredCard] = useState<Card | null>(null);

  // 解析文本中的卡片链接 [[CardName]]
  const parseCardLinks = (text: string): string[] => {
    const regex = /\[\[(.*?)\]\]/g;
    const matches = [];
    let match;

    while ((match = regex.exec(text)) !== null) {
      matches.push(match[1]);
    }

    return matches;
  };

  return {
    linkedCards,
    hoveredCard,
    parseCardLinks,
    setHoveredCard,
  };
}
