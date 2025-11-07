/**
 * 项目选择/创建界面
 */

import React, { useState, useEffect } from 'react';
import IPCClient from '../../services/ipc-client';
import { PROJECT_CREATE, PROJECT_LIST } from '../../../shared/constants/ipc-channels';
import type { ProjectMetadata } from '../../../shared/types/project';

interface ProjectPickerProps {
  onProjectSelect: (projectId: string) => void;
}

function ProjectPicker({ onProjectSelect }: ProjectPickerProps) {
  const [projects, setProjects] = useState<ProjectMetadata[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      setLoading(true);
      const result = await IPCClient.invoke<{ projects: ProjectMetadata[] }>(PROJECT_LIST);
      setProjects(result.projects);
    } catch (error) {
      console.error('加载项目列表失败', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return;

    try {
      const result = await IPCClient.invoke<{ project: any }>(PROJECT_CREATE, {
        name: newProjectName.trim(),
      });
      onProjectSelect(result.project.id);
    } catch (error) {
      console.error('创建项目失败', error);
      alert('创建项目失败');
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      backgroundColor: '#f5f5f7'
    }}>
      <div style={{
        maxWidth: '600px',
        width: '100%',
        padding: '32px',
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        boxShadow: '0 10px 15px rgba(0, 0, 0, 0.1)'
      }}>
        <h1 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '24px' }}>Novel Editor</h1>

        {isCreating ? (
          <div>
            <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>创建新项目</h2>
            <input
              type="text"
              placeholder="项目名称"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleCreateProject()}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '16px',
                border: '1px solid #d2d2d7',
                borderRadius: '8px',
                marginBottom: '16px'
              }}
              autoFocus
            />
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={handleCreateProject}
                disabled={!newProjectName.trim()}
                style={{
                  flex: 1,
                  padding: '12px 24px',
                  fontSize: '16px',
                  backgroundColor: '#007aff',
                  color: '#ffffff',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
              >
                创建
              </button>
              <button
                onClick={() => { setIsCreating(false); setNewProjectName(''); }}
                style={{
                  padding: '12px 24px',
                  fontSize: '16px',
                  backgroundColor: '#e8e8ed',
                  color: '#1d1d1f',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
              >
                取消
              </button>
            </div>
          </div>
        ) : (
          <>
            <button
              onClick={() => setIsCreating(true)}
              style={{
                width: '100%',
                padding: '16px',
                fontSize: '16px',
                backgroundColor: '#007aff',
                color: '#ffffff',
                borderRadius: '8px',
                marginBottom: '24px',
                cursor: 'pointer'
              }}
            >
              + 创建新项目
            </button>

            {loading ? (
              <p style={{ textAlign: 'center', color: '#86868b' }}>加载中...</p>
            ) : projects.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#86868b' }}>暂无项目</p>
            ) : (
              <div>
                <h2 style={{ fontSize: '18px', marginBottom: '16px' }}>最近的项目</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {projects.map((project) => (
                    <div
                      key={project.id}
                      onClick={() => onProjectSelect(project.id)}
                      style={{
                        padding: '16px',
                        backgroundColor: '#f5f5f7',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        transition: 'background-color 0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e8e8ed'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#f5f5f7'}
                    >
                      <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '4px' }}>
                        {project.name}
                      </h3>
                      <p style={{ fontSize: '14px', color: '#86868b', margin: 0 }}>
                        {project.chapterCount} 章节 · {project.totalWordCount.toLocaleString()} 字
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default ProjectPicker;
