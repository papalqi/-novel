/**
 * SQLite服务
 * 提供索引数据库和全文搜索功能
 */

import Database from 'better-sqlite3';
import * as path from 'path';
import { app } from 'electron';
import LoggerService from '../logger/winston-logger';
import type { Chapter, ChapterMetadata } from '../../../shared/types/chapter';
import type { Card, CardMetadata } from '../../../shared/types/card';

// 数据库文件路径
const DB_PATH = path.join(app.getPath('userData'), 'novel-editor.db');

/**
 * SQLite服务类
 */
export class SQLiteService {
  private static db: Database.Database | null = null;

  /**
   * 初始化数据库
   */
  static initialize(): void {
    try {
      this.db = new Database(DB_PATH);
      this.db.pragma('journal_mode = WAL');
      this.createTables();
      LoggerService.info('SQLite服务初始化成功', { dbPath: DB_PATH });
    } catch (error) {
      LoggerService.error('SQLite服务初始化失败', error);
      throw error;
    }
  }

  /**
   * 创建数据库表
   */
  private static createTables(): void {
    if (!this.db) throw new Error('Database not initialized');

    // 章节元数据表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS chapter_meta (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        title TEXT NOT NULL,
        word_count INTEGER DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        outline_node_id TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_chapter_project ON chapter_meta(project_id);
      CREATE INDEX IF NOT EXISTS idx_chapter_outline ON chapter_meta(outline_node_id);
    `);

    // 章节全文搜索表 (FTS5)
    this.db.exec(`
      CREATE VIRTUAL TABLE IF NOT EXISTS chapter_fts USING fts5(
        chapter_id UNINDEXED,
        title,
        content,
        tokenize='unicode61'
      );
    `);

    // 卡片元数据表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS card_meta (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        type TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        tags TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_card_project ON card_meta(project_id);
      CREATE INDEX IF NOT EXISTS idx_card_type ON card_meta(type);
    `);

    // 卡片全文搜索表 (FTS5)
    this.db.exec(`
      CREATE VIRTUAL TABLE IF NOT EXISTS card_fts USING fts5(
        card_id UNINDEXED,
        name,
        description,
        attributes,
        tokenize='unicode61'
      );
    `);

    // 卡片引用表
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS card_references (
        chapter_id TEXT NOT NULL,
        card_id TEXT NOT NULL,
        reference_count INTEGER DEFAULT 1,
        PRIMARY KEY (chapter_id, card_id)
      );

      CREATE INDEX IF NOT EXISTS idx_cardref_chapter ON card_references(chapter_id);
      CREATE INDEX IF NOT EXISTS idx_cardref_card ON card_references(card_id);
    `);

    LoggerService.debug('数据库表创建成功');
  }

  /**
   * 索引章节
   */
  static indexChapter(chapter: Chapter, plainTextContent: string): void {
    if (!this.db) throw new Error('Database not initialized');

    try {
      // 插入或更新章节元数据
      const stmt = this.db.prepare(`
        INSERT OR REPLACE INTO chapter_meta (id, project_id, title, word_count, created_at, updated_at, outline_node_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(
        chapter.id,
        chapter.projectId,
        chapter.title,
        chapter.wordCount,
        chapter.createdAt,
        chapter.updatedAt,
        chapter.outlineNodeId || null
      );

      // 更新全文搜索索引
      const ftsStmt = this.db.prepare(`
        INSERT OR REPLACE INTO chapter_fts (chapter_id, title, content)
        VALUES (?, ?, ?)
      `);
      ftsStmt.run(chapter.id, chapter.title, plainTextContent);

      LoggerService.debug('章节索引成功', { chapterId: chapter.id, title: chapter.title });
    } catch (error) {
      LoggerService.error('章节索引失败', error, { chapterId: chapter.id });
      throw error;
    }
  }

  /**
   * 索引卡片
   */
  static indexCard(card: Card): void {
    if (!this.db) throw new Error('Database not initialized');

    try {
      // 插入或更新卡片元数据
      const stmt = this.db.prepare(`
        INSERT OR REPLACE INTO card_meta (id, project_id, type, name, description, tags, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(
        card.id,
        card.projectId,
        card.type,
        card.name,
        card.description,
        JSON.stringify(card.tags),
        card.createdAt,
        card.updatedAt
      );

      // 更新全文搜索索引
      const ftsStmt = this.db.prepare(`
        INSERT OR REPLACE INTO card_fts (card_id, name, description, attributes)
        VALUES (?, ?, ?, ?)
      `);
      ftsStmt.run(card.id, card.name, card.description, JSON.stringify(card.attributes));

      LoggerService.debug('卡片索引成功', { cardId: card.id, name: card.name });
    } catch (error) {
      LoggerService.error('卡片索引失败', error, { cardId: card.id });
      throw error;
    }
  }

  /**
   * 搜索章节
   */
  static searchChapters(projectId: string, query: string): ChapterMetadata[] {
    if (!this.db) throw new Error('Database not initialized');

    try {
      const stmt = this.db.prepare(`
        SELECT cm.*
        FROM chapter_meta cm
        JOIN chapter_fts cf ON cm.id = cf.chapter_id
        WHERE cm.project_id = ? AND chapter_fts MATCH ?
        ORDER BY rank
        LIMIT 50
      `);

      const results = stmt.all(projectId, query) as ChapterMetadata[];
      LoggerService.debug('章节搜索完成', { projectId, query, resultCount: results.length });
      return results;
    } catch (error) {
      LoggerService.error('章节搜索失败', error, { projectId, query });
      return [];
    }
  }

  /**
   * 搜索卡片
   */
  static searchCards(projectId: string, query: string): CardMetadata[] {
    if (!this.db) throw new Error('Database not initialized');

    try {
      const stmt = this.db.prepare(`
        SELECT cm.id, cm.project_id, cm.type, cm.name, cm.description, cm.tags, cm.created_at, cm.updated_at
        FROM card_meta cm
        JOIN card_fts cf ON cm.id = cf.card_id
        WHERE cm.project_id = ? AND card_fts MATCH ?
        ORDER BY rank
        LIMIT 50
      `);

      const results = stmt.all(projectId, query) as any[];
      return results.map((r) => ({
        ...r,
        tags: JSON.parse(r.tags || '[]'),
      })) as CardMetadata[];
    } catch (error) {
      LoggerService.error('卡片搜索失败', error, { projectId, query });
      return [];
    }
  }

  /**
   * 获取项目的所有章节元数据
   */
  static getChaptersByProject(projectId: string): ChapterMetadata[] {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare(`
      SELECT * FROM chapter_meta WHERE project_id = ? ORDER BY created_at ASC
    `);
    return stmt.all(projectId) as ChapterMetadata[];
  }

  /**
   * 获取项目的所有卡片元数据
   */
  static getCardsByProject(projectId: string): CardMetadata[] {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare(`
      SELECT * FROM card_meta WHERE project_id = ? ORDER BY name ASC
    `);
    const results = stmt.all(projectId) as any[];
    return results.map((r) => ({
      ...r,
      tags: JSON.parse(r.tags || '[]'),
    })) as CardMetadata[];
  }

  /**
   * 更新章节的卡片引用
   */
  static updateCardReferences(
    chapterId: string,
    cardReferences: Array<{ cardId: string; count: number }>
  ): void {
    if (!this.db) throw new Error('Database not initialized');

    try {
      // 使用事务确保原子性
      const transaction = this.db.transaction(() => {
        // 删除该章节的所有旧引用
        const deleteStmt = this.db!.prepare(`
          DELETE FROM card_references WHERE chapter_id = ?
        `);
        deleteStmt.run(chapterId);

        // 插入新的引用
        const insertStmt = this.db!.prepare(`
          INSERT INTO card_references (chapter_id, card_id, reference_count)
          VALUES (?, ?, ?)
        `);

        for (const ref of cardReferences) {
          if (ref.cardId) {
            insertStmt.run(chapterId, ref.cardId, ref.count);
          }
        }
      });

      transaction();
      LoggerService.debug('卡片引用更新成功', { chapterId, referenceCount: cardReferences.length });
    } catch (error) {
      LoggerService.error('卡片引用更新失败', error, { chapterId });
      throw error;
    }
  }

  /**
   * 获取章节引用的所有卡片
   */
  static getChapterCardReferences(chapterId: string): Array<{ cardId: string; count: number }> {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare(`
      SELECT card_id as cardId, reference_count as count
      FROM card_references
      WHERE chapter_id = ?
    `);

    return stmt.all(chapterId) as Array<{ cardId: string; count: number }>;
  }

  /**
   * 获取引用某个卡片的所有章节
   */
  static getCardChapterReferences(cardId: string): Array<{ chapterId: string; count: number }> {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare(`
      SELECT chapter_id as chapterId, reference_count as count
      FROM card_references
      WHERE card_id = ?
    `);

    return stmt.all(cardId) as Array<{ chapterId: string; count: number }>;
  }

  /**
   * 删除章节的所有引用记录
   */
  static deleteChapterReferences(chapterId: string): void {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare(`
      DELETE FROM card_references WHERE chapter_id = ?
    `);
    stmt.run(chapterId);
  }

  /**
   * 删除卡片的所有引用记录
   */
  static deleteCardReferences(cardId: string): void {
    if (!this.db) throw new Error('Database not initialized');

    const stmt = this.db.prepare(`
      DELETE FROM card_references WHERE card_id = ?
    `);
    stmt.run(cardId);
  }

  /**
   * 删除章节索引
   */
  static deleteChapterIndex(chapterId: string): void {
    if (!this.db) throw new Error('Database not initialized');

    try {
      // 删除元数据
      const metaStmt = this.db.prepare(`
        DELETE FROM chapter_meta WHERE id = ?
      `);
      metaStmt.run(chapterId);

      // 删除FTS索引
      const ftsStmt = this.db.prepare(`
        DELETE FROM chapter_fts WHERE chapter_id = ?
      `);
      ftsStmt.run(chapterId);

      // 删除引用
      this.deleteChapterReferences(chapterId);

      LoggerService.debug('章节索引删除成功', { chapterId });
    } catch (error) {
      LoggerService.error('章节索引删除失败', error, { chapterId });
      throw error;
    }
  }

  /**
   * 删除卡片索引
   */
  static deleteCardIndex(cardId: string): void {
    if (!this.db) throw new Error('Database not initialized');

    try {
      // 删除元数据
      const metaStmt = this.db.prepare(`
        DELETE FROM card_meta WHERE id = ?
      `);
      metaStmt.run(cardId);

      // 删除FTS索引
      const ftsStmt = this.db.prepare(`
        DELETE FROM card_fts WHERE card_id = ?
      `);
      ftsStmt.run(cardId);

      // 删除引用
      this.deleteCardReferences(cardId);

      LoggerService.debug('卡片索引删除成功', { cardId });
    } catch (error) {
      LoggerService.error('卡片索引删除失败', error, { cardId });
      throw error;
    }
  }

  /**
   * 关闭数据库连接
   */
  static close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
      LoggerService.info('SQLite连接已关闭');
    }
  }
}

// 导出默认实例
export default SQLiteService;
