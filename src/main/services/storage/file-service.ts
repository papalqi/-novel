/**
 * 文件服务
 * 提供项目文件读写和原子操作
 */

import * as fs from 'fs/promises';
import * as fsSync from 'fs';
import * as path from 'path';
import { app } from 'electron';
import LoggerService from '../logger/winston-logger';
import type { NovelProject } from '../../../shared/types/project';
import type { Chapter } from '../../../shared/types/chapter';
import type { Card } from '../../../shared/types/card';

// 数据根目录
const DATA_ROOT = process.env.DATA_PATH || path.join(app.getPath('documents'), 'NovelEditor');

/**
 * 文件服务类
 */
export class FileService {
  /**
   * 初始化数据目录
   */
  static async initialize(): Promise<void> {
    try {
      await fs.mkdir(DATA_ROOT, { recursive: true });
      await fs.mkdir(path.join(DATA_ROOT, 'projects'), { recursive: true });
      LoggerService.info('文件服务初始化成功', { dataRoot: DATA_ROOT });
    } catch (error) {
      LoggerService.error('文件服务初始化失败', error);
      throw error;
    }
  }

  /**
   * 获取项目目录路径
   */
  static getProjectDir(projectId: string): string {
    return path.join(DATA_ROOT, 'projects', projectId);
  }

  /**
   * 创建项目目录结构
   */
  static async createProjectDirectories(projectId: string): Promise<void> {
    const projectDir = this.getProjectDir(projectId);
    await fs.mkdir(projectDir, { recursive: true });
    await fs.mkdir(path.join(projectDir, 'chapters'), { recursive: true });
    await fs.mkdir(path.join(projectDir, 'cards'), { recursive: true });
    await fs.mkdir(path.join(projectDir, 'consistency'), { recursive: true });
    await fs.mkdir(path.join(projectDir, 'templates'), { recursive: true });
    await fs.mkdir(path.join(projectDir, 'chapters', 'snapshots'), { recursive: true });
  }

  /**
   * 保存项目元数据
   */
  static async saveProject(project: NovelProject): Promise<void> {
    const projectDir = this.getProjectDir(project.id);
    const projectFile = path.join(projectDir, 'project.json');

    try {
      // 原子写入：先写临时文件，然后重命名
      const tempFile = `${projectFile}.tmp`;
      await fs.writeFile(tempFile, JSON.stringify(project, null, 2), 'utf-8');
      await fs.rename(tempFile, projectFile);

      LoggerService.debug('项目已保存', { projectId: project.id, name: project.name });
    } catch (error) {
      LoggerService.error('保存项目失败', error, { projectId: project.id });
      throw error;
    }
  }

  /**
   * 读取项目元数据
   */
  static async loadProject(projectId: string): Promise<NovelProject> {
    const projectFile = path.join(this.getProjectDir(projectId), 'project.json');

    try {
      const data = await fs.readFile(projectFile, 'utf-8');
      return JSON.parse(data) as NovelProject;
    } catch (error) {
      LoggerService.error('读取项目失败', error, { projectId });
      throw error;
    }
  }

  /**
   * 列出所有项目
   */
  static async listProjects(): Promise<string[]> {
    const projectsDir = path.join(DATA_ROOT, 'projects');
    try {
      const entries = await fs.readdir(projectsDir, { withFileTypes: true });
      return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
    } catch (error) {
      LoggerService.error('列出项目失败', error);
      return [];
    }
  }

  /**
   * 保存章节
   */
  static async saveChapter(projectId: string, chapter: Chapter): Promise<void> {
    const chapterFile = path.join(
      this.getProjectDir(projectId),
      'chapters',
      `${chapter.id}.json`
    );

    try {
      const tempFile = `${chapterFile}.tmp`;
      await fs.writeFile(tempFile, JSON.stringify(chapter, null, 2), 'utf-8');
      await fs.rename(tempFile, chapterFile);

      LoggerService.debug('章节已保存', {
        projectId,
        chapterId: chapter.id,
        title: chapter.title,
      });
    } catch (error) {
      LoggerService.error('保存章节失败', error, { projectId, chapterId: chapter.id });
      throw error;
    }
  }

  /**
   * 读取章节
   */
  static async loadChapter(projectId: string, chapterId: string): Promise<Chapter> {
    const chapterFile = path.join(this.getProjectDir(projectId), 'chapters', `${chapterId}.json`);

    try {
      const data = await fs.readFile(chapterFile, 'utf-8');
      return JSON.parse(data) as Chapter;
    } catch (error) {
      LoggerService.error('读取章节失败', error, { projectId, chapterId });
      throw error;
    }
  }

  /**
   * 删除章节
   */
  static async deleteChapter(projectId: string, chapterId: string): Promise<void> {
    const chapterFile = path.join(this.getProjectDir(projectId), 'chapters', `${chapterId}.json`);

    try {
      await fs.unlink(chapterFile);
      LoggerService.debug('章节已删除', { projectId, chapterId });
    } catch (error) {
      LoggerService.error('删除章节失败', error, { projectId, chapterId });
      throw error;
    }
  }

  /**
   * 保存卡片
   */
  static async saveCard(projectId: string, card: Card): Promise<void> {
    const cardFile = path.join(this.getProjectDir(projectId), 'cards', `${card.id}.json`);

    try {
      const tempFile = `${cardFile}.tmp`;
      await fs.writeFile(tempFile, JSON.stringify(card, null, 2), 'utf-8');
      await fs.rename(tempFile, cardFile);

      LoggerService.debug('卡片已保存', { projectId, cardId: card.id, name: card.name });
    } catch (error) {
      LoggerService.error('保存卡片失败', error, { projectId, cardId: card.id });
      throw error;
    }
  }

  /**
   * 读取卡片
   */
  static async loadCard(projectId: string, cardId: string): Promise<Card> {
    const cardFile = path.join(this.getProjectDir(projectId), 'cards', `${cardId}.json`);

    try {
      const data = await fs.readFile(cardFile, 'utf-8');
      return JSON.parse(data) as Card;
    } catch (error) {
      LoggerService.error('读取卡片失败', error, { projectId, cardId });
      throw error;
    }
  }

  /**
   * 删除卡片
   */
  static async deleteCard(projectId: string, cardId: string): Promise<void> {
    const cardFile = path.join(this.getProjectDir(projectId), 'cards', `${cardId}.json`);

    try {
      await fs.unlink(cardFile);
      LoggerService.debug('卡片已删除', { projectId, cardId });
    } catch (error) {
      LoggerService.error('删除卡片失败', error, { projectId, cardId });
      throw error;
    }
  }

  /**
   * 检查项目是否存在
   */
  static async projectExists(projectId: string): Promise<boolean> {
    const projectFile = path.join(this.getProjectDir(projectId), 'project.json');
    try {
      await fs.access(projectFile);
      return true;
    } catch {
      return false;
    }
  }
}

// 导出默认实例
export default FileService;
