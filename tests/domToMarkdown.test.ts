import { describe, expect, it } from 'vitest';
import { elementToMarkdown, extractMessageBody } from '../src/core/domToMarkdown';
import { workbuddySite } from '../src/sites/workbuddy';

describe('domToMarkdown', () => {
  it('converts headings, code blocks with language, tables, lists and LaTeX', () => {
    const div = document.createElement('div');
    div.innerHTML = `
      <h2>结果汇总</h2>
      <p>核心公式：<span class="katex"><annotation encoding="application/x-tex">E = mc^2</annotation></span></p>
      <div class="cr-code-block">
        <span class="cr-code-block__language">typescript</span>
        <button>复制</button>
        <pre><code>const x = 1;\nconsole.log(x);</code></pre>
      </div>
      <table>
        <thead><tr><th>字段</th><th>说明</th></tr></thead>
        <tbody><tr><td>a | b</td><td>测试</td></tr></tbody>
      </table>
      <ul><li>第一项</li><li>第二项</li></ul>
    `;

    const md = elementToMarkdown(div);
    expect(md).toContain('## 结果汇总');
    expect(md).toContain('$E = mc^2$');
    expect(md).toContain('```typescript\nconst x = 1;\nconsole.log(x);\n```');
    expect(md).toContain('| 字段 | 说明 |');
    expect(md).toContain('| a \\| b | 测试 |');
    expect(md).toContain('- 第一项\n- 第二项');
    expect(md).not.toContain('复制');
  });

  it('separates WorkBuddy thinking & collapsed process blocks from final answer', () => {
    const el = document.createElement('div');
    el.innerHTML = `
      <div class="cr-collapse cr-collapse--completed">
        <div class="cr-collapse__header">已完成 20m 59s</div>
        <div class="cr-collapse__content">
          <div class="cr-reasoning">先下载 Skill 再转换乐谱</div>
        </div>
      </div>
      <p>三件事都完成了。</p>
    `;

    const body = extractMessageBody(el, 'assistant', workbuddySite);
    expect(body.markdown).toBe('三件事都完成了。');
    expect(body.thinkingMarkdown).toContain('先下载 Skill 再转换乐谱');
    expect(body.markdown).not.toContain('已完成 20m 59s');
  });
});
