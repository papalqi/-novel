/**
 * 卡片库管理界面
 */

import React, { useEffect, useState } from 'react';
import IPCClient from '../../services/ipc-client';
import { CARD_LIST, CARD_DELETE } from '../../../shared/constants/ipc-channels';
import { useCardStore } from '../../stores/card-store';
import CardEditor from './CardEditor';
import CardDisplay from './CardDisplay';
import type { CardType, Card } from '../../../shared/types/card';

interface CardLibraryProps {
  projectId: string;
}

function CardLibrary({ projectId }: CardLibraryProps) {
  const { cards, setCards, removeCard } = useCardStore();
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [filterType, setFilterType] = useState<CardType | 'all'>('all');

  useEffect(() => {
    loadCards();
  }, [projectId]);

  const loadCards = async () => {
    try {
      const result = await IPCClient.invoke<{ cards: any[] }>(CARD_LIST, { projectId });
      setCards(result.cards);
    } catch (error) {
      console.error('加载卡片失败', error);
    }
  };

  const handleDelete = async (cardId: string) => {
    if (!confirm('确定要删除这张卡片吗？')) return;

    try {
      await IPCClient.invoke(CARD_DELETE, { cardId, projectId });
      removeCard(cardId);
      if (selectedCard?.id === cardId) {
        setSelectedCard(null);
      }
    } catch (error) {
      console.error('删除卡片失败', error);
      alert('删除失败');
    }
  };

  const filteredCards = filterType === 'all' ? cards : cards.filter((c) => c.type === filterType);

  return (
    <div style={{ display: 'flex', height: '100%' }}>
      {/* 左侧列表 */}
      <div style={{
        width: '300px',
        borderRight: '1px solid #e8e8ed',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#f5f5f7'
      }}>
        <div style={{ padding: '16px', borderBottom: '1px solid #e8e8ed', backgroundColor: '#ffffff' }}>
          <button
            onClick={() => { setIsEditing(true); setSelectedCard(null); }}
            style={{
              width: '100%',
              padding: '12px',
              backgroundColor: '#007aff',
              color: '#ffffff',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            + 新建卡片
          </button>
        </div>

        {/* 类型筛选 */}
        <div style={{ padding: '12px', borderBottom: '1px solid #e8e8ed', backgroundColor: '#ffffff' }}>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as CardType | 'all')}
            style={{
              width: '100%',
              padding: '8px',
              fontSize: '14px',
              border: '1px solid #d2d2d7',
              borderRadius: '6px'
            }}
          >
            <option value="all">全部卡片</option>
            <option value="character">人物卡</option>
            <option value="location">地点卡</option>
            <option value="item">物品卡</option>
            <option value="skill">技能卡</option>
          </select>
        </div>

        {/* 卡片列表 */}
        <div style={{ flex: 1, overflow: 'auto', padding: '8px' }}>
          {filteredCards.length === 0 ? (
            <p style={{ padding: '16px', textAlign: 'center', color: '#86868b', fontSize: '14px' }}>
              暂无卡片
            </p>
          ) : (
            filteredCards.map((card) => (
              <div
                key={card.id}
                onClick={() => setSelectedCard(card as any)}
                style={{
                  padding: '12px',
                  marginBottom: '8px',
                  backgroundColor: selectedCard?.id === card.id ? '#ffffff' : 'transparent',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  border: selectedCard?.id === card.id ? '2px solid #007aff' : 'none'
                }}
              >
                <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>
                  {card.name}
                </div>
                <div style={{ fontSize: '12px', color: '#86868b', marginBottom: '4px' }}>
                  {card.type === 'character' ? '人物' :
                   card.type === 'location' ? '地点' :
                   card.type === 'item' ? '物品' :
                   card.type === 'skill' ? '技能' : '自定义'}
                </div>
                <div style={{ fontSize: '12px', color: '#1d1d1f', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {card.description}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 右侧详情/编辑器 */}
      <div style={{ flex: 1, overflow: 'auto', backgroundColor: '#ffffff' }}>
        {isEditing ? (
          <CardEditor
            projectId={projectId}
            card={selectedCard}
            onSave={() => {
              setIsEditing(false);
              loadCards();
            }}
            onCancel={() => setIsEditing(false)}
          />
        ) : selectedCard ? (
          <div>
            <div style={{
              padding: '16px',
              borderBottom: '1px solid #e8e8ed',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>卡片详情</h2>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => setIsEditing(true)}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#007aff',
                    color: '#ffffff',
                    borderRadius: '6px',
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  编辑
                </button>
                <button
                  onClick={() => handleDelete(selectedCard.id)}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#ff3b30',
                    color: '#ffffff',
                    borderRadius: '6px',
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  删除
                </button>
              </div>
            </div>
            <CardDisplay card={selectedCard} />
          </div>
        ) : (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: '#86868b'
          }}>
            <p>选择一张卡片查看详情</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default CardLibrary;
