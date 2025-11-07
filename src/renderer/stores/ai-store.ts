/**
 * AI操作状态管理
 */

import { create } from 'zustand';

export interface AIOperation {
  id: string;
  type: 'expand' | 'condense' | 'rewrite' | 'generate' | 'check';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  input: string;
  output?: string;
  error?: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  createdAt: number;
  completedAt?: number;
}

interface AIState {
  operations: AIOperation[];
  currentOperation: AIOperation | null;
  isProcessing: boolean;

  addOperation: (operation: Omit<AIOperation, 'id' | 'createdAt'>) => void;
  updateOperation: (id: string, updates: Partial<AIOperation>) => void;
  setCurrentOperation: (operation: AIOperation | null) => void;
  clearOperations: () => void;
}

export const useAIStore = create<AIState>((set) => ({
  operations: [],
  currentOperation: null,
  isProcessing: false,

  addOperation: (operation) =>
    set((state) => ({
      operations: [
        ...state.operations,
        {
          ...operation,
          id: Date.now().toString(),
          createdAt: Date.now(),
        },
      ],
    })),

  updateOperation: (id, updates) =>
    set((state) => ({
      operations: state.operations.map((op) => (op.id === id ? { ...op, ...updates } : op)),
      currentOperation:
        state.currentOperation?.id === id ? { ...state.currentOperation, ...updates } : state.currentOperation,
      isProcessing: updates.status === 'processing' || state.isProcessing,
    })),

  setCurrentOperation: (operation) =>
    set({
      currentOperation: operation,
      isProcessing: operation?.status === 'processing',
    }),

  clearOperations: () =>
    set({
      operations: [],
      currentOperation: null,
      isProcessing: false,
    }),
}));
