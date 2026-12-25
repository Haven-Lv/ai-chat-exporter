import type { SiteConfig } from '../types';

export const geminiSite: SiteConfig = {
  id: 'gemini',
  label: 'Gemini',
  brandColor: '#4285f4',
  hosts: ['gemini.google.com', 'business.gemini.google'],
  conversationPathPattern: /^\/(?:u\/\d+\/)?(?:app|gem)\//,
  userSelector:
    'user-query .query-text, .user-query-bubble-with-background, user-query, [data-message-author-role="user"]',
  assistantSelector: 'model-response, .response-container, [data-message-author-role="model"]',
  thinkingSelector: 'model-thoughts, .thoughts-container, .thoughts-content',
  expandTriggerSelector: 'model-thoughts button[aria-expanded="false"]',
  noiseSelector:
    'message-actions, .message-actions, .response-container-footer, .response-footer, .action-buttons, .copy-button, mat-icon, .mat-icon, .code-block-decoration button',
  scrollContainerSelector:
    'infinite-scroller.chat-history, #chat-history, .chat-history-scroll-container, [data-chat-scrollport]',
  readMode: 'mounted',
  titleSelector: '.conversation-title, [data-test-id="conversation-title"]',
  isDark: (doc) =>
    doc.body.classList.contains('dark-theme') ||
    Boolean(doc.querySelector('.theme-host.dark-theme')),
};
