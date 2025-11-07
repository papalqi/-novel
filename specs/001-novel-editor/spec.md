# Feature Specification: AI-Powered Novel Writing Editor

**Feature Branch**: `001-novel-editor`
**Created**: 2025-11-07
**Status**: Draft
**Input**: User description: "创建一个小说创作的编辑器，你是否可以根据现有的某些编辑器的框架进行修改或者改进。现在所有的工作都是从零开始，因此你需要构建框架。主要的计划是，1.是使用mardown 来进行2. 拥有人物卡和物件卡，地点卡，技能卡，诸如此类等等的卡。这些卡在编辑器中是有外链链接的形式，书写的过程中鼠标放上去是可以非常轻松的查看悬浮的窗口。3.大纲设计，是一个特殊的管线，他是一个大纲之类东西，是指导章节的走向，每个章节是可以挂载到对应的大纲的某个内容的。4.写作设计，每段话并不是简单的mardown，需要在程序侧进行包装，需要AI 的功能进行缩写扩写，改写等等之类的AI 操作，你需要有AI 的接口和库进行包装。每章也需要有AI 的功能，可以进行直接一章的书写。5.每章提供一个创作思路的内容，这个内容可以给AI 进行参考 6. 需要一致性的按钮或者检查，进行前后不一致的内容检查，从而给作者进行创作上的提示。7.提供创作思路，使用AI 进行，例如我需要复仇的爽文，程序提供72种剧情设计的列表，给AI 进行创作。8.UI 需要符合苹果的那种简约优雅的设计。可以跨端，支持windows和 mac。9 有良好的底层框架，拥有极强的扩展性，并且输出log什么的能清楚的定位问题"

## Clarifications

### Session 2025-11-07

- Q: AI API密钥存储安全策略 → A: 纯文本配置文件（.env文件存储，不加密）
- Q: 卡片链接语法格式 → A: 双括号语法 `[[CardName]]` 用于存储；编辑器显示时移除括号并颜色高亮；预览/导出时仅显示纯文本
- Q: 多窗口/标签页同时编辑同一章节的冲突处理 → A: 最后写入优先，保存时检测冲突并提示用户选择保留哪个版本
- Q: AI提供商运行时切换能力 → A: 用户可在设置界面选择AI提供商（OpenAI/Anthropic/自定义），无需重启应用
- Q: 离线模式下的功能可用性 → A: 基础编辑（Markdown、卡片、大纲）完全可用；AI功能按钮禁用并显示"需要网络连接"提示；状态栏显示离线指示器

## User Scenarios & Testing

### User Story 1 - Basic Chapter Writing with Markdown (Priority: P1)

A novelist opens the editor and begins writing a new chapter using markdown formatting. They can write text, format headings, add emphasis, and structure their narrative. The content is saved automatically and persists between sessions.

**Why this priority**: This is the foundational capability - writers must be able to write before any advanced features matter. Establishes the basic editor infrastructure.

**Independent Test**: Can be fully tested by creating a new document, writing markdown-formatted text with headings and emphasis, closing the application, reopening it, and verifying the content persists with formatting intact.

**Acceptance Scenarios**:

1. **Given** a new empty document, **When** user types markdown text with headings (#, ##, ###) and emphasis (*italic*, **bold**), **Then** the text is rendered correctly and saved automatically
2. **Given** existing content in the editor, **When** user closes and reopens the application, **Then** all previously written content appears exactly as it was left

---

### User Story 2 - Create and Link Reference Cards (Priority: P2)

A novelist creates character cards, location cards, and item cards to track story elements. While writing, they can link to these cards in their text. When hovering over a link, a popup window displays the card's details without interrupting their writing flow.

**Why this priority**: Reference tracking is critical for novel writing - helps maintain consistency and reduces mental load. This is the next most valuable feature after basic writing.

**Independent Test**: Can be tested by creating several cards (character, location, item), inserting links to them in the chapter text, hovering over links to verify popup display, and editing card details to ensure changes reflect in the popup.

**Acceptance Scenarios**:

1. **Given** the editor is open, **When** user creates a new character card with name, description, and attributes, **Then** the card is saved and appears in the cards library
2. **Given** a character card exists, **When** user types a link syntax referencing the card in their chapter text, **Then** the link is visually distinguished from regular text
3. **Given** linked card text in the editor, **When** user hovers their mouse over the link, **Then** a floating window appears showing the card's complete details
4. **Given** multiple card types (character, location, item, skill), **When** user creates and links cards of different types, **Then** each displays correctly with appropriate formatting in the hover popup

---

### User Story 3 - Outline-Driven Chapter Organization (Priority: P2)

A novelist creates a story outline with major plot points and narrative arcs. Each chapter can be attached to a specific outline node, helping them track where they are in the overall story structure and ensuring they're following their planned narrative flow.

**Why this priority**: Professional novelists rely on outlines to maintain narrative coherence. This prevents writers from getting lost in their story and ensures consistent pacing.

**Independent Test**: Can be tested by creating a multi-level outline structure, creating several chapters, attaching each chapter to a different outline node, and verifying the visual connection between chapters and outline elements in the navigation interface.

**Acceptance Scenarios**:

1. **Given** a new project, **When** user creates an outline with hierarchical nodes (Act 1 > Chapter Arc > Plot Points), **Then** the outline structure is saved and displayed in a navigable tree
2. **Given** an existing outline and multiple chapters, **When** user attaches a chapter to a specific outline node, **Then** the chapter shows which outline element it's connected to
3. **Given** chapters attached to outline nodes, **When** user views the outline, **Then** they can see which chapters are mapped to each outline element
4. **Given** a completed chapter, **When** user moves to write the next chapter, **Then** the system can suggest the next outline node to follow

---

### User Story 4 - AI-Assisted Paragraph Enhancement (Priority: P3)

While writing, a novelist selects a paragraph and requests AI assistance to expand, condense, or rewrite it. The AI processes the request and offers revised versions while maintaining the story context. The writer can accept, reject, or iterate on the suggestions.

**Why this priority**: AI enhancement improves writing quality and speed, but the writer needs basic writing capabilities first. This adds productivity but isn't essential for MVP.

**Independent Test**: Can be tested by writing a paragraph, selecting it, requesting AI expansion/condensation/rewriting, verifying the AI returns contextually appropriate suggestions, and accepting a suggestion to replace the original text.

**Acceptance Scenarios**:

1. **Given** a written paragraph, **When** user selects the text and chooses "Expand", **Then** the AI generates a longer version with additional details while maintaining the original meaning
2. **Given** a written paragraph, **When** user selects the text and chooses "Condense", **Then** the AI generates a shorter version that preserves key information
3. **Given** a written paragraph, **When** user selects the text and chooses "Rewrite", **Then** the AI generates alternative phrasings while maintaining the same narrative intent
4. **Given** AI-generated suggestions, **When** user reviews the options, **Then** they can accept (replace original), reject (keep original), or request another iteration

---

### User Story 5 - AI-Powered Chapter Generation (Priority: P3)

A novelist provides a creative brief for a chapter, including tone, key events, and intended outcomes. They can optionally attach reference to specific outline nodes and cards. The AI generates a complete chapter draft based on these inputs, which the writer can then edit and refine.

**Why this priority**: This is a premium productivity feature that accelerates first-draft creation. Valuable but requires all other systems (cards, outlines, basic writing) to be in place first.

**Independent Test**: Can be tested by creating a chapter brief with specific requirements, linked cards, and outline reference, requesting AI generation, and verifying the generated chapter incorporates the brief elements and referenced cards appropriately.

**Acceptance Scenarios**:

1. **Given** a chapter template with creative brief field, **When** user writes a brief describing plot events and mood, **Then** they can initiate AI chapter generation
2. **Given** a creative brief and linked character/location cards, **When** user requests chapter generation, **Then** the AI produces a complete chapter incorporating the characters and locations with consistent details
3. **Given** a generated chapter draft, **When** user reviews it, **Then** they can edit it like any manually written chapter using all standard editing features
4. **Given** an attached outline node, **When** AI generates the chapter, **Then** the content aligns with the outline's narrative direction

---

### User Story 6 - Consistency Checking and Alerts (Priority: P3)

After writing multiple chapters, a novelist runs a consistency check. The system analyzes character descriptions, location details, timeline events, and other story elements across chapters, identifying potential contradictions or inconsistencies. The writer receives specific alerts with references to conflicting passages.

**Why this priority**: Consistency checking prevents plot holes but only becomes valuable after substantial content exists. This is a quality-of-life feature for longer works.

**Independent Test**: Can be tested by writing multiple chapters with intentional inconsistencies (character eye color changes, contradictory timeline events), running the consistency check, and verifying the system flags the specific contradictions with chapter and paragraph references.

**Acceptance Scenarios**:

1. **Given** multiple chapters with character cards, **When** character descriptions conflict between chapters, **Then** the consistency check flags the discrepancy with chapter references
2. **Given** chapters with timeline events, **When** events contradict each other chronologically, **Then** the system alerts the writer with specific passage references
3. **Given** location cards referenced across chapters, **When** location details conflict, **Then** the writer receives an alert showing both descriptions
4. **Given** consistency check results, **When** writer reviews alerts, **Then** they can navigate directly to the flagged passages to make corrections

---

### User Story 7 - AI Story Template Library (Priority: P4)

A novelist starting a new project browses a curated library of story templates (e.g., "Revenge Storyline", "Hero's Journey", "Mystery Structure"). Each template contains approximately 72 plot point suggestions and narrative beats. The writer selects a template, and the AI helps generate an outline customized to their specific story idea.

**Why this priority**: This is a creative starter tool that's valuable for new projects but not essential for core writing functionality. It's a discovery and inspiration feature.

**Independent Test**: Can be tested by browsing the template library, selecting a specific template (e.g., "Revenge Story"), providing a basic story premise, and verifying the AI generates a customized outline with multiple plot points that follows the template structure.

**Acceptance Scenarios**:

1. **Given** the template library, **When** user browses available story structures, **Then** they see categorized templates with descriptions and example usage
2. **Given** a selected template (e.g., "Revenge Storyline"), **When** user provides their story premise, **Then** the AI generates a customized outline incorporating the template's narrative beats adapted to their story
3. **Given** a generated template-based outline, **When** user reviews it, **Then** they can edit, remove, or add outline nodes to customize it further
4. **Given** an outline created from a template, **When** user begins writing chapters, **Then** they can attach chapters to the template-generated outline nodes normally

---

### Edge Cases

- What happens when a card is deleted but still has links in existing chapter text?
- What happens when a user hovers over a card link but the card content is very large (1000+ words)?
- What happens when AI chapter generation fails or times out?
- What happens when consistency check finds hundreds of potential issues?
- What happens when a user edits a card's details after it's been referenced in multiple chapters?
- What happens when outline nodes are deleted but chapters are still attached to them?
- What happens when working offline without AI service access? (Answer: Basic editing fully functional; AI buttons disabled with tooltip; status bar shows offline indicator)
- What happens when network connectivity is restored after working offline?
- What happens when user attempts to click a disabled AI feature button while offline?
- What happens when multiple outline nodes are attached to a single chapter?
- What happens when the user creates a circular reference in the outline structure?
- What happens when markdown syntax is malformed or contains unsupported elements?
- What happens when the same chapter is edited simultaneously in multiple windows/tabs and both attempt to save?
- What happens when a conflict is detected but user chooses to keep the older version?

## Requirements

### Functional Requirements

- **FR-001**: System MUST support markdown text editing with real-time rendering of common syntax (headings, bold, italic, lists, code blocks)
- **FR-002**: System MUST provide card creation interface for at least four card types: Character, Location, Item, and Skill
- **FR-003**: System MUST allow users to define custom attributes for each card type
- **FR-004**: System MUST support inline linking to cards using double-bracket syntax `[[CardName]]` for storage, with visual rendering in editor removing brackets and applying color highlighting to distinguish links from regular text
- **FR-005**: System MUST display card details in a non-modal hover popup when user hovers over card links, and MUST export/preview card links as plain text without markup
- **FR-006**: System MUST support creation of hierarchical outline structures with unlimited nesting levels
- **FR-007**: System MUST allow chapters to be associated with specific outline nodes
- **FR-008**: System MUST visually indicate which outline nodes have chapters attached to them
- **FR-009**: System MUST wrap each paragraph in a data structure that supports metadata and AI operations
- **FR-010**: System MUST provide AI integration interface supporting at least three operations per paragraph: expand, condense, and rewrite
- **FR-011**: System MUST support AI-powered chapter generation based on user-provided creative briefs
- **FR-012**: System MUST accept chapter-level creative briefs that the AI can reference during generation
- **FR-013**: System MUST provide consistency checking functionality that analyzes content across all chapters
- **FR-014**: System MUST identify and report potential contradictions in character attributes, locations, timeline, and other tracked elements
- **FR-015**: System MUST provide direct navigation from consistency alerts to the relevant passages in chapters
- **FR-016**: System MUST include a library of story templates with predefined narrative structures
- **FR-017**: System MUST support AI-powered outline generation from selected templates and user premises
- **FR-018**: System MUST persist all data (chapters, cards, outlines, settings) between application sessions
- **FR-019**: System MUST run on both Windows and macOS operating systems
- **FR-020**: System MUST implement a logging system that outputs detailed diagnostic information for troubleshooting
- **FR-021**: System MUST use a plugin/extension architecture to support future feature additions
- **FR-022**: System MUST automatically save content changes without requiring manual save actions
- **FR-023**: System MUST allow users to undo and redo editing actions across multiple steps
- **FR-024**: System MUST support card detail editing with changes reflected in all existing links
- **FR-025**: System MUST handle gracefully when AI services are unavailable or timeout, displaying user-friendly error messages
- **FR-033**: System MUST detect network connectivity status and display an offline indicator in the status bar when no internet connection is available
- **FR-034**: System MUST disable all AI-related UI controls when offline and show tooltips explaining "Network connection required for AI features"
- **FR-035**: System MUST allow full access to core editing features (Markdown editing, card management, outline organization, search, export) when offline
- **FR-026**: System MUST provide user feedback during long-running AI operations (progress indication)
- **FR-027**: System MUST support text-based keyword search functionality across all chapters, cards, and outline content
- **FR-028**: System MUST allow export of completed manuscripts in plain text and Markdown formats
- **FR-029**: System MUST support multi-project management allowing users to have multiple novel projects open simultaneously in tabs or separate windows
- **FR-030**: System MUST detect when the same chapter is modified in multiple windows/tabs and display a conflict resolution dialog on save, allowing user to choose which version to keep or merge manually
- **FR-031**: System MUST provide a settings interface allowing users to configure and switch between multiple AI providers (OpenAI, Anthropic, custom endpoints) at runtime without restarting the application
- **FR-032**: System MUST support configuring separate API keys for each AI provider and allow users to test connectivity before saving settings

### Key Entities

- **Novel Project**: Represents a complete novel work containing chapters, cards, outlines, and configuration. Attributes include project name, creation date, last modified date, and project-level settings.

- **Chapter**: A writing unit containing the actual narrative content. Attributes include title, creative brief, outline attachment reference, creation/modification timestamps, and word count.

- **Paragraph**: The atomic content unit within chapters, enriched with metadata. Contains the markdown text content, formatting metadata, and AI operation history.

- **Card**: Reusable reference objects for story elements. Subtypes include Character Card, Location Card, Item Card, and Skill Card. Each has a card type, unique identifier, title/name, detailed description, and custom attributes specific to the card type.

- **Outline Node**: Elements in the hierarchical story structure. Attributes include node title, description, parent node reference, position in hierarchy, and list of attached chapters.

- **Story Template**: Pre-defined narrative structure patterns. Attributes include template name, genre/category, description, list of narrative beats/plot points, and usage examples.

- **Consistency Check Result**: Output from consistency analysis. Contains detected issue type, severity level, conflicting passages with chapter references, and suggested resolutions.

- **AI Operation Request**: Represents AI processing tasks. Attributes include operation type (expand/condense/rewrite/generate), input content/brief, context references (cards, outline), status, and generated output.

## Success Criteria

### Measurable Outcomes

- **SC-001**: Writers can create a new novel project and begin writing within 30 seconds of launching the application
- **SC-002**: Users can insert and hover over card links in their text with the popup appearing in under 200 milliseconds
- **SC-003**: The editor maintains responsive performance with documents up to 100,000 words without lag
- **SC-004**: AI paragraph enhancement operations complete within 5 seconds for paragraphs up to 500 words
- **SC-005**: AI chapter generation produces 2,000-3,000 word drafts within 30 seconds
- **SC-006**: Consistency checking completes analysis of a 100-chapter novel (approximately 200,000 words) within 2 minutes
- **SC-007**: The application successfully runs on Windows 10/11 and macOS 11+ without platform-specific bugs
- **SC-008**: 90% of users successfully create their first card and link it in text within their first 10 minutes of use
- **SC-009**: Content auto-saves occur within 2 seconds of the user stopping typing, with no data loss on unexpected application termination
- **SC-010**: The plugin architecture allows developers to add new card types or AI operations without modifying core application code
- **SC-011**: Logs provide sufficient detail to diagnose 95% of user-reported issues without requiring code debugging
- **SC-012**: Users report 40% faster first-draft completion compared to traditional writing tools (measured via user surveys after 30 days)

## Assumptions

- Users have consistent internet connectivity for AI features (offline mode will degrade to basic editing without AI capabilities)
- AI service providers (LLM APIs) have reasonable rate limits that support typical writing workflows (assumption: 100 AI operations per hour per user)
- Users can configure multiple AI providers and switch between them at runtime via settings interface without restarting the application
- Markdown syntax will be standard CommonMark specification without heavy customization
- Default card types (Character, Location, Item, Skill) cover 80% of common use cases, with extensibility for custom card types in future iterations
- Story template library will launch with 20-30 curated templates, expandable over time
- Cross-platform UI framework will handle platform-specific differences (menu bars, window controls) automatically
- Users writing novels are creating works typically between 50,000-150,000 words (standard novel length)
- Hover interaction is appropriate for desktop users; mobile/tablet support is not in initial scope
- English language is the primary writing language for MVP; internationalization is a future consideration
- Users are comfortable with basic markdown syntax or can learn it with minimal documentation
- AI-generated content serves as a draft starting point that writers will edit, not as final publishable content
- Consistency checking focuses on explicit contradictions (e.g., character name changes, timeline conflicts) rather than subjective writing quality

## Dependencies and Constraints

### External Dependencies

- AI service provider API (e.g., OpenAI, Anthropic, or similar LLM service) for text generation, expansion, condensation, and rewriting features
- Cross-platform application framework capable of running on Windows and macOS (assumption: framework like Electron, Tauri, or native framework with abstraction)
- Local data storage mechanism for persisting projects, chapters, cards, and configuration

### Technical Constraints

- AI operations require active internet connection; application must handle offline gracefully
- AI API costs scale with usage; system should implement reasonable request throttling and caching where appropriate
- Large documents (100,000+ words) may impact rendering performance; optimization strategies required for smooth editing
- Hover popup positioning must account for screen edges and window boundaries to avoid cut-off content

### Security Constraints

- AI API keys are stored in plaintext configuration files (.env format) without encryption
- Users must protect their configuration files with appropriate file system permissions
- Application should display security warnings advising users not to share configuration files
- Development and production environments should use separate API keys

### Business Constraints

- Initial release targets desktop platforms only (Windows and macOS); mobile platforms are out of scope
- Story template library content requires manual curation; initial set will be limited to commonly requested genres
- AI model selection impacts both quality and cost; specific model choice should balance performance and budget

### Design Constraints

- User interface must follow minimalist, elegant design principles inspired by Apple's design language
- Hover-based card preview assumes desktop interaction model with precise mouse control
- Markdown-based editing constrains formatting options to what markdown supports (by design for simplicity)
- Plugin architecture must be defined early as it impacts core system design and extensibility
