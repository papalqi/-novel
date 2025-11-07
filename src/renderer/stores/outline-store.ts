/**
 * 大纲状态管理
 */

import { create } from 'zustand';
import type { OutlineNode } from '../../shared/types/outline';

interface OutlineState {
  // 大纲树根节点
  outline: OutlineNode | null;

  // 当前选中的节点
  selectedNode: OutlineNode | null;

  // 展开/折叠状态 (节点ID -> 是否展开)
  expandedNodes: Set<string>;

  // 操作方法
  setOutline: (outline: OutlineNode | null) => void;
  setSelectedNode: (node: OutlineNode | null) => void;
  toggleNodeExpanded: (nodeId: string) => void;
  expandNode: (nodeId: string) => void;
  collapseNode: (nodeId: string) => void;
  expandAll: () => void;
  collapseAll: () => void;

  // 辅助方法
  findNodeById: (nodeId: string) => OutlineNode | null;
  updateNode: (nodeId: string, updates: Partial<OutlineNode>) => void;
  addChild: (parentId: string, child: OutlineNode) => void;
  removeNode: (nodeId: string) => void;
}

/**
 * 在树中查找节点
 */
function findNode(root: OutlineNode | null, nodeId: string): OutlineNode | null {
  if (!root) return null;
  if (root.id === nodeId) return root;

  for (const child of root.children) {
    const found = findNode(child, nodeId);
    if (found) return found;
  }

  return null;
}

/**
 * 递归删除节点
 */
function removeNodeFromTree(root: OutlineNode, nodeId: string): boolean {
  const index = root.children.findIndex((child) => child.id === nodeId);
  if (index !== -1) {
    root.children.splice(index, 1);
    return true;
  }

  for (const child of root.children) {
    if (removeNodeFromTree(child, nodeId)) {
      return true;
    }
  }

  return false;
}

/**
 * 获取所有节点ID
 */
function getAllNodeIds(node: OutlineNode | null): string[] {
  if (!node) return [];

  const ids = [node.id];
  for (const child of node.children) {
    ids.push(...getAllNodeIds(child));
  }

  return ids;
}

/**
 * 创建大纲状态store
 */
export const useOutlineStore = create<OutlineState>((set, get) => ({
  outline: null,
  selectedNode: null,
  expandedNodes: new Set<string>(),

  setOutline: (outline) => set({ outline }),

  setSelectedNode: (node) => set({ selectedNode: node }),

  toggleNodeExpanded: (nodeId) =>
    set((state) => {
      const expanded = new Set(state.expandedNodes);
      if (expanded.has(nodeId)) {
        expanded.delete(nodeId);
      } else {
        expanded.add(nodeId);
      }
      return { expandedNodes: expanded };
    }),

  expandNode: (nodeId) =>
    set((state) => {
      const expanded = new Set(state.expandedNodes);
      expanded.add(nodeId);
      return { expandedNodes: expanded };
    }),

  collapseNode: (nodeId) =>
    set((state) => {
      const expanded = new Set(state.expandedNodes);
      expanded.delete(nodeId);
      return { expandedNodes: expanded };
    }),

  expandAll: () =>
    set((state) => {
      const allIds = getAllNodeIds(state.outline);
      return { expandedNodes: new Set(allIds) };
    }),

  collapseAll: () => set({ expandedNodes: new Set<string>() }),

  findNodeById: (nodeId) => {
    const state = get();
    return findNode(state.outline, nodeId);
  },

  updateNode: (nodeId, updates) =>
    set((state) => {
      if (!state.outline) return state;

      const node = findNode(state.outline, nodeId);
      if (node) {
        Object.assign(node, updates);
      }

      return { outline: { ...state.outline } };
    }),

  addChild: (parentId, child) =>
    set((state) => {
      if (!state.outline) return state;

      const parent = findNode(state.outline, parentId);
      if (parent) {
        parent.children.push(child);
      }

      return { outline: { ...state.outline } };
    }),

  removeNode: (nodeId) =>
    set((state) => {
      if (!state.outline) return state;

      if (state.outline.id === nodeId) {
        return { outline: null, selectedNode: null };
      }

      removeNodeFromTree(state.outline, nodeId);

      // 如果删除的是选中节点，清除选中状态
      const newSelectedNode = state.selectedNode?.id === nodeId ? null : state.selectedNode;

      return {
        outline: { ...state.outline },
        selectedNode: newSelectedNode,
      };
    }),
}));
