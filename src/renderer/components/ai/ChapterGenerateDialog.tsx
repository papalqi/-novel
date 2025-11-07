/**
 * AI章节生成对话框
 */

import React, { useState } from 'react';
import { useProjectStore } from '../../stores/project-store';
import { useCardStore } from '../../stores/card-store';
import { useOutlineStore } from '../../stores/outline-store';
import IPCClient from '../../services/ipc-client';
import { AI_GENERATE_CHAPTER } from '../../../shared/constants/ipc-channels';
import type { Card, OutlineNode } from '../../../shared/types/models';

interface ChapterGenerateDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerated: (content: string) => void;
}

export function ChapterGenerateDialog({ isOpen, onClose, onGenerated }: ChapterGenerateDialogProps) {
  const { currentProject } = useProjectStore();
  const { cards } = useCardStore();
  const { outline } = useOutlineStore();

  const [brief, setBrief] = useState('');
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [selectedOutlineNodeId, setSelectedOutlineNodeId] = useState<string | undefined>();
  const [tone, setTone] = useState('');
  const [pov, setPov] = useState('');
  const [length, setLength] = useState<'short' | 'medium' | 'long'>('medium');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!currentProject) {
      setError('未选择项目');
      return;
    }

    if (!brief.trim()) {
      setError('请输入创作思路');
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const result = await IPCClient.invoke<{ content: string; usage?: any }>(AI_GENERATE_CHAPTER, {
        projectId: currentProject.id,
        brief,
        cardIds: selectedCardIds.length > 0 ? selectedCardIds : undefined,
        outlineNodeId: selectedOutlineNodeId,
        style: {
          tone: tone || undefined,
          pov: pov || undefined,
          length,
        },
      });

      onGenerated(result.content);
      onClose();
      // 重置表单
      setBrief('');
      setSelectedCardIds([]);
      setSelectedOutlineNodeId(undefined);
      setTone('');
      setPov('');
      setLength('medium');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleCard = (cardId: string) => {
    setSelectedCardIds((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    );
  };

  const flattenOutlineNodes = (node: OutlineNode | null): OutlineNode[] => {
    if (!node) return [];
    const result: OutlineNode[] = [node];
    for (const child of node.children || []) {
      result.push(...flattenOutlineNodes(child));
    }
    return result;
  };

  const allOutlineNodes = outline ? flattenOutlineNodes(outline) : [];

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '8px',
          padding: '24px',
          maxWidth: '800px',
          width: '90%',
          maxHeight: '90vh',
          overflow: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ marginTop: 0 }}>AI生成章节</h2>

        {error && (
          <div style={{ padding: '12px', backgroundColor: '#fee', color: '#c00', borderRadius: '4px', marginBottom: '16px' }}>
            {error}
          </div>
        )}

        {/* 创作思路 */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px' }}>
            创作思路 *
          </label>
          <textarea
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder="描述这个章节的主要情节、冲突和目标..."
            style={{
              width: '100%',
              minHeight: '120px',
              padding: '8px',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontFamily: 'inherit',
            }}
            disabled={isGenerating}
          />
        </div>

        {/* 关联卡片 */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px' }}>
            关联卡片（可选）
          </label>
          <div
            style={{
              border: '1px solid #ccc',
              borderRadius: '4px',
              padding: '12px',
              maxHeight: '200px',
              overflow: 'auto',
            }}
          >
            {cards.length === 0 ? (
              <div style={{ color: '#888' }}>暂无卡片</div>
            ) : (
              cards.map((card) => (
                <div key={card.id} style={{ marginBottom: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedCardIds.includes(card.id)}
                      onChange={() => toggleCard(card.id)}
                      disabled={isGenerating}
                      style={{ marginRight: '8px' }}
                    />
                    <span>
                      {card.name} ({card.type})
                    </span>
                  </label>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 大纲节点 */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px' }}>
            大纲节点（可选）
          </label>
          <select
            value={selectedOutlineNodeId || ''}
            onChange={(e) => setSelectedOutlineNodeId(e.target.value || undefined)}
            disabled={isGenerating}
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ccc',
              borderRadius: '4px',
            }}
          >
            <option value="">-- 无 --</option>
            {allOutlineNodes.map((node) => (
              <option key={node.id} value={node.id}>
                {node.title}
              </option>
            ))}
          </select>
        </div>

        {/* 写作风格 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '20px' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px' }}>
              语气风格（可选）
            </label>
            <input
              type="text"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              placeholder="如：幽默、严肃、温馨"
              disabled={isGenerating}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px' }}>
              叙述视角（可选）
            </label>
            <input
              type="text"
              value={pov}
              onChange={(e) => setPov(e.target.value)}
              placeholder="如：第一人称、第三人称"
              disabled={isGenerating}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '8px' }}>
              目标长度
            </label>
            <select
              value={length}
              onChange={(e) => setLength(e.target.value as 'short' | 'medium' | 'long')}
              disabled={isGenerating}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #ccc',
                borderRadius: '4px',
              }}
            >
              <option value="short">短 (800-1500字)</option>
              <option value="medium">中 (1500-3000字)</option>
              <option value="long">长 (3000-5000字)</option>
            </select>
          </div>
        </div>

        {/* 操作按钮 */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
          <button
            onClick={onClose}
            disabled={isGenerating}
            style={{
              padding: '8px 16px',
              border: '1px solid #ccc',
              borderRadius: '4px',
              backgroundColor: 'white',
              cursor: isGenerating ? 'not-allowed' : 'pointer',
            }}
          >
            取消
          </button>
          <button
            onClick={handleGenerate}
            disabled={isGenerating || !brief.trim()}
            style={{
              padding: '8px 16px',
              border: 'none',
              borderRadius: '4px',
              backgroundColor: isGenerating || !brief.trim() ? '#ccc' : '#007bff',
              color: 'white',
              cursor: isGenerating || !brief.trim() ? 'not-allowed' : 'pointer',
            }}
          >
            {isGenerating ? '生成中...' : '生成章节'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ChapterGenerateDialog;
