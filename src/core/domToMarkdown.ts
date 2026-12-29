import type { SiteConfig } from '../types';

const DEFAULT_NOISE =
  'script, style, noscript, template, button, [role="button"], .sr-only, [data-ace-ignore]';

function getFence(code: string): string {
  const matches = code.match(/`+/g);
  const longest = matches ? Math.max(...matches.map((m) => m.length)) : 0;
  return '`'.repeat(Math.max(3, longest + 1));
}

function detectCodeLanguage(pre: Element, code: Element | null): string {
  const candidates = [
    code?.getAttribute('data-language'),
    pre.getAttribute('data-language'),
    code?.className,
    pre.className,
  ];
  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    const m = /(?:^|\s)(?:language|lang)-([a-zA-Z0-9_+#.-]+)/i.exec(raw);
    if (m) return m[1].toLowerCase();
  }
  const container = pre.closest('.cr-code-block, .md-code-block, code-block, figure, div');
  const langEl = container?.querySelector(
    '.cr-code-block__language, .code-block-decoration span, [class*="language"]',
  );
  const text = langEl?.textContent?.trim() ?? '';
  if (text && /^[a-zA-Z0-9_+#.-]{1,20}$/.test(text) && text.toLowerCase() !== 'copy') {
    return text.toLowerCase();
  }
  return '';
}

export function extractLatex(el: Element): { tex: string; display: boolean } | null {
  const dataMath = el.getAttribute('data-math') || el.getAttribute('data-latex');
  if (dataMath?.trim()) {
    const display =
      el.classList.contains('katex-display') ||
      el.classList.contains('math-block') ||
      el.getAttribute('data-display') === 'true' ||
      el.tagName.toLowerCase() === 'div';
    return { tex: dataMath.trim(), display };
  }
  if (el.classList.contains('katex-display') || el.classList.contains('katex')) {
    const annotation = el.querySelector('annotation[encoding="application/x-tex"]');
    const tex = annotation?.textContent?.trim();
    if (tex) {
      const display =
        el.classList.contains('katex-display') || el.closest('.katex-display') !== null;
      return { tex, display };
    }
  }
  return null;
}

function convertTable(table: Element): string {
  const rows = Array.from(table.querySelectorAll('tr'));
  if (!rows.length) return '';
  const matrix = rows.map((tr) =>
    Array.from(tr.children)
      .filter((cell) => cell.tagName === 'TH' || cell.tagName === 'TD')
      .map((cell) =>
        nodesToMarkdown(Array.from(cell.childNodes), 0)
          .replace(/\n+/g, '<br>')
          .replace(/\|/g, '\\|')
          .trim(),
      ),
  );
  const colCount = Math.max(...matrix.map((r) => r.length), 0);
  if (colCount === 0) return '';
  const pad = (row: string[]) => {
    const out = row.slice();
    while (out.length < colCount) out.push('');
    return `| ${out.join(' | ')} |`;
  };
  const header = pad(matrix[0]);
  const sep = `| ${Array(colCount).fill('---').join(' | ')} |`;
  const body = matrix.slice(1).map(pad);
  return `\n\n${[header, sep, ...body].join('\n')}\n\n`;
}

function convertList(list: Element, depth: number): string {
  const ordered = list.tagName === 'OL';
  const start = Number(list.getAttribute('start') || '1') || 1;
  const items = Array.from(list.children).filter((el) => el.tagName === 'LI');
  const lines = items.map((li, idx) => {
    const indent = '  '.repeat(depth);
    const marker = ordered ? `${start + idx}. ` : '- ';
    const inner = nodesToMarkdown(Array.from(li.childNodes), depth + 1)
      .replace(/^\n+|\n+$/g, '')
      .replace(/\n{3,}/g, '\n\n');
    const indented = inner.replace(/\n(?!$)/g, `\n${indent}  `);
    return `${indent}${marker}${indented}`;
  });
  return depth === 0 ? `\n\n${lines.join('\n')}\n\n` : `\n${lines.join('\n')}`;
}

function nodeToMarkdown(node: Node, listDepth: number): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent ?? '').replace(/\u00a0/g, ' ');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  // Math formulas (KaTeX / MathJax / data-math)
  const math = extractLatex(el);
  if (math) {
    return math.display ? `\n\n$$\n${math.tex}\n$$\n\n` : `$${math.tex}$`;
  }

  // Skip hidden/decorative nodes (after checking KaTeX above)
  if (
    tag === 'svg' ||
    tag === 'script' ||
    tag === 'style' ||
    tag === 'button' ||
    el.getAttribute('aria-hidden') === 'true'
  ) {
    return '';
  }

  if (tag === 'br') return '\n';
  if (tag === 'hr') return '\n\n---\n\n';

  if (tag === 'pre') {
    const codeEl = el.querySelector('code');
    const rawCode = (codeEl?.textContent ?? el.textContent ?? '').replace(/\n$/, '');
    const lang = detectCodeLanguage(el, codeEl);
    const fence = getFence(rawCode);
    return `\n\n${fence}${lang}\n${rawCode}\n${fence}\n\n`;
  }

  if (tag === 'code') {
    const text = el.textContent ?? '';
    if (!text) return '';
    if (text.includes('`')) return `\`\` ${text} \`\``;
    return `\`${text}\``;
  }

  if (tag === 'img') {
    const src = el.getAttribute('src') || '';
    if (!src) return '';
    const alt = (el.getAttribute('alt') || 'image').replace(/\]/g, '\\]');
    return `![${alt}](${src})`;
  }

  if (tag === 'a') {
    const href = el.getAttribute('href') || '';
    const label = nodesToMarkdown(Array.from(el.childNodes), listDepth).trim();
    if (!href || href.startsWith('javascript:')) return label;
    return label ? `[${label}](${href})` : href;
  }

  if (tag === 'table') return convertTable(el);
  if (tag === 'ul' || tag === 'ol') return convertList(el, listDepth);

  const inner = nodesToMarkdown(Array.from(el.childNodes), listDepth);

  if (tag === 'strong' || tag === 'b') {
    const t = inner.trim();
    return t ? `**${t}**` : '';
  }
  if (tag === 'em' || tag === 'i') {
    const t = inner.trim();
    return t ? `*${t}*` : '';
  }
  if (tag === 'del' || tag === 's') {
    const t = inner.trim();
    return t ? `~~${t}~~` : '';
  }
  if (/^h[1-6]$/.test(tag)) {
    const level = Number(tag[1]);
    const t = inner.trim();
    return t ? `\n\n${'#'.repeat(level)} ${t}\n\n` : '';
  }
  if (tag === 'blockquote') {
    const lines = inner
      .trim()
      .split('\n')
      .map((line) => `> ${line}`);
    return lines.length ? `\n\n${lines.join('\n')}\n\n` : '';
  }
  if (tag === 'p' || tag === 'section' || tag === 'article') {
    const t = inner.trim();
    return t ? `\n\n${t}\n\n` : '';
  }
  if (tag === 'div') {
    const t = inner.trim();
    if (!t) return '';
    // Keep block divs separated without exploding whitespace
    return `\n${t}\n`;
  }

  return inner;
}

function nodesToMarkdown(nodes: readonly Node[], listDepth: number): string {
  return nodes.map((n) => nodeToMarkdown(n, listDepth)).join('');
}

export function cleanMarkdown(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function stripNoise(root: Element, noiseSelector?: string): void {
  const combined = [DEFAULT_NOISE, noiseSelector].filter(Boolean).join(', ');
  try {
    root.querySelectorAll(combined).forEach((el) => el.remove());
  } catch {
    root.querySelectorAll(DEFAULT_NOISE).forEach((el) => el.remove());
  }
}

export function elementToMarkdown(el: Element, noiseSelector?: string): string {
  const clone = el.cloneNode(true) as Element;
  stripNoise(clone, noiseSelector);
  return cleanMarkdown(nodeToMarkdown(clone, 0));
}

export interface ExtractedMessageBody {
  readonly imageBody: Element;
  readonly imageThinking: readonly Element[];
  readonly markdown: string;
  readonly html: string;
  readonly thinkingMarkdown: string;
  readonly thinkingHtml: string;
  readonly preview: string;
}

export function extractMessageBody(
  el: Element,
  role: 'user' | 'assistant',
  site: Pick<SiteConfig, 'thinkingSelector' | 'noiseSelector'>,
): ExtractedMessageBody {
  const clone = el.cloneNode(true) as Element;
  const imageThinking: Element[] = [];
  const thinkingPartsMd: string[] = [];
  const thinkingPartsHtml: string[] = [];

  if (role === 'assistant' && site.thinkingSelector) {
    try {
      const thoughtNodes = Array.from(clone.querySelectorAll(site.thinkingSelector)).filter(
        (node) => {
          // Avoid duplicating nested matches inside an outer matched thinking container
          let p = node.parentElement;
          while (p && p !== clone) {
            if (p.matches(site.thinkingSelector!)) return false;
            p = p.parentElement;
          }
          return true;
        },
      );
      for (const thought of thoughtNodes) {
        const thoughtClone = thought.cloneNode(true) as Element;
        stripNoise(thoughtClone, site.noiseSelector);
        const md = cleanMarkdown(nodeToMarkdown(thoughtClone, 0));
        if (md) {
          imageThinking.push(thoughtClone);
          thinkingPartsMd.push(md);
          thinkingPartsHtml.push(thoughtClone.innerHTML);
        }
        thought.remove();
      }
    } catch {
      // Invalid site selector should never break export
    }
  }

  stripNoise(clone, site.noiseSelector);
  const markdown = cleanMarkdown(nodeToMarkdown(clone, 0));
  const preview = markdown.replace(/\s+/g, ' ').slice(0, 140);

  return {
    markdown,
    imageBody: clone,
    imageThinking,
    html: clone.innerHTML,
    thinkingMarkdown: thinkingPartsMd.join('\n\n'),
    thinkingHtml: thinkingPartsHtml.join('<hr />'),
    preview,
  };
}
