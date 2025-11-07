/**
 * IPC通道常量定义
 * 所有主进程和渲染进程之间的通信通道
 * 命名规范: {domain}:{action}
 */

// ============= Project Management (项目管理) =============
export const PROJECT_CREATE = 'project:create';
export const PROJECT_OPEN = 'project:open';
export const PROJECT_LIST = 'project:list';
export const PROJECT_UPDATE = 'project:update';
export const PROJECT_DELETE = 'project:delete';
export const PROJECT_EXPORT = 'project:export';
export const PROJECT_SAVE = 'project:save';
export const PROJECT_CLOSE = 'project:close';

// ============= Chapter Management (章节管理) =============
export const CHAPTER_CREATE = 'chapter:create';
export const CHAPTER_READ = 'chapter:read';
export const CHAPTER_UPDATE = 'chapter:update';
export const CHAPTER_DELETE = 'chapter:delete';
export const CHAPTER_BATCH_READ = 'chapter:batch-read';
export const CHAPTER_SEARCH = 'chapter:search';
export const CHAPTER_REORDER = 'chapter:reorder';
export const CHAPTER_DUPLICATE = 'chapter:duplicate';
export const CHAPTER_GET_SNAPSHOT = 'chapter:get-snapshot';
export const CHAPTER_RESTORE_SNAPSHOT = 'chapter:restore-snapshot';

// ============= Card Management (卡片管理) =============
export const CARD_CREATE = 'card:create';
export const CARD_READ = 'card:read';
export const CARD_UPDATE = 'card:update';
export const CARD_DELETE = 'card:delete';
export const CARD_LIST = 'card:list';
export const CARD_SEARCH = 'card:search';
export const CARD_GET_REFERENCES = 'card:get-references';
export const CARD_BATCH_READ = 'card:batch-read';
export const CARD_BATCH_DELETE = 'card:batch-delete';
export const CARD_IMPORT = 'card:import';
export const CARD_EXPORT = 'card:export';

// ============= Outline Management (大纲管理) =============
export const OUTLINE_CREATE = 'outline:create';
export const OUTLINE_UPDATE = 'outline:update';
export const OUTLINE_DELETE = 'outline:delete';
export const OUTLINE_GET = 'outline:get';
export const OUTLINE_ATTACH_CHAPTER = 'outline:attach-chapter';
export const OUTLINE_DETACH_CHAPTER = 'outline:detach-chapter';
export const OUTLINE_REORDER = 'outline:reorder';
export const OUTLINE_MOVE_NODE = 'outline:move-node';

// ============= AI Operations (AI功能) =============
export const AI_EXPAND = 'ai:expand';
export const AI_CONDENSE = 'ai:condense';
export const AI_REWRITE = 'ai:rewrite';
export const AI_GENERATE_CHAPTER = 'ai:generate-chapter';
export const AI_GENERATE_OUTLINE = 'ai:generate-outline';
export const AI_CHECK_CONSISTENCY = 'ai:check-consistency';
export const AI_GET_SUGGESTIONS = 'ai:get-suggestions';
export const AI_CANCEL_OPERATION = 'ai:cancel-operation';
export const AI_GET_HISTORY = 'ai:get-history';
export const AI_TEST_CONNECTION = 'ai:test-connection';

// ============= Template Management (模板管理) =============
export const TEMPLATE_LIST = 'template:list';
export const TEMPLATE_GET = 'template:get';
export const TEMPLATE_CREATE = 'template:create';
export const TEMPLATE_UPDATE = 'template:update';
export const TEMPLATE_DELETE = 'template:delete';
export const TEMPLATE_APPLY = 'template:apply';

// ============= System Operations (系统功能) =============
export const SYSTEM_LOG = 'system:log';
export const SYSTEM_GET_SETTINGS = 'system:get-settings';
export const SYSTEM_UPDATE_SETTINGS = 'system:update-settings';
export const SYSTEM_CHECK_UPDATE = 'system:check-update';
export const SYSTEM_INSTALL_UPDATE = 'system:install-update';
export const SYSTEM_GET_INFO = 'system:get-info';
export const SYSTEM_OPEN_EXTERNAL = 'system:open-external';
export const SYSTEM_SHOW_DIALOG = 'system:show-dialog';

// ============= Search Operations (搜索功能) =============
export const SEARCH_GLOBAL = 'search:global';
export const SEARCH_CHAPTERS = 'search:chapters';
export const SEARCH_CARDS = 'search:cards';
export const SEARCH_OUTLINE = 'search:outline';

// ============= Export Operations (导出功能) =============
export const EXPORT_MARKDOWN = 'export:markdown';
export const EXPORT_TEXT = 'export:text';
export const EXPORT_PROJECT = 'export:project';

// ============= Plugin Operations (插件功能) =============
export const PLUGIN_LIST = 'plugin:list';
export const PLUGIN_ENABLE = 'plugin:enable';
export const PLUGIN_DISABLE = 'plugin:disable';
export const PLUGIN_GET_INFO = 'plugin:get-info';
export const PLUGIN_EXECUTE = 'plugin:execute';
