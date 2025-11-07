/**
 * 大纲树组件
 */

import React, { useEffect, useState } from 'react';
import OutlineNode from './OutlineNode';
import OutlineEditor from './OutlineEditor';
import IPCClient from '../../services/ipc-client';
import { useOutlineStore } from '../../stores/outline-store';
import { OUTLINE_GET, OUTLINE_DELETE, OUTLINE_CREATE } from '../../../shared/constants/ipc-channels';
import type { OutlineNode as OutlineNodeType, OutlineNodeStatus } from '../../../shared/types/outline';

interface OutlineTreeProps {
  projectId: string;
}

function OutlineTree({ projectId }: OutlineTreeProps) {
  const { outline, setOutline, expandAll, collapseAll } = useOutlineStore();
  const [isLoading, setIsLoading] = useState(false);
  const [editingNode, setEditingNode] = useState<OutlineNodeType | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [creatingParentId, setCreatingParentId] = useState<string | null>(null);

  useEffect(() => {
    loadOutline();
  }, [projectId]);

  const loadOutline = async () => {
    try {
      setIsLoading(true);
      const result = await IPCClient.invoke<{ outline: OutlineNodeType | null }>(OUTLINE_GET, { projectId });
      setOutline(result.outline);
    } catch (error) {
      console.error('加载大纲失败', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateRoot = () => {
    setIsCreating(true);
    setCreatingParentId(null);
    setEditingNode(null);
  };

  const handleAddChild = (parentId: string) => {
    setIsCreating(true);
    setCreatingParentId(parentId);
    setEditingNode(null);
  };

  const handleEdit = (node: OutlineNodeType) => {
    setEditingNode(node);
    setIsCreating(false);
  };

  const handleDelete = async (nodeId: string) => {
    if (!confirm('确定要删除这个大纲节点及其所有子节点吗？')) return;

    try {
      await IPCClient.invoke(OUTLINE_DELETE, { projectId, nodeId });
      await loadOutline();
    } catch (error) {
      console.error('删除大纲节点失败', error);
      alert('删除失败');
    }
  };

  const handleAttachChapter = (nodeId: string) => {
    // TODO: 实现章节挂载UI
    alert('章节挂载功能待实现');
  };

  const handleSave = async () => {
    await loadOutline();
    setEditingNode(null);
    setIsCreating(false);
  };

  const handleCancel = () => {
    setEditingNode(null);
    setIsCreating(false);
  };

  if (isLoading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          color: '#86868b',
        }}
      >
        加载中...
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* 工具栏 */}
      <div
        style={{
          padding: '12px 16px',
          borderBottom: '1px solid #e8e8ed',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#ffffff',
        }}
      >
        <h2 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>大纲</h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={expandAll}
            disabled={!outline}
            style={{
              padding: '6px 12px',
              fontSize: '12px',
              backgroundColor: '#f5f5f7',
              color: '#1d1d1f',
              borderRadius: '6px',
              cursor: outline ? 'pointer' : 'not-allowed',
              opacity: outline ? 1 : 0.5,
            }}
          >
            全部展开
          </button>
          <button
            onClick={collapseAll}
            disabled={!outline}
            style={{
              padding: '6px 12px',
              fontSize: '12px',
              backgroundColor: '#f5f5f7',
              color: '#1d1d1f',
              borderRadius: '6px',
              cursor: outline ? 'pointer' : 'not-allowed',
              opacity: outline ? 1 : 0.5,
            }}
          >
            全部折叠
          </button>
          {!outline && (
            <button
              onClick={handleCreateRoot}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                backgroundColor: '#007aff',
                color: '#ffffff',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              创建根节点
            </button>
          )}
        </div>
      </div>

      {/* 大纲树 */}
      <div style={{ flex: 1, overflow: 'auto', padding: '8px' }}>
        {outline ? (
          <OutlineNode
            node={outline}
            level={0}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onAddChild={handleAddChild}
            onAttachChapter={handleAttachChapter}
          />
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              color: '#86868b',
              gap: '12px',
            }}
          >
            <p>暂无大纲</p>
            <button
              onClick={handleCreateRoot}
              style={{
                padding: '8px 16px',
                fontSize: '14px',
                backgroundColor: '#007aff',
                color: '#ffffff',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              创建大纲
            </button>
          </div>
        )}
      </div>

      {/* 编辑器对话框 */}
      {(isCreating || editingNode) && (
        <OutlineEditor
          projectId={projectId}
          node={editingNode}
          parentId={creatingParentId}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}

export default OutlineTree;
