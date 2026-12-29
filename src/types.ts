export type ExportFormat = 'markdown' | 'json' | 'pdf' | 'png';

export interface SiteConfig {
  /** Unique lowercase site identifier. */
  readonly id: string;
  /** Human-readable platform name. */
  readonly label: string;
  /** Accent hex color for the subtle export button & modal highlight. */
  readonly brandColor: string;
  /** Hostnames matched by this adapter (exact match on location.hostname). */
  readonly hosts: readonly string[];
  /** Optional regex on location.pathname to detect conversation pages. */
  readonly conversationPathPattern?: RegExp;
  /** CSS selector matching user message containers. */
  readonly userSelector: string;
  /** CSS selector matching assistant message containers. */
  readonly assistantSelector: string;
  /** Optional CSS selector for thinking / collapsed agent process blocks inside assistant messages. */
  readonly thinkingSelector?: string;
  /** Optional CSS selector for collapsible headers that can be clicked to expand hidden thinking/steps. */
  readonly expandTriggerSelector?: string;
  /** Optional CSS selector for elements inside messages that should always be stripped (toolbars, buttons, etc.). */
  readonly noiseSelector?: string;
  /** CSS selector for the scrollable conversation container (used for virtualized scrolling). */
  readonly scrollContainerSelector?: string;
  /** Collection mode: 'virtual' scrolls smoothly to capture recycled items; 'mounted' reads current DOM directly. */
  readonly readMode: 'virtual' | 'mounted';
  /** Attribute on the message element or nearest ancestor providing a stable unique ID across virtual recycling. */
  readonly messageKeyAttr?: string;
  /** Optional CSS selector for extracting the conversation title. */
  readonly titleSelector?: string;
  /** Optional custom dark-mode detector; falls back to prefers-color-scheme. */
  readonly isDark?: (doc: Document) => boolean;
}

export interface CollectedMessage {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  /** Clean Markdown text (excluding thinking blocks). */
  readonly markdown: string;
  /** Plain text preview for turn selection UI. */
  readonly preview: string;
  /** Extracted thinking / process Markdown, if present in the DOM. */
  readonly thinkingMarkdown: string;
  /** Detached snapshots for safe, structured PNG rendering without HTML injection. */
  readonly imageBody?: Element;
  readonly imageThinking?: readonly Element[];
  /** Clean HTML for PDF rendering (excluding thinking blocks). */
  readonly html: string;
  /** Thinking / process HTML for PDF rendering. */
  readonly thinkingHtml: string;
}

export interface ChatTurn {
  readonly index: number;
  readonly id: string;
  readonly user?: CollectedMessage;
  readonly assistant?: CollectedMessage;
}

export interface ExportMetadata {
  readonly title: string;
  readonly platform: string;
  readonly url: string;
  readonly exportedAt: string;
  readonly turnCount: number;
}

export interface ExportOptions {
  readonly format: ExportFormat;
  readonly includeThinking: boolean;
  readonly usePromptAsHeading: boolean;
  readonly userLabel: string;
  readonly assistantLabel: string;
}
