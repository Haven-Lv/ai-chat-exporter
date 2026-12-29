import { describe, expect, it } from 'vitest';
import { extractMessageBody } from '../src/core/domToMarkdown';
import { buildSheet } from '../src/core/png';
import { DEFAULT_EXPORT_OPTIONS, loadExportOptions, saveExportOptions } from '../src/core/storage';
import type { ChatTurn, ExportMetadata } from '../src/types';

const meta: ExportMetadata = {
  title: '<script>标题</script>',
  platform: 'ChatGPT',
  exportedAt: '2026-12-29',
  url: 'https://example.com/private',
  turnCount: 4,
};
const options = { ...DEFAULT_EXPORT_OPTIONS, format: 'png' as const, assistantLabel: '小助手' };

function sample(): ChatTurn {
  const el = document.createElement('div');
  el.innerHTML = `<div class="thinking"><strong>思考文本</strong></div>
    <p onclick="alert(1)" style="color:red">正文<button>复制</button></p>
    <pre><code>a &lt; b</code></pre><table><tr><td>单元格</td></tr></table>
    <ol start="3"><li>第三项</li></ol><a href="https://example.com">资料</a>
    <span data-latex="x^2">重复公式</span><script>bad()</script>`;
  const body = extractMessageBody(el, 'assistant', { thinkingSelector: '.thinking' });
  return { index: 3, id: 't', assistant: { id: 'a', role: 'assistant', ...body } };
}

describe('PNG export', () => {
  it('retains structured content without copying page attributes or hidden thoughts', () => {
    const sheet = buildSheet([sample()], meta, options);
    expect(sheet.querySelector('.title')?.textContent).toBe(meta.title);
    expect(sheet.querySelector('.meta')?.textContent).toContain('1 轮对话');
    expect(sheet.querySelector('.label')?.textContent).toBe('小助手');
    expect(sheet.querySelector('pre')?.textContent).toBe('a < b');
    expect(sheet.querySelector('td')?.textContent).toBe('单元格');
    expect(sheet.querySelector('ol')?.start).toBe(3);
    expect(sheet.querySelector('code')?.textContent).toBe('x^2');
    expect(sheet.querySelector('script,button,[onclick],[style],[href]')).toBeNull();
    expect(sheet.textContent).not.toMatch(/思考文本|重复公式|private/);
  });

  it('renders thinking only once when requested', () => {
    const sheet = buildSheet([sample()], meta, { ...options, includeThinking: true });
    expect(sheet.querySelector('.thought')?.textContent).toContain('思考文本');
    expect(sheet.querySelector('.content')?.textContent).not.toContain('思考文本');
  });

  it('remembers PNG selection', () => {
    const before = loadExportOptions();
    try {
      saveExportOptions(options);
      expect(loadExportOptions()).toEqual(options);
    } finally {
      saveExportOptions(before);
    }
  });
});
