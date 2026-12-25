import { afterEach, describe, expect, it } from 'vitest';
import { collectConversation } from '../src/core/collector';
import { matchSite } from '../src/sites';
import { doubaoSite } from '../src/sites/doubao';
import { geminiSite } from '../src/sites/gemini';
import { workbuddySite } from '../src/sites/workbuddy';

afterEach(() => {
  document.body.innerHTML = '';
  document.title = '';
});

describe('site matching and collection', () => {
  it('matches all 5 supported platforms', () => {
    expect(matchSite('https://www.workbuddy.cn/app/conversation/123')?.id).toBe('workbuddy');
    expect(matchSite('https://gemini.google.com/app/abc')?.id).toBe('gemini');
    expect(matchSite('https://chat.deepseek.com/a/chat/s/xyz')?.id).toBe('deepseek');
    expect(matchSite('https://chatgpt.com/c/123')?.id).toBe('chatgpt');
    expect(matchSite('https://www.doubao.com/chat/456')?.id).toBe('doubao');
    expect(matchSite('https://example.com/')).toBeNull();
  });

  it('collects WorkBuddy messages with data-cr-frame-id and sidebar title', async () => {
    document.body.innerHTML = `
      <div class="conversation-sidebar">
        <div class="_selected_1ufy3_20"><span class="_titleStatic_1ufy3_120">用 FretScan 转换吉他谱</span></div>
      </div>
      <div class="cr-message-list">
        <div class="cr-frame" data-cr-frame-id="u-1">
          <div class="cr-self-message">请帮我转换谱子</div>
        </div>
        <div class="cr-frame" data-cr-frame-id="a-1">
          <div class="cr-agent">
            <div class="cr-agent__content">
              <div class="cr-collapse"><div class="cr-collapse__header">已完成 10s</div></div>
              <p>转换完成！</p>
            </div>
            <div class="footer">共消耗 12 积分</div>
          </div>
        </div>
      </div>
    `;

    const res = await collectConversation(document, workbuddySite);
    expect(res.title).toBe('用 FretScan 转换吉他谱');
    expect(res.turns).toHaveLength(1);
    expect(res.turns[0].user?.markdown).toBe('请帮我转换谱子');
    expect(res.turns[0].assistant?.markdown).toBe('转换完成！');
    expect(res.turns[0].assistant?.markdown).not.toContain('积分');
  });

  it('collects Gemini and Doubao conversations cleanly', async () => {
    document.title = '测试问答 - Google Gemini';
    document.body.innerHTML = `
      <user-query><div class="query-text">你好 Gemini</div></user-query>
      <model-response>
        <model-thoughts>内部推理内容</model-thoughts>
        <div class="markdown"><p>你好！有什么可以帮你？</p></div>
        <message-actions><button>复制</button></message-actions>
      </model-response>
    `;
    const g = await collectConversation(document, geminiSite);
    expect(g.title).toBe('测试问答');
    expect(g.turns).toHaveLength(1);
    expect(g.turns[0].assistant?.markdown).toBe('你好！有什么可以帮你？');
    expect(g.turns[0].assistant?.thinkingMarkdown).toBe('内部推理内容');

    document.body.innerHTML = `
      <div data-testid="chat_list_wrapper">
        <div data-testid="send_message" data-message-id="d-u1">你好豆包</div>
        <div data-testid="receive_message" data-message-id="d-a1">
          <div data-testid="think_block">思考过程</div>
          <div data-testid="message_text_content"><p>你好，我是豆包。</p></div>
        </div>
      </div>
    `;
    const d = await collectConversation(document, doubaoSite);
    expect(d.turns).toHaveLength(1);
    expect(d.turns[0].user?.markdown).toBe('你好豆包');
    expect(d.turns[0].assistant?.markdown).toBe('你好，我是豆包。');
    expect(d.turns[0].assistant?.thinkingMarkdown).toBe('思考过程');
  });
});
