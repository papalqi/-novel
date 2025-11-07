/**
 * 大纲面板组件
 */

import React from 'react';
import OutlineTree from './OutlineTree';

interface OutlinePanelProps {
  projectId: string;
}

function OutlinePanel({ projectId }: OutlinePanelProps) {
  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', backgroundColor: '#f5f5f7' }}>
      <OutlineTree projectId={projectId} />
    </div>
  );
}

export default OutlinePanel;
