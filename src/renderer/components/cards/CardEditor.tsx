/**
 * 卡片编辑器
 */

import React, { useState, useEffect } from 'react';
import IPCClient from '../../services/ipc-client';
import { CARD_CREATE, CARD_UPDATE } from '../../../shared/constants/ipc-channels';
import { useCardStore } from '../../stores/card-store';
import type { Card, CardType } from '../../../shared/types/card';

interface CardEditorProps {
  projectId: string;
  card: Card | null;
  onSave: () => void;
  onCancel: () => void;
}

function CardEditor({ projectId, card, onSave, onCancel }: CardEditorProps) {
  const { addCard, updateCard } = useCardStore();
  const [cardType, setCardType] = useState<CardType>(card?.type || 'character');
  const [name, setName] = useState(card?.name || '');
  const [description, setDescription] = useState(card?.description || '');
  const [tags, setTags] = useState(card?.tags.join(', ') || '');
  const [attributes, setAttributes] = useState<Record<string, any>>(card?.attributes || {});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (card) {
      setCardType(card.type);
      setName(card.name);
      setDescription(card.description);
      setTags(card.tags.join(', '));
      setAttributes(card.attributes);
    }
  }, [card]);

  const handleSave = async () => {
    if (!name.trim()) {
      alert('请输入卡片名称');
      return;
    }

    try {
      setIsSaving(true);
      const tagsArray = tags.split(',').map((t) => t.trim()).filter((t) => t);

      if (card) {
        // 更新
        const result = await IPCClient.invoke<{ card: Card }>(CARD_UPDATE, {
          cardId: card.id,
          projectId,
          updates: {
            name,
            description,
            tags: tagsArray,
            attributes,
          },
        });
        updateCard(result.card);
      } else {
        // 创建
        const result = await IPCClient.invoke<{ card: Card }>(CARD_CREATE, {
          projectId,
          type: cardType,
          name,
          description,
          tags: tagsArray,
          attributes,
        });
        addCard(result.card);
      }

      onSave();
    } catch (error) {
      console.error('保存卡片失败', error);
      alert('保存失败');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAttributeChange = (key: string, value: any) => {
    setAttributes({ ...attributes, [key]: value });
  };

  const renderAttributeFields = () => {
    switch (cardType) {
      case 'character':
        return (
          <>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                全名
              </label>
              <input
                type="text"
                value={attributes.fullName || ''}
                onChange={(e) => handleAttributeChange('fullName', e.target.value)}
                style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                  年龄
                </label>
                <input
                  type="number"
                  value={attributes.age || ''}
                  onChange={(e) => handleAttributeChange('age', parseInt(e.target.value) || '')}
                  style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                  性别
                </label>
                <input
                  type="text"
                  value={attributes.gender || ''}
                  onChange={(e) => handleAttributeChange('gender', e.target.value)}
                  style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
                />
              </div>
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                职业
              </label>
              <input
                type="text"
                value={attributes.occupation || ''}
                onChange={(e) => handleAttributeChange('occupation', e.target.value)}
                style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                性格
              </label>
              <textarea
                value={attributes.personality || ''}
                onChange={(e) => handleAttributeChange('personality', e.target.value)}
                rows={3}
                style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px', resize: 'vertical' }}
              />
            </div>
          </>
        );
      case 'location':
        return (
          <>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                地点类型
              </label>
              <input
                type="text"
                value={attributes.locationType || ''}
                onChange={(e) => handleAttributeChange('locationType', e.target.value)}
                placeholder="如：城市、建筑、自然景观"
                style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                地理位置
              </label>
              <input
                type="text"
                value={attributes.geography || ''}
                onChange={(e) => handleAttributeChange('geography', e.target.value)}
                style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                气候
              </label>
              <input
                type="text"
                value={attributes.climate || ''}
                onChange={(e) => handleAttributeChange('climate', e.target.value)}
                style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
              />
            </div>
          </>
        );
      case 'item':
        return (
          <>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                物品类型
              </label>
              <input
                type="text"
                value={attributes.itemType || ''}
                onChange={(e) => handleAttributeChange('itemType', e.target.value)}
                style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                稀有度
              </label>
              <input
                type="text"
                value={attributes.rarity || ''}
                onChange={(e) => handleAttributeChange('rarity', e.target.value)}
                placeholder="如：普通、稀有、传说"
                style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                持有者
              </label>
              <input
                type="text"
                value={attributes.owner || ''}
                onChange={(e) => handleAttributeChange('owner', e.target.value)}
                style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
              />
            </div>
          </>
        );
      case 'skill':
        return (
          <>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                技能类型
              </label>
              <input
                type="text"
                value={attributes.skillType || ''}
                onChange={(e) => handleAttributeChange('skillType', e.target.value)}
                style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                等级
              </label>
              <input
                type="text"
                value={attributes.level || ''}
                onChange={(e) => handleAttributeChange('level', e.target.value)}
                style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                效果
              </label>
              <textarea
                value={attributes.effects || ''}
                onChange={(e) => handleAttributeChange('effects', e.target.value)}
                rows={3}
                style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px', resize: 'vertical' }}
              />
            </div>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <div style={{ padding: '24px', maxWidth: '700px', margin: '0 auto' }}>
      <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '24px' }}>
        {card ? '编辑卡片' : '新建卡片'}
      </h2>

      {!card && (
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
            卡片类型
          </label>
          <select
            value={cardType}
            onChange={(e) => setCardType(e.target.value as CardType)}
            style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
          >
            <option value="character">人物卡</option>
            <option value="location">地点卡</option>
            <option value="item">物品卡</option>
            <option value="skill">技能卡</option>
          </select>
        </div>
      )}

      <div style={{ marginBottom: '24px' }}>
        <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
          名称 *
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="输入卡片名称"
          style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
        />
      </div>

      <div style={{ marginBottom: '24px' }}>
        <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
          描述 *
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="输入卡片描述"
          rows={4}
          style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px', resize: 'vertical' }}
        />
      </div>

      <div style={{ marginBottom: '24px' }}>
        <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
          标签
        </label>
        <input
          type="text"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="用逗号分隔，如：主角, 正派, 强大"
          style={{ width: '100%', padding: '10px', fontSize: '14px', border: '1px solid #d2d2d7', borderRadius: '6px' }}
        />
      </div>

      <div style={{ borderTop: '1px solid #e8e8ed', paddingTop: '24px', marginBottom: '24px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>属性</h3>
        {renderAttributeFields()}
      </div>

      <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
        <button
          onClick={onCancel}
          disabled={isSaving}
          style={{
            padding: '12px 24px',
            backgroundColor: '#f5f5f7',
            color: '#1d1d1f',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: isSaving ? 'not-allowed' : 'pointer',
            opacity: isSaving ? 0.5 : 1
          }}
        >
          取消
        </button>
        <button
          onClick={handleSave}
          disabled={isSaving || !name.trim()}
          style={{
            padding: '12px 24px',
            backgroundColor: '#007aff',
            color: '#ffffff',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: (isSaving || !name.trim()) ? 'not-allowed' : 'pointer',
            opacity: (isSaving || !name.trim()) ? 0.5 : 1
          }}
        >
          {isSaving ? '保存中...' : '保存'}
        </button>
      </div>
    </div>
  );
}

export default CardEditor;
