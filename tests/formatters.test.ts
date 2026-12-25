import { describe, expect, it } from 'vitest';
import { buildPrintableHtml, formatJson, formatMarkdown } from '../src/core/formatters';
import type { ChatTurn, ExportMetadata, ExportOptions } from '../src/types';

const meta: ExportMetadata = {
  title: '测试会话',
  platform: 'WorkBuddy',
  url: 'https://www.workbuddy.cn/app/conversation/123',
  exportedAt: '2026-12-25 15:00:00',
  turnCount: 1,
};

const turns: ChatTurn[] = [
  {
    index: 1,
    id: 'u-1',
    user: {
      id: 'user:u-1',
      role: 'user',
      markdown: '帮我总结一下要点',
      preview: '帮我总结一下要点',
      thinkingMarkdown: '',
      html: '<p>帮我总结一下要点</p>',
      thinkingHtml: '',
    },
    assistant: {
      id: 'assistant:a-1',
      role: 'assistant',
      markdown: '1. 第一点\n2. 第二点',
      preview: '1. 第一点 2. 第二点',
      thinkingMarkdown: '思考：先拆解问题再列出要点',
      html: '<ol><li>第一点</li><li>第二点</li></ol>',
      thinkingHtml: '<p>思考：先拆解问题再列出要点</p>',
    },
  },
];

const baseOptions: ExportOptions = {
  format: 'markdown',
  includeThinking: false,
  usePromptAsHeading: false,
  userLabel: '用户',
  assistantLabel: '助手',
};

describe('formatters', () => {
  it('excludes thinking in Markdown by default and includes details block when enabled', () => {
    const clean = formatMarkdown(turns, meta, baseOptions);
    expect(clean).toContain('# 测试会话');
    expect(clean).toContain('1. 第一点');
    expect(clean).not.toContain('思考：先拆解问题');

    const withThinking = formatMarkdown(turns, meta, { ...baseOptions, includeThinking: true });
    expect(withThinking).toContain('<details>');
    expect(withThinking).toContain('思考：先拆解问题再列出要点');
  });

  it('produces valid JSON with optional thinking field', () => {
    const parsed = JSON.parse(formatJson(turns, meta, { ...baseOptions, includeThinking: true }));
    expect(parsed.format).toBe('ai-chat-exporter.v1');
    expect(parsed.turns).toHaveLength(1);
    expect(parsed.turns[0].thinking).toContain('先拆解问题');
  });

  it('generates clean printable HTML for PDF export', () => {
    const html = buildPrintableHtml(turns, meta, { ...baseOptions, includeThinking: true });
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('测试会话');
    expect(html).toContain('思考与执行过程');
  });
});
