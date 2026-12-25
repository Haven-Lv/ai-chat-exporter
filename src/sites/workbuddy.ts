import type { SiteConfig } from '../types';

export const workbuddySite: SiteConfig = {
  id: 'workbuddy',
  label: 'WorkBuddy',
  brandColor: '#2563eb',
  hosts: ['www.workbuddy.cn'],
  conversationPathPattern: /^\/app\/conversation\/[0-9a-zA-Z_-]+/,
  userSelector: '.cr-self-message',
  assistantSelector: '.cr-agent .cr-agent__content',
  thinkingSelector: '.cr-reasoning, .cr-collapse',
  expandTriggerSelector: '.cr-collapse--collapsed .cr-collapse__header',
  noiseSelector: '.cr-toolbar, .cr-code-block__copy-button, .cr-mermaid-block__toolbar',
  scrollContainerSelector: '.cr-message-list',
  readMode: 'virtual',
  messageKeyAttr: 'data-cr-frame-id',
  titleSelector: '.conversation-sidebar [class*="_selected_"] [class*="_titleStatic_"]',
  isDark: (doc) =>
    doc.documentElement.classList.contains('dark') ||
    doc.documentElement.getAttribute('data-theme') === 'dark',
};
