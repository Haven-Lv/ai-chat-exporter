import type { SiteConfig } from '../types';

export const doubaoSite: SiteConfig = {
  id: 'doubao',
  label: '豆包',
  brandColor: '#1664ff',
  hosts: ['www.doubao.com'],
  conversationPathPattern: /^\/chat\//,
  userSelector: '[data-testid="send_message"]',
  assistantSelector: '[data-testid="receive_message"]',
  thinkingSelector:
    '[data-testid*="think"], [class*="think-block"], [class*="thinking-content"], [class*="reasoning"]',
  noiseSelector:
    '[data-testid="message_action_bar"], [data-testid*="suggest"], [class*="action-bar"], [class*="feedback"]',
  scrollContainerSelector: '[data-testid="chat_list_wrapper"], [data-testid="message_list"]',
  readMode: 'virtual',
  messageKeyAttr: 'data-message-id',
  titleSelector: '[data-testid="chat_header_title"], header h1',
  isDark: (doc) =>
    doc.documentElement.classList.contains('dark') ||
    doc.documentElement.getAttribute('data-theme') === 'dark' ||
    doc.body.classList.contains('dark'),
};
