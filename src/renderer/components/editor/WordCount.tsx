/**
 * 字数统计组件
 */

import React from 'react';

interface WordCountProps {
  wordCount: number;
}

function WordCount({ wordCount }: WordCountProps) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '6px 12px',
      backgroundColor: '#f5f5f7',
      borderRadius: '6px',
      fontSize: '14px',
      color: '#86868b'
    }}>
      <span style={{ fontSize: '12px' }}>字数</span>
      <span style={{ fontWeight: 600, color: '#1d1d1f' }}>
        {wordCount.toLocaleString()}
      </span>
    </div>
  );
}

export default WordCount;
