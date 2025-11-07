/**
 * AI操作Hook
 */

import { useState } from 'react';
import IPCClient from '../services/ipc-client';
import { useAIStore } from '../stores/ai-store';
import { AI_EXPAND, AI_CONDENSE, AI_REWRITE } from '../../shared/constants/ipc-channels';

export function useAIOperation(projectId: string) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { addOperation, updateOperation } = useAIStore();

  const expand = async (text: string, context?: string) => {
    setIsLoading(true);
    setError(null);

    const opId = Date.now().toString();
    addOperation({
      type: 'expand',
      status: 'processing',
      input: text,
    });

    try {
      const result = await IPCClient.invoke<{ content: string; usage?: any }>(AI_EXPAND, {
        projectId,
        text,
        context,
      });

      updateOperation(opId, {
        status: 'completed',
        output: result.content,
        usage: result.usage,
        completedAt: Date.now(),
      });

      return result.content;
    } catch (err) {
      const errorMsg = (err as Error).message;
      setError(errorMsg);
      updateOperation(opId, {
        status: 'failed',
        error: errorMsg,
        completedAt: Date.now(),
      });
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const condense = async (text: string, context?: string) => {
    setIsLoading(true);
    setError(null);

    const opId = Date.now().toString();
    addOperation({
      type: 'condense',
      status: 'processing',
      input: text,
    });

    try {
      const result = await IPCClient.invoke<{ content: string; usage?: any }>(AI_CONDENSE, {
        projectId,
        text,
        context,
      });

      updateOperation(opId, {
        status: 'completed',
        output: result.content,
        usage: result.usage,
        completedAt: Date.now(),
      });

      return result.content;
    } catch (err) {
      const errorMsg = (err as Error).message;
      setError(errorMsg);
      updateOperation(opId, {
        status: 'failed',
        error: errorMsg,
        completedAt: Date.now(),
      });
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const rewrite = async (text: string, context?: string) => {
    setIsLoading(true);
    setError(null);

    const opId = Date.now().toString();
    addOperation({
      type: 'rewrite',
      status: 'processing',
      input: text,
    });

    try {
      const result = await IPCClient.invoke<{ content: string; usage?: any }>(AI_REWRITE, {
        projectId,
        text,
        context,
      });

      updateOperation(opId, {
        status: 'completed',
        output: result.content,
        usage: result.usage,
        completedAt: Date.now(),
      });

      return result.content;
    } catch (err) {
      const errorMsg = (err as Error).message;
      setError(errorMsg);
      updateOperation(opId, {
        status: 'failed',
        error: errorMsg,
        completedAt: Date.now(),
      });
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    expand,
    condense,
    rewrite,
    isLoading,
    error,
  };
}
