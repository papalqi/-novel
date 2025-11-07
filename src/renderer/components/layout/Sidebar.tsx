/**
 * 章节列表侧边栏
 */

import React, { useEffect, useState } from 'react';
import IPCClient from '../../services/ipc-client';
import { CHAPTER_CREATE } from '../../../shared/constants/ipc-channels';
import { useEditorStore } from '../../stores/editor-store';

interface SidebarProps {
  projectId: string;
  onChapterSelect: (chapterId: string) => void;
}

function Sidebar({ projectId, onChapterSelect }: SidebarProps) {
  const { chapters, currentChapter, setChapters } = useEditorStore();
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  const handleCreateChapter = async () => {
    if (!newTitle.trim()) return;

    try {
      const result = await IPCClient.invoke(CHAPTER_CREATE, {
        projectId,
        title: newTitle.trim(),
        order: chapters.length,
      });

      setChapters([...chapters, result.chapter]);
      setIsCreating(false);
      setNewTitle('');
      onChapterSelect(result.chapter.id);
    } catch (error) {
      console.error('创建章节失败', error);
      alert('创建章节失败');
    }
  };

  return (
    <aside style={{
      width: '250px',
      borderRight: '1px solid #e8e8ed',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#f5f5f7'
    }}>
      <div style={{ padding: '16px', borderBottom: '1px solid #e8e8ed' }}>
        <button
          onClick={() => setIsCreating(true)}
          style={{
            width: '100%',
            padding: '10px',
            backgroundColor: '#007aff',
            color: '#ffffff',
            borderRadius: '6px',
            fontSize: '14px',
            cursor: 'pointer'
          }}
        >
          + 新建章节
        </button>
      </div>

      {isCreating && (
        <div style={{ padding: '12px', borderBottom: '1px solid #e8e8ed', backgroundColor: '#ffffff' }}>
          <input
            type="text"
            placeholder="章节标题"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleCreateChapter()}
            style={{
              width: '100%',
              padding: '8px',
              fontSize: '14px',
              border: '1px solid #d2d2d7',
              borderRadius: '4px',
              marginBottom: '8px'
            }}
            autoFocus
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={handleCreateChapter}
              style={{
                flex: 1,
                padding: '6px',
                backgroundColor: '#007aff',
                color: '#ffffff',
                borderRadius: '4px',
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              创建
            </button>
            <button
              onClick={() => { setIsCreating(false); setNewTitle(''); }}
              style={{
                padding: '6px 12px',
                backgroundColor: '#e8e8ed',
                color: '#1d1d1f',
                borderRadius: '4px',
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              取消
            </button>
          </div>
        </div>
      )}

      <div style={{ flex: 1, overflow: 'auto', padding: '8px' }}>
        {chapters.length === 0 ? (
          <p style={{ padding: '16px', textAlign: 'center', color: '#86868b', fontSize: '14px' }}>
            暂无章节
          </p>
        ) : (
          chapters.map((chapter, index) => (
            <div
              key={chapter.id}
              onClick={() => onChapterSelect(chapter.id)}
              style={{
                padding: '12px',
                marginBottom: '4px',
                backgroundColor: currentChapter?.id === chapter.id ? '#ffffff' : 'transparent',
                borderRadius: '6px',
                cursor: 'pointer',
                transition: 'background-color 0.2s'
              }}
              onMouseEnter={(e) => {
                if (currentChapter?.id !== chapter.id) {
                  e.currentTarget.style.backgroundColor = '#ffffff';
                }
              }}
              onMouseLeave={(e) => {
                if (currentChapter?.id !== chapter.id) {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }
              }}
            >
              <div style={{ fontSize: '12px', color: '#86868b', marginBottom: '4px' }}>
                第 {index + 1} 章
              </div>
              <div style={{ fontSize: '14px', fontWeight: 500, color: '#1d1d1f' }}>
                {chapter.title}
              </div>
              <div style={{ fontSize: '12px', color: '#86868b', marginTop: '4px' }}>
                {chapter.wordCount.toLocaleString()} 字
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
