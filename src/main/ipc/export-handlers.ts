/**
 * 导出功能IPC处理器
 */

import { ipcMain, dialog } from 'electron';
import * as fs from 'fs/promises';
import * as path from 'path';
import FileService from '../services/storage/file-service';
import LoggerService from '../services/logger/winston-logger';
import { createSuccessResponse, createErrorResponse } from '../../shared/types/ipc';
import {
  EXPORT_MARKDOWN,
  EXPORT_TEXT,
  EXPORT_PROJECT,
} from '../../shared/constants/ipc-channels';

/**
 * 注册导出功能IPC处理器
 */
export function registerExportHandlers() {
  // 导出为Markdown
  ipcMain.handle(
    EXPORT_MARKDOWN,
    async (
      _event,
      req: {
        projectId: string;
        chapterIds?: string[];
        includeMetadata?: boolean;
      }
    ) => {
      try {
        LoggerService.info('导出Markdown', { chapterIds: req.chapterIds });

        // 加载项目
        const project = await FileService.loadProject(req.projectId);

        // 确定要导出的章节
        const chapterIdsToExport = req.chapterIds || project.chapters.map((c) => c.id);

        // 加载章节内容
        const chaptersContent: string[] = [];

        for (const chapterId of chapterIdsToExport) {
          try {
            const chapter = await FileService.loadChapter(req.projectId, chapterId);

            let chapterText = '';

            // 添加章节标题
            chapterText += `# ${chapter.title}\n\n`;

            // 添加元数据（如果需要）
            if (req.includeMetadata) {
              chapterText += `> 字数: ${chapter.wordCount || 0}\n`;
              chapterText += `> 创建时间: ${new Date(chapter.createdAt).toLocaleDateString()}\n`;
              chapterText += `> 更新时间: ${new Date(chapter.updatedAt).toLocaleDateString()}\n\n`;
            }

            // 添加内容
            chapterText += chapter.content;

            chaptersContent.push(chapterText);
          } catch (error) {
            LoggerService.warn(`无法加载章节 ${chapterId}`, error);
          }
        }

        // 合并所有章节
        const markdown = chaptersContent.join('\n\n---\n\n');

        // 显示保存对话框
        const result = await dialog.showSaveDialog({
          title: '导出Markdown',
          defaultPath: `${project.name}.md`,
          filters: [{ name: 'Markdown文件', extensions: ['md'] }],
        });

        if (result.canceled || !result.filePath) {
          return createErrorResponse('EXPORT_CANCELLED', '导出已取消');
        }

        // 保存文件
        await fs.writeFile(result.filePath, markdown, 'utf-8');

        LoggerService.info('Markdown导出成功', { filePath: result.filePath });

        return createSuccessResponse({
          filePath: result.filePath,
          chapterCount: chaptersContent.length,
        });
      } catch (error) {
        LoggerService.error('Markdown导出失败', error);
        return createErrorResponse('EXPORT_MARKDOWN_FAILED', 'Markdown导出失败', error);
      }
    }
  );

  // 导出为纯文本
  ipcMain.handle(
    EXPORT_TEXT,
    async (
      _event,
      req: {
        projectId: string;
        chapterIds?: string[];
        includeTitle?: boolean;
      }
    ) => {
      try {
        LoggerService.info('导出纯文本', { chapterIds: req.chapterIds });

        // 加载项目
        const project = await FileService.loadProject(req.projectId);

        // 确定要导出的章节
        const chapterIdsToExport = req.chapterIds || project.chapters.map((c) => c.id);

        // 加载章节内容
        const chaptersContent: string[] = [];

        for (const chapterId of chapterIdsToExport) {
          try {
            const chapter = await FileService.loadChapter(req.projectId, chapterId);

            let chapterText = '';

            // 添加章节标题（如果需要）
            if (req.includeTitle !== false) {
              chapterText += `${chapter.title}\n\n`;
            }

            // 移除Markdown格式，只保留纯文本
            const plainText = stripMarkdown(chapter.content);
            chapterText += plainText;

            chaptersContent.push(chapterText);
          } catch (error) {
            LoggerService.warn(`无法加载章节 ${chapterId}`, error);
          }
        }

        // 合并所有章节
        const text = chaptersContent.join('\n\n\n');

        // 显示保存对话框
        const result = await dialog.showSaveDialog({
          title: '导出纯文本',
          defaultPath: `${project.name}.txt`,
          filters: [{ name: '文本文件', extensions: ['txt'] }],
        });

        if (result.canceled || !result.filePath) {
          return createErrorResponse('EXPORT_CANCELLED', '导出已取消');
        }

        // 保存文件
        await fs.writeFile(result.filePath, text, 'utf-8');

        LoggerService.info('纯文本导出成功', { filePath: result.filePath });

        return createSuccessResponse({
          filePath: result.filePath,
          chapterCount: chaptersContent.length,
        });
      } catch (error) {
        LoggerService.error('纯文本导出失败', error);
        return createErrorResponse('EXPORT_TEXT_FAILED', '纯文本导出失败', error);
      }
    }
  );

  LoggerService.info('导出功能IPC处理器注册成功');
}

/**
 * 移除Markdown格式标记
 */
function stripMarkdown(markdown: string): string {
  return (
    markdown
      // 移除标题标记
      .replace(/^#{1,6}\s+/gm, '')
      // 移除粗体和斜体
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/_([^_]+)_/g, '$1')
      // 移除卡片链接标记，保留名称
      .replace(/\[\[([^\]]+)\]\]/g, '$1')
      // 移除代码块标记
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`([^`]+)`/g, '$1')
      // 移除列表标记
      .replace(/^[\s]*[-*+]\s+/gm, '')
      .replace(/^[\s]*\d+\.\s+/gm, '')
      // 移除引用标记
      .replace(/^>\s+/gm, '')
  );
}
