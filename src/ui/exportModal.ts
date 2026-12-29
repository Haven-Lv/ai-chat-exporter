import {
  exportAsPdf,
  formatJson,
  formatMarkdown,
  sanitizeFilename,
  triggerDownload,
} from '../core/formatters';
import { renderPngs } from '../core/png';
import { loadExportOptions, saveExportOptions } from '../core/storage';
import type { ChatTurn, ExportFormat, ExportMetadata, ExportOptions, SiteConfig } from '../types';

export interface ModalInput {
  readonly site: SiteConfig;
  readonly title: string;
  readonly turns: readonly ChatTurn[];
  readonly hasAnyThinking: boolean;
  readonly onRecollectWithExpand?: () => Promise<{
    title: string;
    turns: readonly ChatTurn[];
    hasAnyThinking: boolean;
  }>;
}

export function openExportModal(initial: ModalInput): void {
  const existing = document.getElementById('ace-modal-host');
  if (existing) existing.dispatchEvent(new Event('ace-close'));

  const host = document.createElement('div');
  host.id = 'ace-modal-host';
  host.setAttribute('data-ace-ignore', 'true');
  const shadow = host.attachShadow({ mode: 'open' });

  const dark = initial.site.isDark
    ? initial.site.isDark(document)
    : window.matchMedia?.('(prefers-color-scheme: dark)').matches;

  let currentTitle = initial.title;
  let currentTurns = initial.turns;
  let currentHasThinking = initial.hasAnyThinking;
  let selectedIds = new Set(currentTurns.map((t) => t.id));
  let options: ExportOptions = loadExportOptions();

  const style = document.createElement('style');
  style.textContent = `
    :host {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    .backdrop {
      position: fixed;
      inset: 0;
      z-index: 2147483645;
      background: rgba(0, 0, 0, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      backdrop-filter: blur(3px);
    }
    .dialog {
      width: min(620px, 100%);
      max-height: min(86vh, 760px);
      display: flex;
      flex-direction: column;
      border-radius: 14px;
      background: ${dark ? '#18181b' : '#ffffff'};
      color: ${dark ? '#f4f4f5' : '#18181b'};
      border: 1px solid ${dark ? '#27272a' : '#e4e4e7'};
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.3);
      overflow: hidden;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 18px;
      border-bottom: 1px solid ${dark ? '#27272a' : '#e4e4e7'};
    }
    .title-wrap { min-width: 0; }
    .title { font-size: 15px; font-weight: 600; margin: 0; }
    .subtitle {
      font-size: 12px;
      color: ${dark ? '#a1a1aa' : '#71717a'};
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .close-btn {
      border: none;
      background: transparent;
      color: ${dark ? '#a1a1aa' : '#71717a'};
      font-size: 20px;
      line-height: 1;
      cursor: pointer;
      padding: 4px 8px;
      border-radius: 6px;
    }
    .close-btn:hover { background: ${dark ? '#27272a' : '#f4f4f5'}; }
    .body {
      padding: 14px 18px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .section-label {
      font-size: 12px;
      font-weight: 600;
      color: ${dark ? '#a1a1aa' : '#52525b'};
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .formats {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 8px;
    }
    @media (max-width: 560px) { .formats { grid-template-columns: repeat(2, 1fr); } }
    .png-preview { width:100%; display:block; margin:12px 0 24px; border:1px solid #94a3b855; }
    .fmt-btn {
      padding: 10px 8px;
      border-radius: 10px;
      border: 1.5px solid ${dark ? '#27272a' : '#e4e4e7'};
      background: ${dark ? '#27272a' : '#fafafa'};
      color: inherit;
      cursor: pointer;
      text-align: left;
      transition: border-color 0.15s, background 0.15s;
    }
    .fmt-btn.active {
      border-color: ${initial.site.brandColor};
      background: ${dark ? 'rgba(37, 99, 235, 0.16)' : 'rgba(37, 99, 235, 0.08)'};
    }
    .fmt-name { font-size: 13px; font-weight: 600; }
    .fmt-desc { font-size: 11px; color: ${dark ? '#a1a1aa' : '#71717a'}; margin-top: 2px; }
    .options {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 10px 12px;
      border-radius: 10px;
      background: ${dark ? '#202024' : '#f8fafc'};
      border: 1px solid ${dark ? '#27272a' : '#e4e4e7'};
    }
    .check-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
    }
    .check-row label {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
    }
    .mini-btn {
      border: 1px solid ${dark ? '#3f3f46' : '#d4d4d8'};
      background: ${dark ? '#27272a' : '#ffffff'};
      color: inherit;
      font-size: 11.5px;
      padding: 3px 8px;
      border-radius: 6px;
      cursor: pointer;
    }
    .mini-btn:hover { border-color: ${initial.site.brandColor}; }
    .speakers {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-top: 2px;
    }
    .speakers input {
      width: 100%;
      box-sizing: border-box;
      padding: 6px 8px;
      font-size: 12.5px;
      border-radius: 6px;
      border: 1px solid ${dark ? '#3f3f46' : '#d4d4d8'};
      background: ${dark ? '#18181b' : '#ffffff'};
      color: inherit;
    }
    .turn-list {
      max-height: 220px;
      overflow-y: auto;
      border: 1px solid ${dark ? '#27272a' : '#e4e4e7'};
      border-radius: 10px;
      divide-y: 1px solid;
    }
    .turn-item {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 8px 10px;
      border-bottom: 1px solid ${dark ? '#27272a' : '#f4f4f5'};
      font-size: 12.5px;
      cursor: pointer;
    }
    .turn-item:last-child { border-bottom: none; }
    .turn-item:hover { background: ${dark ? '#27272a' : '#f8fafc'}; }
    .turn-text {
      flex: 1;
      min-width: 0;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      line-height: 1.45;
    }
    .badge {
      font-size: 10.5px;
      padding: 1px 6px;
      border-radius: 999px;
      background: ${dark ? '#27272a' : '#e4e4e7'};
      color: ${dark ? '#a1a1aa' : '#52525b'};
      flex-shrink: 0;
    }
    .footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 12px 18px;
      border-top: 1px solid ${dark ? '#27272a' : '#e4e4e7'};
    }
    .footer-right { display: flex; gap: 8px; }
    .btn {
      padding: 8px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      border: 1px solid ${dark ? '#3f3f46' : '#d4d4d8'};
      background: ${dark ? '#27272a' : '#ffffff'};
      color: inherit;
    }
    .btn.primary {
      background: ${initial.site.brandColor};
      border-color: ${initial.site.brandColor};
      color: #ffffff;
    }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .toast { font-size: 12px; color: ${dark ? '#a1a1aa' : '#52525b'}; }
  `;

  const backdrop = document.createElement('div');
  backdrop.className = 'backdrop';

  const controller = new AbortController();
  const urls: string[] = [];
  const clearPreview = () => urls.splice(0).forEach((url) => URL.revokeObjectURL(url));
  const close = () => {
    controller.abort();
    clearPreview();
    document.removeEventListener('keydown', onKey);
    host.remove();
  };
  host.addEventListener('ace-close', close, { once: true });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  const dialog = document.createElement('div');
  dialog.className = 'dialog';

  const render = () => {
    const selectedTurns = currentTurns.filter((t) => selectedIds.has(t.id));
    dialog.replaceChildren();

    // Header
    const header = document.createElement('div');
    header.className = 'header';
    const titleWrap = document.createElement('div');
    titleWrap.className = 'title-wrap';
    const titleEl = document.createElement('div');
    titleEl.className = 'title';
    titleEl.textContent = `导出对话 · ${initial.site.label}`;
    const subtitleEl = document.createElement('div');
    subtitleEl.className = 'subtitle';
    subtitleEl.textContent = `${currentTitle}（共 ${currentTurns.length} 轮）`;
    titleWrap.append(titleEl, subtitleEl);
    header.appendChild(titleWrap);
    const closeBtn = document.createElement('button');
    closeBtn.className = 'close-btn';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', close);
    header.appendChild(closeBtn);

    // Body
    const body = document.createElement('div');
    body.className = 'body';

    // Format selector
    const fmtSection = document.createElement('div');
    const fmtLabel = document.createElement('div');
    fmtLabel.className = 'section-label';
    const fmtLabelSpan = document.createElement('span');
    fmtLabelSpan.textContent = '导出格式';
    fmtLabel.appendChild(fmtLabelSpan);
    fmtSection.appendChild(fmtLabel);
    const fmtGrid = document.createElement('div');
    fmtGrid.className = 'formats';
    const formats: Array<{ id: ExportFormat; name: string; desc: string }> = [
      { id: 'markdown', name: 'Markdown', desc: '代码块、表格、公式' },
      { id: 'json', name: 'JSON', desc: '结构化数据备份' },
      { id: 'pdf', name: 'PDF', desc: '打印或另存 PDF' },
      { id: 'png', name: 'PNG 长图', desc: '预览、复制或下载' },
    ];
    for (const f of formats) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `fmt-btn${options.format === f.id ? ' active' : ''}`;
      const nameDiv = document.createElement('div');
      nameDiv.className = 'fmt-name';
      nameDiv.textContent = f.name;
      const descDiv = document.createElement('div');
      descDiv.className = 'fmt-desc';
      descDiv.textContent = f.desc;
      b.append(nameDiv, descDiv);
      b.addEventListener('click', () => {
        options = { ...options, format: f.id };
        saveExportOptions(options);
        render();
      });
      fmtGrid.appendChild(b);
    }
    fmtSection.appendChild(fmtGrid);
    body.appendChild(fmtSection);

    // Options
    const optBox = document.createElement('div');
    optBox.className = 'options';

    const thinkRow = document.createElement('div');
    thinkRow.className = 'check-row';
    const thinkLabel = document.createElement('label');
    const thinkCb = document.createElement('input');
    thinkCb.type = 'checkbox';
    thinkCb.checked = options.includeThinking;
    thinkCb.addEventListener('change', () => {
      options = { ...options, includeThinking: thinkCb.checked };
      saveExportOptions(options);
      render();
    });
    thinkLabel.append(
      thinkCb,
      document.createTextNode(
        currentHasThinking ? '包含思考与执行过程（已检测到）' : '包含思考与执行过程',
      ),
    );
    thinkRow.appendChild(thinkLabel);

    if (initial.site.expandTriggerSelector && initial.onRecollectWithExpand) {
      const expandBtn = document.createElement('button');
      expandBtn.type = 'button';
      expandBtn.className = 'mini-btn';
      expandBtn.textContent = '自动展开折叠过程并重采';
      expandBtn.addEventListener('click', async () => {
        expandBtn.disabled = true;
        expandBtn.textContent = '展开采集中...';
        try {
          const next = await initial.onRecollectWithExpand!();
          currentTitle = next.title;
          currentTurns = next.turns;
          currentHasThinking = next.hasAnyThinking;
          selectedIds = new Set(currentTurns.map((t) => t.id));
          options = { ...options, includeThinking: true };
          saveExportOptions(options);
        } finally {
          render();
        }
      });
      thinkRow.appendChild(expandBtn);
    }
    optBox.appendChild(thinkRow);

    const headingRow = document.createElement('div');
    headingRow.className = 'check-row';
    const headingLabel = document.createElement('label');
    const headingCb = document.createElement('input');
    headingCb.type = 'checkbox';
    headingCb.checked = options.usePromptAsHeading;
    headingCb.addEventListener('change', () => {
      options = { ...options, usePromptAsHeading: headingCb.checked };
      saveExportOptions(options);
    });
    headingLabel.append(headingCb, document.createTextNode('Markdown 中用用户提问作为每轮标题'));
    headingRow.appendChild(headingLabel);
    if (options.format === 'markdown') optBox.appendChild(headingRow);

    const speakers = document.createElement('div');
    speakers.className = 'speakers';
    const userInput = document.createElement('input');
    userInput.placeholder = '用户名称（默认：用户）';
    userInput.value = options.userLabel;
    userInput.addEventListener('input', () => {
      options = { ...options, userLabel: userInput.value.trim() || '用户' };
      saveExportOptions(options);
    });
    const assistInput = document.createElement('input');
    assistInput.placeholder = '助手名称（默认：助手）';
    assistInput.value = options.assistantLabel;
    assistInput.addEventListener('input', () => {
      options = { ...options, assistantLabel: assistInput.value.trim() || '助手' };
      saveExportOptions(options);
    });
    speakers.append(userInput, assistInput);
    optBox.appendChild(speakers);
    body.appendChild(optBox);

    // Turn selection
    const turnSection = document.createElement('div');
    const turnHeader = document.createElement('div');
    turnHeader.className = 'section-label';
    const countSpan = document.createElement('span');
    countSpan.textContent = `选择导出轮次（已选 ${selectedTurns.length} / ${currentTurns.length}）`;
    const toggleAllBtn = document.createElement('button');
    toggleAllBtn.type = 'button';
    toggleAllBtn.className = 'mini-btn';
    toggleAllBtn.textContent = selectedTurns.length === currentTurns.length ? '取消全选' : '全选';
    toggleAllBtn.addEventListener('click', () => {
      selectedIds =
        selectedIds.size === currentTurns.length
          ? new Set()
          : new Set(currentTurns.map((t) => t.id));
      render();
    });
    turnHeader.append(countSpan, toggleAllBtn);
    turnSection.appendChild(turnHeader);

    const list = document.createElement('div');
    list.className = 'turn-list';
    currentTurns.forEach((turn, idx) => {
      const row = document.createElement('label');
      row.className = 'turn-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = selectedIds.has(turn.id);
      cb.addEventListener('change', () => {
        if (cb.checked) selectedIds.add(turn.id);
        else selectedIds.delete(turn.id);
        render();
      });
      const text = document.createElement('span');
      text.className = 'turn-text';
      text.textContent = `#${idx + 1} ${turn.user?.preview || turn.assistant?.preview || '(空消息)'}`;
      row.append(cb, text);
      if (turn.assistant?.thinkingMarkdown) {
        const badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = '含思考';
        row.appendChild(badge);
      }
      list.appendChild(row);
    });
    turnSection.appendChild(list);
    body.appendChild(turnSection);

    // Footer
    const footer = document.createElement('div');
    footer.className = 'footer';
    const toast = document.createElement('span');
    toast.className = 'toast';
    toast.textContent = '';

    const actions = document.createElement('div');
    actions.className = 'footer-right';

    const buildMeta = (): ExportMetadata => ({
      title: currentTitle,
      platform: initial.site.label,
      url: location.href,
      exportedAt: new Date().toLocaleString('zh-CN', { hour12: false }),
      turnCount: selectedTurns.length,
    });

    if (options.format === 'markdown' || options.format === 'json') {
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn';
      copyBtn.textContent = '复制内容';
      copyBtn.disabled = selectedTurns.length === 0;
      copyBtn.addEventListener('click', async () => {
        const meta = buildMeta();
        const content =
          options.format === 'markdown'
            ? formatMarkdown(selectedTurns, meta, options)
            : formatJson(selectedTurns, meta, options);
        try {
          await navigator.clipboard.writeText(content);
          toast.textContent = '已复制到剪贴板';
        } catch {
          toast.textContent = '剪贴板权限受限，请直接点击导出文件';
        }
      });
      actions.appendChild(copyBtn);
    }

    const exportBtn = document.createElement('button');
    exportBtn.type = 'button';
    exportBtn.className = 'btn primary';
    exportBtn.textContent =
      options.format === 'png'
        ? '预览长图'
        : options.format === 'pdf'
          ? '打印 / 另存 PDF'
          : options.format === 'markdown'
            ? '下载 .md'
            : '下载 .json';
    exportBtn.disabled = selectedTurns.length === 0;
    exportBtn.addEventListener('click', async () => {
      const meta = buildMeta();
      const baseName = sanitizeFilename(currentTitle);
      if (options.format === 'png') {
        body.inert = true;
        exportBtn.disabled = true;
        exportBtn.textContent = '生成中…';
        try {
          const pages = await renderPngs(selectedTurns, meta, options, controller.signal);
          if (!host.isConnected) return;
          body.replaceChildren();
          actions.replaceChildren();
          body.scrollTop = 0;
          const back = document.createElement('button');
          back.className = 'btn';
          back.textContent = '返回调整';
          back.onclick = () => {
            clearPreview();
            render();
          };
          actions.append(back);
          toast.textContent =
            pages.length > 1 ? '已分为 ' + pages.length + ' 张，请逐张保存' : 'PNG · 1640 像素宽';
          pages.forEach((page, index) => {
            const url = URL.createObjectURL(page);
            urls.push(url);
            const img = document.createElement('img');
            img.className = 'png-preview';
            img.alt = '长图预览 ' + (index + 1);
            img.src = url;
            const row = document.createElement('div');
            row.className = 'footer-right';
            const copy = document.createElement('button');
            copy.className = 'btn';
            copy.textContent = '复制图片';
            copy.onclick = async () => {
              try {
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': page })]);
                toast.textContent = '已复制图片';
              } catch {
                toast.textContent = '无法复制，请下载图片';
              }
            };
            const save = document.createElement('button');
            save.className = 'btn primary';
            save.textContent = pages.length > 1 ? '下载第 ' + (index + 1) + ' 张' : '下载 PNG';
            save.onclick = () => {
              const a = document.createElement('a');
              a.href = url;
              a.download =
                baseName +
                (pages.length > 1 ? '-' + String(index + 1).padStart(3, '0') : '') +
                '.png';
              a.click();
            };
            row.append(copy, save);
            body.append(row, img);
          });
        } catch {
          if (!controller.signal.aborted) {
            toast.textContent = '长图生成失败，请减少轮次或换用其他格式';
            exportBtn.disabled = false;
            exportBtn.textContent = '预览长图';
          }
        } finally {
          body.inert = false;
        }
        return;
      }
      if (options.format === 'markdown') {
        triggerDownload(
          `${baseName}.md`,
          formatMarkdown(selectedTurns, meta, options),
          'text/markdown;charset=utf-8',
        );
      } else if (options.format === 'json') {
        triggerDownload(
          `${baseName}.json`,
          formatJson(selectedTurns, meta, options),
          'application/json;charset=utf-8',
        );
      } else {
        exportAsPdf(selectedTurns, meta, options);
      }
      close();
    });

    actions.appendChild(exportBtn);
    footer.append(toast, actions);

    dialog.append(header, body, footer);
  };

  render();
  backdrop.appendChild(dialog);
  shadow.append(style, backdrop);
  (document.documentElement || document.body).appendChild(host);
}
