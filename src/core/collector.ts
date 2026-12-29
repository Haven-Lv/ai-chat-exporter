import type { ChatTurn, CollectedMessage, SiteConfig } from '../types';
import { extractMessageBody } from './domToMarkdown';

function hashText(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function querySafe(root: ParentNode, selector: string): HTMLElement[] {
  try {
    return Array.from(root.querySelectorAll<HTMLElement>(selector));
  } catch {
    return [];
  }
}

/** Keep only top-level elements when a comma selector matches both an outer element and a child. */
function dedupeNested(elements: HTMLElement[]): HTMLElement[] {
  const set = new Set(elements);
  return elements.filter((el) => {
    let parent = el.parentElement;
    while (parent) {
      if (set.has(parent)) return false;
      parent = parent.parentElement;
    }
    return true;
  });
}

function resolveMessageId(
  el: HTMLElement,
  role: 'user' | 'assistant',
  site: SiteConfig,
  fallbackText: string,
): string {
  if (site.messageKeyAttr) {
    const keyEl = el.closest(`[${site.messageKeyAttr}]`);
    const val = keyEl?.getAttribute(site.messageKeyAttr);
    if (val) return `${role}:${val}`;
  }
  return `${role}:fp:${hashText(fallbackText.slice(0, 400))}`;
}

function readMountedWindow(
  root: ParentNode,
  site: SiteConfig,
): CollectedMessage[] {
  const users = dedupeNested(querySafe(root, site.userSelector));
  const assistants = dedupeNested(querySafe(root, site.assistantSelector));

  const tagged: Array<{ el: HTMLElement; role: 'user' | 'assistant' }> = [
    ...users.map((el) => ({ el, role: 'user' as const })),
    ...assistants
      .filter((el) => !users.some((u) => u === el || u.contains(el) || el.contains(u)))
      .map((el) => ({ el, role: 'assistant' as const })),
  ];

  // Sort strictly by DOM document order
  tagged.sort((a, b) => {
    if (a.el === b.el) return 0;
    return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  });

  const messages: CollectedMessage[] = [];
  for (const item of tagged) {
    const extracted = extractMessageBody(item.el, item.role, site);
    if (!extracted.markdown && !extracted.thinkingMarkdown) continue;
    const id = resolveMessageId(
      item.el,
      item.role,
      site,
      extracted.markdown || extracted.thinkingMarkdown,
    );
    messages.push({
      id,
      role: item.role,
      imageBody: extracted.imageBody,
      imageThinking: extracted.imageThinking,
      markdown: extracted.markdown,
      preview: extracted.preview || extracted.thinkingMarkdown.slice(0, 120),
      thinkingMarkdown: extracted.thinkingMarkdown,
      html: extracted.html,
      thinkingHtml: extracted.thinkingHtml,
    });
  }
  return messages;
}

function findScrollContainer(doc: Document, site: SiteConfig): HTMLElement | null {
  if (site.scrollContainerSelector) {
    const found = querySafe(doc, site.scrollContainerSelector).find(
      (el) => el.scrollHeight > el.clientHeight + 20 || el.clientHeight > 100,
    );
    if (found) return found;
  }
  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function expandVisibleCollapsibles(root: ParentNode, site: SiteConfig): number {
  if (!site.expandTriggerSelector) return 0;
  const triggers = querySafe(root, site.expandTriggerSelector);
  let clicked = 0;
  for (const el of triggers) {
    try {
      el.click();
      clicked++;
    } catch {
      // Ignore non-interactive nodes
    }
  }
  return clicked;
}

export function pairMessagesToTurns(messages: readonly CollectedMessage[]): ChatTurn[] {
  const turns: ChatTurn[] = [];
  let current: { user?: CollectedMessage; assistant?: CollectedMessage } | null = null;

  for (const msg of messages) {
    if (msg.role === 'user') {
      if (current) {
        turns.push({
          index: turns.length + 1,
          id: current.user?.id ?? current.assistant?.id ?? `turn-${turns.length + 1}`,
          ...current,
        });
      }
      current = { user: msg };
    } else {
      if (!current) {
        current = { assistant: msg };
      } else if (!current.assistant) {
        current.assistant = msg;
      } else {
        // Merge consecutive assistant segments (e.g. split agent turns)
        current.assistant = {
          ...current.assistant,
          markdown: [current.assistant.markdown, msg.markdown].filter(Boolean).join('\n\n'),
          thinkingMarkdown: [current.assistant.thinkingMarkdown, msg.thinkingMarkdown]
            .filter(Boolean)
            .join('\n\n'),
          html: [current.assistant.html, msg.html].filter(Boolean).join('\n'),
          thinkingHtml: [current.assistant.thinkingHtml, msg.thinkingHtml]
            .filter(Boolean)
            .join('<hr />'),
        };
      }
    }
  }

  if (current) {
    turns.push({
      index: turns.length + 1,
      id: current.user?.id ?? current.assistant?.id ?? `turn-${turns.length + 1}`,
      ...current,
    });
  }

  return turns;
}

export function extractConversationTitle(doc: Document, site: SiteConfig): string {
  if (site.titleSelector) {
    try {
      const text = doc.querySelector(site.titleSelector)?.textContent?.trim();
      if (text) return text;
    } catch {
      // Fall through to document.title
    }
  }
  const rawTitle = doc.title.trim();
  if (rawTitle) {
    const cleaned = rawTitle
      .replace(/\s*[-–|·]\s*(Google Gemini|Gemini|ChatGPT|DeepSeek|WorkBuddy|豆包).*$/i, '')
      .trim();
    if (cleaned) return cleaned;
  }
  return `${site.label} 对话`;
}

export interface CollectOptions {
  readonly expandThinking?: boolean;
  readonly onProgress?: (text: string) => void;
}

/**
 * Collects all conversation turns on the page.
 * For virtualized lists, scrolls top-to-bottom once with deduplication and restores scroll position.
 */
export async function collectConversation(
  doc: Document,
  site: SiteConfig,
  options: CollectOptions = {},
): Promise<{ title: string; turns: ChatTurn[]; hasAnyThinking: boolean }> {
  const scroller = findScrollContainer(doc, site);
  const root: ParentNode = scroller ?? doc.body;
  const title = extractConversationTitle(doc, site);

  if (!scroller || scroller.scrollHeight <= scroller.clientHeight + 40) {
    if (options.expandThinking && expandVisibleCollapsibles(root, site) > 0) {
      await sleep(220);
    }
    const mounted = readMountedWindow(root, site);
    const turns = pairMessagesToTurns(mounted);
    return {
      title,
      turns,
      hasAnyThinking: turns.some((t) => Boolean(t.assistant?.thinkingMarkdown)),
    };
  }

  const savedTop = scroller.scrollTop;
  const orderedIds: string[] = [];
  const byId = new Map<string, CollectedMessage>();

  const capture = async () => {
    if (options.expandThinking && expandVisibleCollapsibles(root, site) > 0) {
      await sleep(200);
    }
    const batch = readMountedWindow(root, site);
    for (const msg of batch) {
      if (!byId.has(msg.id)) {
        orderedIds.push(msg.id);
        byId.set(msg.id, msg);
      } else {
        const prev = byId.get(msg.id)!;
        // Prefer richer snapshot (e.g., after expanding thinking)
        if (
          msg.markdown.length > prev.markdown.length ||
          msg.thinkingMarkdown.length > prev.thinkingMarkdown.length
        ) {
          byId.set(msg.id, msg);
        }
      }
    }
  };

  try {
    // Step 1: scroll to top to trigger any reverse-infinite history loading
    options.onProgress?.('正在定位到对话顶部...');
    let topStable = 0;
    let lastHeight = scroller.scrollHeight;
    for (let i = 0; i < 12 && topStable < 2; i++) {
      scroller.scrollTop = 0;
      await sleep(160);
      if (scroller.scrollTop <= 2 && scroller.scrollHeight === lastHeight) {
        topStable++;
      } else {
        topStable = 0;
        lastHeight = scroller.scrollHeight;
      }
    }

    if (site.readMode === 'mounted') {
      options.onProgress?.('正在读取完整对话...');
      await capture();
    } else {
      // Step 2: walk down the virtualized viewport in overlapping steps
      const step = Math.max(240, Math.floor(scroller.clientHeight * 0.65));
      let pos = 0;
      let guard = 0;
      while (guard < 250) {
        guard++;
        scroller.scrollTop = pos;
        await sleep(130);
        await capture();
        options.onProgress?.(`正在采集消息（已收集 ${orderedIds.length} 条）...`);
        const maxTop = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
        if (pos >= maxTop - 2) break;
        pos = Math.min(pos + step, maxTop);
      }
    }
  } finally {
    scroller.scrollTop = savedTop;
  }

  const messages = orderedIds.map((id) => byId.get(id)!);
  const turns = pairMessagesToTurns(messages);
  return {
    title,
    turns,
    hasAnyThinking: turns.some((t) => Boolean(t.assistant?.thinkingMarkdown)),
  };
}
