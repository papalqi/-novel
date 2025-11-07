/**
 * 大纲编辑器组件
 */

import React, { useState, useEffect } from 'react';
import IPCClient from '../../services/ipc-client';
import { OUTLINE_CREATE, OUTLINE_UPDATE } from '../../../shared/constants/ipc-channels';
import type { OutlineNode, OutlineNodeStatus } from '../../../shared/types/outline';

interface OutlineEditorProps {
  projectId: string;
  node: OutlineNode | null;
  parentId: string | null;
  onSave: () => void;
  onCancel: () => void;
}

function OutlineEditor({ projectId, node, parentId, onSave, onCancel }: OutlineEditorProps) {
  const [title, setTitle] = useState(node?.title || '');
  const [description, setDescription] = useState(node?.description || '');
  const [status, setStatus] = useState<OutlineNodeStatus>(node?.status || 'planned');
  const [icon, setIcon] = useState(node?.metadata.icon || '');
  const [estimatedWordCount, setEstimatedWordCount] = useState(node?.metadata.estimatedWordCount || '');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (node) {
      setTitle(node.title);
      setDescription(node.description || '');
      setStatus(node.status);
      setIcon(node.metadata.icon || '');
      setEstimatedWordCount(node.metadata.estimatedWordCount || '');
    }
  }, [node]);

  const handleSave = async () => {
    if (!title.trim()) {
      alert('请输入节点标题');
      return;
    }

    try {
      setIsSaving(true);

      if (node) {
        // 更新节点
        await IPCClient.invoke(OUTLINE_UPDATE, {
          projectId,
          nodeId: node.id,
          updates: {
            title,
            description: description || undefined,
            status,
            metadata: {
              ...node.metadata,
              icon: icon || undefined,
              estimatedWordCount: estimatedWordCount ? parseInt(estimatedWordCount as string) : undefined,
            },
          },
        });
      } else {
        // 创建节点
        await IPCClient.invoke(OUTLINE_CREATE, {
          projectId,
          parentId,
          title,
          description: description || undefined,
          status,
        });
      }

      onSave();
    } catch (error) {
      console.error('保存大纲节点失败', error);
      alert('保存失败');
    } finally {
      setIsSaving(false);
    }
  };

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
      onClick={onCancel}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          padding: '24px',
          maxWidth: '600px',
          width: '90%',
          maxHeight: '80vh',
          overflow: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '20px', margin: 0 }}>
          {node ? '编辑大纲节点' : '创建大纲节点'}
        </h2>

        {/* 标题 */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
            标题 *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="输入节点标题"
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '14px',
              border: '1px solid #d2d2d7',
              borderRadius: '6px',
            }}
          />
        </div>

        {/* 描述 */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
            描述
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="输入节点描述（可选）"
            rows={3}
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '14px',
              border: '1px solid #d2d2d7',
              borderRadius: '6px',
              resize: 'vertical',
            }}
          />
        </div>

        {/* 状态 */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
            状态
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as OutlineNodeStatus)}
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '14px',
              border: '1px solid #d2d2d7',
              borderRadius: '6px',
            }}
          >
            <option value="planned">计划中</option>
            <option value="in-progress">进行中</option>
            <option value="completed">已完成</option>
          </select>
        </div>

        {/* 图标 */}
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
            图标（emoji）
          </label>
          <input
            type="text"
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            placeholder="如：📖 📝 ✍️"
            maxLength={2}
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '14px',
              border: '1px solid #d2d2d7',
              borderRadius: '6px',
            }}
          />
        </div>

        {/* 预计字数 */}
        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
            预计字数
          </label>
          <input
            type="number"
            value={estimatedWordCount}
            onChange={(e) => setEstimatedWordCount(e.target.value)}
            placeholder="如：5000"
            min="0"
            style={{
              width: '100%',
              padding: '10px',
              fontSize: '14px',
              border: '1px solid #d2d2d7',
              borderRadius: '6px',
            }}
          />
        </div>

        {/* 按钮 */}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            onClick={onCancel}
            disabled={isSaving}
            style={{
              padding: '10px 20px',
              backgroundColor: '#f5f5f7',
              color: '#1d1d1f',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 600,
              cursor: isSaving ? 'not-allowed' : 'pointer',
              opacity: isSaving ? 0.5 : 1,
            }}
          >
            取消
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || !title.trim()}
            style={{
              padding: '10px 20px',
              backgroundColor: '#007aff',
              color: '#ffffff',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: 600,
              cursor: isSaving || !title.trim() ? 'not-allowed' : 'pointer',
              opacity: isSaving || !title.trim() ? 0.5 : 1,
            }}
          >
            {isSaving ? '保存中...' : '保存'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default OutlineEditor;
