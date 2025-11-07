/**
 * 主布局组件
 */

import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import MarkdownEditor from '../editor/MarkdownEditor';
import CardLibrary from '../cards/CardLibrary';
import OutlinePanel from '../outline/OutlinePanel';
import IPCClient from '../../services/ipc-client';
import { PROJECT_OPEN, CHAPTER_READ } from '../../../shared/constants/ipc-channels';
import { useEditorStore } from '../../stores/editor-store';
import { useProjectStore } from '../../stores/project-store';
import { useAutoSave } from '../../hooks/useAutoSave';
import type { NovelProject } from '../../../shared/types/project';

type ViewMode = 'editor' | 'cards' | 'outline';

interface MainLayoutProps {
  projectId: string;
  onCloseProject: () => void;
}

function MainLayout({ projectId, onCloseProject }: MainLayoutProps) {
  const { currentProject, setCurrentProject } = useProjectStore();
  const { currentChapter, setCurrentChapter, setChapters, updateChapterContent } = useEditorStore();
  const { isSaving } = useAutoSave(projectId);
  const [viewMode, setViewMode] = useState<ViewMode>('editor');

  useEffect(() => {
    loadProject();
  }, [projectId]);

  const loadProject = async () => {
    try {
      const result = await IPCClient.invoke<{ project: NovelProject; recentChapters: any[] }>(
        PROJECT_OPEN,
        { projectId }
      );
      setCurrentProject(result.project);
      setChapters(result.project.chapters);
    } catch (error) {
      console.error('加载项目失败', error);
      alert('加载项目失败');
      onCloseProject();
    }
  };

  const handleChapterSelect = async (chapterId: string) => {
    try {
      const result = await IPCClient.invoke<{ chapter: any }>(CHAPTER_READ, {
        chapterId,
        projectId,
      });
      setCurrentChapter(result.chapter);
    } catch (error) {
      console.error('加载章节失败', error);
      alert('加载章节失败');
    }
  };

  const handleContentChange = (content: any) => {
    updateChapterContent(content);
  };

  return (
    <div style={{ display: 'flex', height: '100vh', flexDirection: 'column' }}>
      {/* 标题栏 */}
      <header style={{
        padding: '12px 16px',
        borderBottom: '1px solid #e8e8ed',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#ffffff'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            onClick={onCloseProject}
            style={{
              padding: '8px 16px',
              backgroundColor: '#f5f5f7',
              color: '#1d1d1f',
              borderRadius: '6px',
              fontSize: '14px',
              cursor: 'pointer'
            }}
          >
            ← 返回
          </button>
          <h1 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>
            {currentProject?.name || 'Novel Editor'}
          </h1>

          {/* 视图切换 */}
          <div style={{ display: 'flex', gap: '8px', marginLeft: '16px' }}>
            <button
              onClick={() => setViewMode('editor')}
              style={{
                padding: '6px 12px',
                backgroundColor: viewMode === 'editor' ? '#007aff' : '#f5f5f7',
                color: viewMode === 'editor' ? '#ffffff' : '#1d1d1f',
                borderRadius: '6px',
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              编辑器
            </button>
            <button
              onClick={() => setViewMode('outline')}
              style={{
                padding: '6px 12px',
                backgroundColor: viewMode === 'outline' ? '#007aff' : '#f5f5f7',
                color: viewMode === 'outline' ? '#ffffff' : '#1d1d1f',
                borderRadius: '6px',
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              大纲
            </button>
            <button
              onClick={() => setViewMode('cards')}
              style={{
                padding: '6px 12px',
                backgroundColor: viewMode === 'cards' ? '#007aff' : '#f5f5f7',
                color: viewMode === 'cards' ? '#ffffff' : '#1d1d1f',
                borderRadius: '6px',
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              卡片库
            </button>
          </div>
        </div>
        {isSaving && (
          <span style={{ fontSize: '14px', color: '#86868b' }}>保存中...</span>
        )}
      </header>

      {/* 主内容区 */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {viewMode === 'editor' && (
          <>
            <Sidebar projectId={projectId} onChapterSelect={handleChapterSelect} />
            <main style={{ flex: 1, overflow: 'hidden', backgroundColor: '#ffffff' }}>
              <MarkdownEditor chapter={currentChapter} onContentChange={handleContentChange} />
            </main>
          </>
        )}
        {viewMode === 'outline' && (
          <main style={{ flex: 1, overflow: 'hidden', backgroundColor: '#ffffff' }}>
            <OutlinePanel projectId={projectId} />
          </main>
        )}
        {viewMode === 'cards' && (
          <main style={{ flex: 1, overflow: 'hidden', backgroundColor: '#ffffff' }}>
            <CardLibrary projectId={projectId} />
          </main>
        )}
      </div>
    </div>
  );
}

export default MainLayout;
