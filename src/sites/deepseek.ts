import type { SiteConfig } from '../types';

export const deepseekSite: SiteConfig = {
  id: 'deepseek',
  label: 'DeepSeek',
  brandColor: '#4d6bfe',
  hosts: ['chat.deepseek.com'],
  conversationPathPattern: /^\/a\/chat\/s\/[^/?#]+/,
  userSelector:
    '.ds-message:has(.ds-collapsible-text):not(:has(.ds-assistant-message-main-content, .ds-think-content))',
  assistantSelector: '.ds-message:has(.ds-assistant-message-main-content, .ds-think-content)',
  thinkingSelector: '.ds-think-content',
  noiseSelector: '.ds-flex.ds-icon-button, .md-code-block-banner',
  scrollContainerSelector: '.ds-virtual-list.ds-scroll-area',
  readMode: 'virtual',
  messageKeyAttr: 'data-virtual-list-item-key',
  isDark: (doc) => doc.body.classList.contains('dark'),
};
