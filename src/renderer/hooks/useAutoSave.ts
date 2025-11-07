/**
 * 自动保存Hook
 * 2秒防抖、失败重试
 */

import { useEffect, useRef, useCallback } from 'react';
import IPCClient from '../services/ipc-client';
import { CHAPTER_UPDATE } from '../../shared/constants/ipc-channels';
import { useEditorStore } from '../stores/editor-store';

const AUTO_SAVE_DELAY = 2000; // 2秒
const MAX_RETRIES = 3;

export function useAutoSave(projectId: string | null) {
  const { currentChapter, isDirty, setSaving, setDirty } = useEditorStore();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const retryCountRef = useRef(0);

  const saveChapter = useCallback(async () => {
    if (!currentChapter || !projectId || !isDirty) return;

    try {
      setSaving(true);
      await IPCClient.invoke(CHAPTER_UPDATE, {
        chapterId: currentChapter.id,
        projectId,
        updates: {
          content: currentChapter.content,
        },
      });
      setDirty(false);
      retryCountRef.current = 0;
      console.log('自动保存成功', currentChapter.id);
    } catch (error) {
      console.error('自动保存失败', error);
      retryCountRef.current += 1;

      // 重试
      if (retryCountRef.current < MAX_RETRIES) {
        timeoutRef.current = setTimeout(saveChapter, AUTO_SAVE_DELAY);
      }
    } finally {
      setSaving(false);
    }
  }, [currentChapter, projectId, isDirty, setSaving, setDirty]);

  useEffect(() => {
    if (isDirty && currentChapter && projectId) {
      // 清除之前的定时器
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // 设置新的定时器
      timeoutRef.current = setTimeout(saveChapter, AUTO_SAVE_DELAY);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [isDirty, currentChapter, projectId, saveChapter]);

  return { isSaving: useEditorStore((state) => state.isSaving) };
}
