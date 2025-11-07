/**
 * ProseMirror编辑器组件
 */

import React, { useEffect, useRef } from 'react';
import { EditorState } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { history, undo, redo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { baseKeymap } from 'prosemirror-commands';
import markdownSchema from './markdown-schema';

interface ProseMirrorEditorProps {
  content: any;
  onChange: (content: any) => void;
  editable?: boolean;
}

function ProseMirrorEditor({ content, onChange, editable = true }: ProseMirrorEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  useEffect(() => {
    if (!editorRef.current) return;

    // 创建编辑器状态
    const state = EditorState.create({
      doc: content ? markdownSchema.nodeFromJSON(content) : undefined,
      plugins: [
        history(),
        keymap({ 'Mod-z': undo, 'Mod-y': redo, 'Mod-Shift-z': redo }),
        keymap(baseKeymap),
      ],
    });

    // 创建编辑器视图
    const view = new EditorView(editorRef.current, {
      state,
      editable: () => editable,
      dispatchTransaction: (transaction) => {
        const newState = view.state.apply(transaction);
        view.updateState(newState);

        // 如果文档发生变化，触发onChange
        if (transaction.docChanged) {
          onChange(newState.doc.toJSON());
        }
      },
    });

    viewRef.current = view;

    return () => {
      view.destroy();
    };
  }, []);

  // 更新内容
  useEffect(() => {
    if (viewRef.current && content) {
      const currentDoc = viewRef.current.state.doc.toJSON();
      if (JSON.stringify(currentDoc) !== JSON.stringify(content)) {
        const newState = EditorState.create({
          doc: markdownSchema.nodeFromJSON(content),
          plugins: viewRef.current.state.plugins,
        });
        viewRef.current.updateState(newState);
      }
    }
  }, [content]);

  return (
    <div
      ref={editorRef}
      style={{
        minHeight: '400px',
        padding: '16px',
        fontSize: '16px',
        lineHeight: '1.6',
        outline: 'none',
      }}
    />
  );
}

export default ProseMirrorEditor;
