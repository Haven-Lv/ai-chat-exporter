import type { SiteConfig } from '../types';

export const chatgptSite: SiteConfig = {
  id: 'chatgpt',
  label: 'ChatGPT',
  brandColor: '#0ea5e9',
  hosts: ['chatgpt.com', 'chat.openai.com'],
  conversationPathPattern: /^(?:\/g\/[^/]+)?\/c\/[^/?#]+/,
  userSelector: '[data-message-author-role="user"]',
  assistantSelector: '[data-message-author-role="assistant"]',
  thinkingSelector: '[data-testid="thoughts-container"], .result-thinking',
  noiseSelector:
    '[data-testid="copy-turn-action-button"], [data-testid="good-response-turn-action-button"], [data-testid="bad-response-turn-action-button"], [data-testid="voice-play-turn-action-button"]',
  scrollContainerSelector: '[data-app-action-timeline-scroll], main [class*="overflow-y-auto"]',
  readMode: 'virtual',
  messageKeyAttr: 'data-message-id',
  isDark: (doc) =>
    doc.documentElement.classList.contains('dark') ||
    doc.documentElement.getAttribute('data-theme') === 'dark',
};
