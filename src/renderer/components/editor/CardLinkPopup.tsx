/**
 * 卡片链接悬浮预览组件
 */

import React, { useEffect, useState, useRef } from 'react';
import CardDisplay from '../cards/CardDisplay';
import type { Card } from '../../../shared/types/card';

interface CardLinkPopupProps {
  card: Card | null;
  position: { x: number; y: number } | null;
  onClose: () => void;
}

function CardLinkPopup({ card, position, onClose }: CardLinkPopupProps) {
  const popupRef = useRef<HTMLDivElement>(null);
  const [adjustedPosition, setAdjustedPosition] = useState(position);

  useEffect(() => {
    if (!position || !popupRef.current) return;

    // 调整位置以确保弹窗在视口内
    const popup = popupRef.current;
    const rect = popup.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let x = position.x;
    let y = position.y + 20; // 默认在链接下方20px

    // 如果弹窗超出右边界，向左调整
    if (x + rect.width > viewportWidth) {
      x = viewportWidth - rect.width - 10;
    }

    // 如果弹窗超出下边界，移到链接上方
    if (y + rect.height > viewportHeight) {
      y = position.y - rect.height - 10;
    }

    // 确保不超出左边界
    if (x < 10) {
      x = 10;
    }

    // 确保不超出上边界
    if (y < 10) {
      y = 10;
    }

    setAdjustedPosition({ x, y });
  }, [position]);

  if (!card || !adjustedPosition) {
    return null;
  }

  return (
    <>
      {/* 透明遮罩层 */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 999,
        }}
        onClick={onClose}
      />

      {/* 弹窗内容 */}
      <div
        ref={popupRef}
        style={{
          position: 'fixed',
          left: `${adjustedPosition.x}px`,
          top: `${adjustedPosition.y}px`,
          zIndex: 1000,
          backgroundColor: '#ffffff',
          border: '1px solid #d2d2d7',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          maxWidth: '400px',
          maxHeight: '500px',
          overflow: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <CardDisplay card={card} compact={false} />
      </div>
    </>
  );
}

export default CardLinkPopup;
