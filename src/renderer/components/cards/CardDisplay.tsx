/**
 * 通用卡片显示组件
 */

import React from 'react';
import type { Card, CharacterCard, LocationCard, ItemCard, SkillCard } from '../../../shared/types/card';

interface CardDisplayProps {
  card: Card;
  compact?: boolean;
}

function CardDisplay({ card, compact = false }: CardDisplayProps) {
  const renderAttributes = () => {
    switch (card.type) {
      case 'character': {
        const charCard = card as CharacterCard;
        return (
          <div style={{ marginTop: '12px' }}>
            {charCard.attributes.fullName && (
              <div style={{ marginBottom: '8px' }}>
                <strong>全名:</strong> {charCard.attributes.fullName}
              </div>
            )}
            {charCard.attributes.age && (
              <div style={{ marginBottom: '8px' }}>
                <strong>年龄:</strong> {charCard.attributes.age}
              </div>
            )}
            {charCard.attributes.gender && (
              <div style={{ marginBottom: '8px' }}>
                <strong>性别:</strong> {charCard.attributes.gender}
              </div>
            )}
            {charCard.attributes.occupation && (
              <div style={{ marginBottom: '8px' }}>
                <strong>职业:</strong> {charCard.attributes.occupation}
              </div>
            )}
            {charCard.attributes.personality && (
              <div style={{ marginBottom: '8px' }}>
                <strong>性格:</strong> {charCard.attributes.personality}
              </div>
            )}
          </div>
        );
      }
      case 'location': {
        const locCard = card as LocationCard;
        return (
          <div style={{ marginTop: '12px' }}>
            {locCard.attributes.locationType && (
              <div style={{ marginBottom: '8px' }}>
                <strong>类型:</strong> {locCard.attributes.locationType}
              </div>
            )}
            {locCard.attributes.geography && (
              <div style={{ marginBottom: '8px' }}>
                <strong>地理位置:</strong> {locCard.attributes.geography}
              </div>
            )}
            {locCard.attributes.climate && (
              <div style={{ marginBottom: '8px' }}>
                <strong>气候:</strong> {locCard.attributes.climate}
              </div>
            )}
          </div>
        );
      }
      case 'item': {
        const itemCard = card as ItemCard;
        return (
          <div style={{ marginTop: '12px' }}>
            {itemCard.attributes.itemType && (
              <div style={{ marginBottom: '8px' }}>
                <strong>类型:</strong> {itemCard.attributes.itemType}
              </div>
            )}
            {itemCard.attributes.rarity && (
              <div style={{ marginBottom: '8px' }}>
                <strong>稀有度:</strong> {itemCard.attributes.rarity}
              </div>
            )}
            {itemCard.attributes.owner && (
              <div style={{ marginBottom: '8px' }}>
                <strong>持有者:</strong> {itemCard.attributes.owner}
              </div>
            )}
          </div>
        );
      }
      case 'skill': {
        const skillCard = card as SkillCard;
        return (
          <div style={{ marginTop: '12px' }}>
            {skillCard.attributes.skillType && (
              <div style={{ marginBottom: '8px' }}>
                <strong>类型:</strong> {skillCard.attributes.skillType}
              </div>
            )}
            {skillCard.attributes.level && (
              <div style={{ marginBottom: '8px' }}>
                <strong>等级:</strong> {skillCard.attributes.level}
              </div>
            )}
            {skillCard.attributes.effects && (
              <div style={{ marginBottom: '8px' }}>
                <strong>效果:</strong> {skillCard.attributes.effects}
              </div>
            )}
          </div>
        );
      }
      default:
        return null;
    }
  };

  const getCardTypeLabel = () => {
    switch (card.type) {
      case 'character':
        return '人物';
      case 'location':
        return '地点';
      case 'item':
        return '物品';
      case 'skill':
        return '技能';
      default:
        return '自定义';
    }
  };

  if (compact) {
    return (
      <div style={{ padding: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <span style={{
            padding: '2px 8px',
            backgroundColor: '#e8e8ed',
            borderRadius: '4px',
            fontSize: '12px',
            color: '#86868b'
          }}>
            {getCardTypeLabel()}
          </span>
          <h3 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>{card.name}</h3>
        </div>
        <p style={{ fontSize: '14px', color: '#1d1d1f', margin: 0, lineHeight: '1.5' }}>
          {card.description}
        </p>
      </div>
    );
  }

  return (
    <div style={{ padding: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
        <span style={{
          padding: '4px 12px',
          backgroundColor: '#007aff',
          color: '#ffffff',
          borderRadius: '6px',
          fontSize: '12px',
          fontWeight: 600
        }}>
          {getCardTypeLabel()}
        </span>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>{card.name}</h2>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <p style={{ fontSize: '14px', color: '#1d1d1f', lineHeight: '1.6', margin: 0 }}>
          {card.description}
        </p>
      </div>

      {card.tags.length > 0 && (
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '16px' }}>
          {card.tags.map((tag) => (
            <span
              key={tag}
              style={{
                padding: '4px 8px',
                backgroundColor: '#f5f5f7',
                borderRadius: '4px',
                fontSize: '12px',
                color: '#1d1d1f'
              }}
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {renderAttributes()}
    </div>
  );
}

export default CardDisplay;
