/**
 * Markdown编辑器容器组件
 */

import React, { useState, useEffect } from 'react';
import ProseMirrorEditor from './ProseMirrorEditor';
import WordCount from './WordCount';
import type { Chapter } from '../../../shared/types/chapter';

interface MarkdownEditorProps {
  chapter: Chapter | null;
  onContentChange: (content: any) => void;
}

function MarkdownEditor({ chapter, onContentChange }: MarkdownEditorProps) {
  const [localContent, setLocalContent] = useState(chapter?.content || { type: 'doc', content: [] });

  useEffect(() => {
    if (chapter) {
      setLocalContent(chapter.content);
    }
  }, [chapter?.id]);

  const handleChange = (content: any) => {
    setLocalContent(content);
    onContentChange(content);
  };

  if (!chapter) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#86868b' }}>
        <p>请选择或创建一个章节开始写作</p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* 工具栏 */}
      <div style={{
        padding: '12px 16px',
        borderBottom: '1px solid #e8e8ed',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>{chapter.title}</h2>
        <WordCount wordCount={chapter.wordCount} />
      </div>

      {/* 编辑器 */}
      <div style={{ flex: 1, overflow: 'auto', backgroundColor: '#ffffff' }}>
        <ProseMirrorEditor
          content={localContent}
          onChange={handleChange}
          editable={true}
        />
      </div>
    </div>
  );
}

export default MarkdownEditor;
