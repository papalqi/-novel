/**
 * React根组件
 */

import React, { useState } from 'react';
import MainLayout from './components/layout/MainLayout';
import ProjectPicker from './components/project/ProjectPicker';

function App() {
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);

  return (
    <div className="app">
      {currentProjectId ? (
        <MainLayout projectId={currentProjectId} onCloseProject={() => setCurrentProjectId(null)} />
      ) : (
        <ProjectPicker onProjectSelect={setCurrentProjectId} />
      )}
    </div>
  );
}

export default App;
