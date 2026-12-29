import type { ChatTurn, ExportMetadata, ExportOptions } from '../types';
import { extractLatex } from './domToMarkdown';

const WIDTH = 820;
const SCALE = 2;
// Keep each canvas below 16 megapixels, including continuation margins.
const MAX_HEIGHT = 4600;
const styles = `
.sheet { width:${WIDTH}px; box-sizing:border-box; padding:42px 44px; background:white; color:#202936;
  font:20px/1.75 Georgia,"Microsoft YaHei",sans-serif; overflow-wrap:anywhere; text-align:left; }
.sheet * { box-sizing:border-box; }
header { padding-bottom:24px; border-bottom:2px solid #dce3ea; }
.title { font-size:40px; line-height:1.35; font-weight:bold; color:#101828; margin-bottom:14px; }
.meta { color:#64748b; font:16px/1.6 "Segoe UI","Microsoft YaHei",sans-serif; }
article { padding:28px 0 6px; }
article + article { border-top:1px solid #dce3ea; }
.turn { font:bold 16px/1.5 "Segoe UI","Microsoft YaHei",sans-serif; letter-spacing:1px; color:#64748b; }
section { margin:16px 0 26px; }
.label { font-weight:bold; margin-bottom:8px; color:#1d4ed8; }
.answer .label { color:#047857; }
.content { border-left:3px solid #bfdbfe; padding-left:18px; }
.answer .content { border-color:#a7dfcf; }
.thought { padding:12px 16px; background:#f4f6f9; font-size:17px; color:#536174; margin-bottom:16px; }
p,ul,ol,pre,blockquote,table,h1,h2,h3,h4,h5,h6 { margin:14px 0; }
.content > :first-child,td > :first-child { margin-top:0; }
.content > :last-child,td > :last-child { margin-bottom:0; }
h1,h2,h3,h4,h5,h6 { font-size:1.2em; line-height:1.5; }
ul,ol { padding-left:1.6em; }
blockquote { color:#475569; border-left:3px solid #cbd5e1; padding-left:14px; }
code,pre { font:17px/1.6 Consolas,monospace; background:#f1f5f9; border-radius:6px; white-space:pre-wrap; }
pre { padding:16px; tab-size:4; }
table { width:100%; border-collapse:collapse; table-layout:fixed; font-size:18px; }
td,th { border:1px solid #cbd5e1; padding:7px 10px; }
th { background:#f1f5f9; }
img { display:block; max-width:100%; max-height:1200px; object-fit:contain; margin:12px auto; }
.link { color:#2563eb; }
.plain { white-space:pre-wrap; }
`;

function add(parent: Node, tag: string, cls = '', text = '') {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  parent.appendChild(el);
  return el;
}

// Only reuse readable pixels. Never fetch third-party URLs or copy page attributes.
function inlineImage(source: HTMLImageElement, parent: HTMLElement) {
  const img = source.naturalWidth
    ? source
    : Array.from(document.images).find((i) => i.naturalWidth && i.currentSrc === source.src);
  if (img) {
    try {
      const canvas = document.createElement('canvas');
      const ratio = Math.min(1, 1400 / img.naturalWidth, 2400 / img.naturalHeight);
      canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      const picture = document.createElement('img');
      picture.src = canvas.toDataURL();
      parent.append(picture);
      return;
    } catch {
      /* Cross-origin images may taint the temporary canvas. */
    }
  }
  add(parent, 'span', 'meta', '[图片：' + (source.alt || '无法读取') + ']');
}

const allowed = new Set(
  'p div br hr h1 h2 h3 h4 h5 h6 strong b em i s u sup sub pre code ul ol li blockquote table thead tbody tfoot tr td th'.split(
    ' ',
  ),
);

function appendContent(parent: HTMLElement, source: Element) {
  for (const node of source.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      parent.append(node.textContent || '');
      continue;
    }
    if (!(node instanceof Element)) continue;
    const tag = node.localName;
    if (node.matches('script,style,svg,iframe,object,button,template,[hidden]')) continue;
    const math = extractLatex(node);
    if (math) add(parent, math.display ? 'pre' : 'code', '', math.tex);
    else if (node instanceof HTMLImageElement) inlineImage(node, parent);
    else if (tag === 'pre')
      add(parent, 'pre', '', (node.querySelector('code') || node).textContent || '');
    else {
      const child = allowed.has(tag)
        ? add(parent, tag, node.classList.contains('whitespace-pre-wrap') ? 'plain' : '')
        : tag === 'a'
          ? add(parent, 'span', 'link')
          : parent;
      if (tag === 'ol' && node.hasAttribute('start'))
        child.setAttribute('start', String((node as HTMLOListElement).start));
      appendContent(child, node);
    }
  }
}

export function buildSheet(
  turns: readonly ChatTurn[],
  meta: ExportMetadata,
  options: ExportOptions,
) {
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  add(sheet, 'style', '', styles);
  const header = add(sheet, 'header');
  add(header, 'div', 'title', meta.title);
  add(
    header,
    'div',
    'meta',
    [meta.platform, meta.exportedAt, turns.length + ' 轮对话'].join('　·　'),
  );
  turns.forEach((turn, i) => {
    const article = add(sheet, 'article');
    add(article, 'div', 'turn', '第 ' + (i + 1) + ' 轮');
    for (const msg of [turn.user, turn.assistant]) {
      if (!msg) continue;
      const answer = msg.role === 'assistant';
      const section = add(article, 'section', answer ? 'answer' : 'question');
      add(section, 'div', 'label', answer ? options.assistantLabel : options.userLabel);
      if (answer && options.includeThinking && msg.thinkingMarkdown) {
        const thought = add(section, 'div', 'thought');
        add(thought, 'strong', '', '思考与执行过程');
        if (msg.imageThinking?.length) {
          for (const part of msg.imageThinking) appendContent(add(thought, 'div'), part);
        } else add(thought, 'div', 'plain', msg.thinkingMarkdown);
      }
      const body = add(section, 'div', 'content');
      if (msg.imageBody) {
        if (msg.imageBody.classList.contains('whitespace-pre-wrap')) body.classList.add('plain');
        appendContent(body, msg.imageBody);
      }
      if (!body.textContent?.trim() && !body.querySelector('img'))
        add(body, 'div', 'plain', msg.markdown);
    }
  });
  return sheet;
}

// Prefer complete paragraphs/rows, then find whitespace between text lines.
function pageEnds(sheet: HTMLElement, height: number) {
  if (height <= MAX_HEIGHT) return [height];
  const origin = sheet.getBoundingClientRect().top;
  const blocks = Array.from(sheet.querySelectorAll('article,section,p,li,tr,pre,blockquote,img'))
    .map((el) => Math.ceil(el.getBoundingClientRect().bottom - origin))
    .sort((a, b) => a - b);
  const range = document.createRange();
  const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
  const lines: number[][] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      lines.push([Math.floor(r.top - origin), Math.ceil(r.bottom - origin)]);
    }
  }
  const ends: number[] = [];
  let start = 0;
  while (height - start > MAX_HEIGHT) {
    const limit = start + MAX_HEIGHT;
    let end = blocks.filter((y) => y <= limit && y > limit - 600).pop() ?? limit;
    for (const img of sheet.querySelectorAll('img')) {
      const r = img.getBoundingClientRect();
      if (r.top - origin < end && r.bottom - origin > end) end = Math.floor(r.top - origin);
    }
    while (end > start + 2000) {
      const overlap = lines.find(([top, bottom]) => top < end && bottom > end);
      if (!overlap) break;
      end = overlap[0];
    }
    start = end > start + 2000 ? end : limit;
    ends.push(start);
  }
  return [...ends, height];
}

export async function renderPngs(
  turns: readonly ChatTurn[],
  meta: ExportMetadata,
  options: ExportOptions,
  signal: AbortSignal,
): Promise<Blob[]> {
  const host = document.createElement('div');
  host.style.cssText =
    'all:initial;position:fixed;left:-10000px;top:0;opacity:0;pointer-events:none';
  host.setAttribute('aria-hidden', 'true');
  const sheet = buildSheet(turns, meta, options);
  host.attachShadow({ mode: 'closed' }).append(sheet);
  document.documentElement.append(host);
  try {
    await Promise.all(Array.from(sheet.querySelectorAll('img'), (img) => img.decode()));
    const height = sheet.offsetHeight;
    const ends = pageEnds(sheet, height);
    const xml = new XMLSerializer().serializeToString(sheet);
    const result: Blob[] = [];
    let start = 0;
    for (const end of ends) {
      signal.throwIfAborted();
      const h = end - start;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * SCALE}" height="${h * SCALE}" viewBox="0 ${start} ${WIDTH} ${h}"><foreignObject width="${WIDTH}" height="${height}">${xml}</foreignObject></svg>`;
      const image = new Image();
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await image.decode();
      const canvas = document.createElement('canvas');
      const margin = ends.length > 1 ? 40 : 0;
      canvas.width = WIDTH * SCALE;
      canvas.height = h * SCALE + margin * 2;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, margin);
      result.push(
        await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('PNG encoding failed'))),
            'image/png',
          ),
        ),
      );
      canvas.width = 0;
      start = end;
    }
    return result;
  } finally {
    host.remove();
  }
}
