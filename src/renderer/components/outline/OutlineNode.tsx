/**
 * 大纲节点组件
 * 递归渲染树形结构
 */

import React from 'react';
import type { OutlineNode as OutlineNodeType } from '../../../shared/types/outline';
import { useOutlineStore } from '../../stores/outline-store';

interface OutlineNodeProps {
  node: OutlineNodeType;
  level: number;
  onEdit: (node: OutlineNodeType) => void;
  onDelete: (nodeId: string) => void;
  onAddChild: (parentId: string) => void;
  onAttachChapter: (nodeId: string) => void;
}

function OutlineNode({ node, level, onEdit, onDelete, onAddChild, onAttachChapter }: OutlineNodeProps) {
  const { selectedNode, setSelectedNode, expandedNodes, toggleNodeExpanded } = useOutlineStore();

  const isExpanded = expandedNodes.has(node.id);
  const isSelected = selectedNode?.id === node.id;
  const hasChildren = node.children.length > 0;

  const handleToggle = () => {
    if (hasChildren) {
      toggleNodeExpanded(node.id);
    }
  };

  const handleSelect = () => {
    setSelectedNode(node);
  };

  const getStatusColor = () => {
    switch (node.status) {
      case 'completed':
        return '#34c759'; // 绿色
      case 'in-progress':
        return '#007aff'; // 蓝色
      case 'planned':
      default:
        return '#8e8e93'; // 灰色
    }
  };

  const getStatusLabel = () => {
    switch (node.status) {
      case 'completed':
        return '已完成';
      case 'in-progress':
        return '进行中';
      case 'planned':
      default:
        return '计划中';
    }
  };

  return (
    <div style={{ marginLeft: `${level * 20}px` }}>
      {/* 节点内容 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '8px 12px',
          backgroundColor: isSelected ? '#e8f4ff' : 'transparent',
          borderLeft: isSelected ? '3px solid #007aff' : '3px solid transparent',
          cursor: 'pointer',
          transition: 'background-color 0.2s ease',
        }}
        onClick={handleSelect}
      >
        {/* 展开/折叠按钮 */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            handleToggle();
          }}
          style={{
            width: '20px',
            height: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: '8px',
            cursor: hasChildren ? 'pointer' : 'default',
            color: hasChildren ? '#1d1d1f' : 'transparent',
            fontSize: '12px',
            fontWeight: 'bold',
          }}
        >
          {hasChildren ? (isExpanded ? '▼' : '▶') : '•'}
        </div>

        {/* 节点图标 */}
        {node.metadata.icon && (
          <span style={{ marginRight: '8px', fontSize: '16px' }}>{node.metadata.icon}</span>
        )}

        {/* 节点标题 */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '14px', fontWeight: 500 }}>{node.title}</span>

          {/* 状态标签 */}
          <span
            style={{
              fontSize: '11px',
              color: getStatusColor(),
              backgroundColor: `${getStatusColor()}20`,
              padding: '2px 6px',
              borderRadius: '4px',
            }}
          >
            {getStatusLabel()}
          </span>

          {/* 章节数量 */}
          {node.attachedChapterIds.length > 0 && (
            <span
              style={{
                fontSize: '11px',
                color: '#86868b',
                backgroundColor: '#f5f5f7',
                padding: '2px 6px',
                borderRadius: '4px',
              }}
            >
              {node.attachedChapterIds.length} 章
            </span>
          )}
        </div>

        {/* 操作按钮 */}
        {isSelected && (
          <div style={{ display: 'flex', gap: '4px' }} onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => onEdit(node)}
              style={{
                padding: '4px 8px',
                fontSize: '12px',
                backgroundColor: '#f5f5f7',
                color: '#1d1d1f',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
              title="编辑"
            >
              编辑
            </button>
            <button
              onClick={() => onAddChild(node.id)}
              style={{
                padding: '4px 8px',
                fontSize: '12px',
                backgroundColor: '#f5f5f7',
                color: '#1d1d1f',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
              title="添加子节点"
            >
              +子
            </button>
            <button
              onClick={() => onAttachChapter(node.id)}
              style={{
                padding: '4px 8px',
                fontSize: '12px',
                backgroundColor: '#f5f5f7',
                color: '#1d1d1f',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
              title="挂载章节"
            >
              挂载
            </button>
            <button
              onClick={() => onDelete(node.id)}
              style={{
                padding: '4px 8px',
                fontSize: '12px',
                backgroundColor: '#ff3b30',
                color: '#ffffff',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
              title="删除"
            >
              删除
            </button>
          </div>
        )}
      </div>

      {/* 描述 */}
      {isSelected && node.description && (
        <div
          style={{
            marginLeft: '28px',
            marginTop: '4px',
            marginBottom: '8px',
            fontSize: '12px',
            color: '#86868b',
            lineHeight: '1.4',
          }}
        >
          {node.description}
        </div>
      )}

      {/* 子节点 */}
      {isExpanded &&
        hasChildren &&
        node.children.map((child) => (
          <OutlineNode
            key={child.id}
            node={child}
            level={level + 1}
            onEdit={onEdit}
            onDelete={onDelete}
            onAddChild={onAddChild}
            onAttachChapter={onAttachChapter}
          />
        ))}
    </div>
  );
}

export default OutlineNode;
