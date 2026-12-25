import type { ChatTurn, ExportMetadata, ExportOptions } from '../types';

export function sanitizeFilename(name: string): string {
  const cleaned = name
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return cleaned || 'ai-chat-export';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatMarkdown(
  turns: readonly ChatTurn[],
  meta: ExportMetadata,
  options: ExportOptions,
): string {
  const lines: string[] = [
    `# ${meta.title}`,
    '',
    `- **来源**：[${meta.platform}](${meta.url})`,
    `- **导出时间**：${meta.exportedAt}`,
    `- **对话轮次**：${turns.length}`,
    '',
    '---',
  ];

  turns.forEach((turn, idx) => {
    const promptLine = turn.user?.preview?.replace(/\n+/g, ' ').slice(0, 80);
    const heading =
      options.usePromptAsHeading && promptLine ? `## ${idx + 1}. ${promptLine}` : `## Turn ${idx + 1}`;
    lines.push('', heading);

    if (turn.user && !options.usePromptAsHeading) {
      lines.push('', `### ${options.userLabel}`, '', turn.user.markdown);
    } else if (turn.user && options.usePromptAsHeading && turn.user.markdown.length > 80) {
      lines.push('', `### ${options.userLabel}`, '', turn.user.markdown);
    }

    if (turn.assistant) {
      lines.push('', `### ${options.assistantLabel}`);
      if (options.includeThinking && turn.assistant.thinkingMarkdown) {
        lines.push(
          '',
          '<details>',
          '<summary>思考与执行过程</summary>',
          '',
          turn.assistant.thinkingMarkdown,
          '',
          '</details>',
        );
      }
      if (turn.assistant.markdown) {
        lines.push('', turn.assistant.markdown);
      }
    }

    lines.push('', '---');
  });

  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

export function formatJson(
  turns: readonly ChatTurn[],
  meta: ExportMetadata,
  options: ExportOptions,
): string {
  const payload = {
    format: 'ai-chat-exporter.v1',
    metadata: meta,
    options: {
      includeThinking: options.includeThinking,
      userLabel: options.userLabel,
      assistantLabel: options.assistantLabel,
    },
    turns: turns.map((t, idx) => ({
      turn: idx + 1,
      user: t.user?.markdown ?? '',
      ...(options.includeThinking && t.assistant?.thinkingMarkdown
        ? { thinking: t.assistant.thinkingMarkdown }
        : {}),
      assistant: t.assistant?.markdown ?? '',
    })),
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function buildPrintableHtml(
  turns: readonly ChatTurn[],
  meta: ExportMetadata,
  options: ExportOptions,
): string {
  const body = turns
    .map((turn, idx) => {
      const userBlock = turn.user
        ? `<section class="msg user">
            <div class="role">${escapeHtml(options.userLabel)} · #${idx + 1}</div>
            <div class="content">${turn.user.html || escapeHtml(turn.user.markdown).replace(/\n/g, '<br>')}</div>
          </section>`
        : '';

      const thinkingBlock =
        options.includeThinking && turn.assistant?.thinkingHtml
          ? `<details class="thinking" open>
              <summary>思考与执行过程</summary>
              <div class="thinking-body">${turn.assistant.thinkingHtml}</div>
            </details>`
          : '';

      const assistantBlock = turn.assistant
        ? `<section class="msg assistant">
            <div class="role">${escapeHtml(options.assistantLabel)}</div>
            ${thinkingBlock}
            <div class="content">${turn.assistant.html || escapeHtml(turn.assistant.markdown).replace(/\n/g, '<br>')}</div>
          </section>`
        : '';

      return `<article class="turn">${userBlock}${assistantBlock}</article>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(meta.title)}</title>
<style>
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    color: #1f2937;
    background: #fff;
    line-height: 1.65;
    max-width: 820px;
    margin: 0 auto;
    padding: 28px 24px 48px;
    font-size: 14px;
  }
  header { border-bottom: 2px solid #e5e7eb; padding-bottom: 14px; margin-bottom: 24px; }
  header h1 { margin: 0 0 8px; font-size: 22px; color: #111827; }
  .meta { color: #6b7280; font-size: 12px; display: flex; flex-wrap: wrap; gap: 14px; }
  .meta a { color: #2563eb; text-decoration: none; word-break: break-all; }
  .turn { margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #e5e7eb; }
  .msg { margin-bottom: 14px; }
  .role { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 6px; }
  .user .role { color: #2563eb; }
  .assistant .role { color: #059669; }
  .user .content { background: #f3f4f6; padding: 10px 14px; border-radius: 8px; }
  .thinking { background: #f9fafb; border-left: 3px solid #9ca3af; padding: 8px 12px; margin-bottom: 12px; border-radius: 4px; color: #4b5563; font-size: 13px; }
  .thinking summary { font-weight: 600; cursor: pointer; margin-bottom: 6px; }
  pre { background: #f3f4f6; padding: 12px; border-radius: 6px; overflow-x: auto; font-size: 12.5px; line-height: 1.5; white-space: pre-wrap; word-break: break-word; }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.92em; background: #f3f4f6; padding: 1px 4px; border-radius: 3px; }
  pre code { background: transparent; padding: 0; }
  table { border-collapse: collapse; width: 100%; margin: 12px 0; font-size: 13px; }
  th, td { border: 1px solid #d1d5db; padding: 6px 10px; text-align: left; }
  th { background: #f9fafb; }
  img { max-width: 100%; height: auto; border-radius: 6px; }
  blockquote { border-left: 3px solid #d1d5db; margin: 10px 0; padding: 2px 12px; color: #4b5563; }
  @media print {
    body { padding: 0; max-width: none; }
    .turn { break-inside: avoid-page; }
    pre, blockquote, table { break-inside: avoid; }
  }
</style>
</head>
<body>
  <header>
    <h1>${escapeHtml(meta.title)}</h1>
    <div class="meta">
      <span>平台：${escapeHtml(meta.platform)}</span>
      <span>时间：${escapeHtml(meta.exportedAt)}</span>
      <span>轮次：${turns.length}</span>
      <a href="${escapeHtml(meta.url)}">${escapeHtml(meta.url)}</a>
    </div>
  </header>
  ${body}
</body>
</html>`;
}

export function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportAsPdf(
  turns: readonly ChatTurn[],
  meta: ExportMetadata,
  options: ExportOptions,
): void {
  const html = buildPrintableHtml(turns, meta, options);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');

  let finished = false;
  const cleanup = () => {
    if (finished) return;
    finished = true;
    iframe.remove();
    URL.revokeObjectURL(blobUrl);
  };

  iframe.addEventListener(
    'load',
    () => {
      setTimeout(() => {
        try {
          const win = iframe.contentWindow;
          if (!win) throw new Error('iframe unavailable');
          win.focus();
          win.print();
          setTimeout(cleanup, 1500);
        } catch {
          cleanup();
          triggerDownload(
            `${sanitizeFilename(meta.title)}.print.html`,
            html,
            'text/html;charset=utf-8',
          );
        }
      }, 200);
    },
    { once: true },
  );

  iframe.addEventListener(
    'error',
    () => {
      cleanup();
      triggerDownload(
        `${sanitizeFilename(meta.title)}.print.html`,
        html,
        'text/html;charset=utf-8',
      );
    },
    { once: true },
  );

  iframe.src = blobUrl;
  (document.documentElement || document.body).appendChild(iframe);
}
