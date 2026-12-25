import { loadButtonTopRatio, saveButtonTopRatio } from '../core/storage';
import type { SiteConfig } from '../types';

export interface FloatingButtonHandle {
  setBusy(text: string | null): void;
  destroy(): void;
}

export function mountFloatingButton(
  site: SiteConfig,
  onClick: () => void,
): FloatingButtonHandle {
  const existing = document.getElementById('ace-floating-host');
  if (existing) existing.remove();

  const host = document.createElement('div');
  host.id = 'ace-floating-host';
  host.setAttribute('data-ace-ignore', 'true');
  host.style.cssText = 'position:fixed;right:16px;z-index:2147483640;';
  host.style.top = `${Math.round(window.innerHeight * loadButtonTopRatio())}px`;

  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = `
    .ace-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 36px;
      padding: 0 12px;
      border-radius: 999px;
      border: 1px solid rgba(128, 128, 128, 0.25);
      background: var(--ace-bg, rgba(255, 255, 255, 0.94));
      color: var(--ace-fg, #1f2937);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
      backdrop-filter: blur(8px);
      user-select: none;
      transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
    }
    .ace-btn:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18);
    }
    .ace-btn:active { transform: translateY(0); }
    .ace-btn[disabled] { opacity: 0.75; cursor: wait; }
    .ace-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: ${site.brandColor};
      flex-shrink: 0;
    }
    .ace-icon {
      width: 15px;
      height: 15px;
      flex-shrink: 0;
    }
    .ace-dark {
      --ace-bg: rgba(31, 41, 55, 0.92);
      --ace-fg: #f3f4f6;
    }
  `;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ace-btn';
  btn.title = `${site.label} · 导出对话（可上下拖拽调整位置）`;

  const syncTheme = () => {
    const dark = site.isDark
      ? site.isDark(document)
      : window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    btn.classList.toggle('ace-dark', Boolean(dark));
  };
  syncTheme();

  const dot = document.createElement('span');
  dot.className = 'ace-dot';

  const svgNS = 'http://www.w3.org/2000/svg';
  const iconSvg = document.createElementNS(svgNS, 'svg');
  iconSvg.setAttribute('class', 'ace-icon');
  iconSvg.setAttribute('viewBox', '0 0 24 24');
  iconSvg.setAttribute('fill', 'none');
  iconSvg.setAttribute('stroke', 'currentColor');
  iconSvg.setAttribute('stroke-width', '2');
  iconSvg.setAttribute('stroke-linecap', 'round');
  iconSvg.setAttribute('stroke-linejoin', 'round');

  const path = document.createElementNS(svgNS, 'path');
  path.setAttribute('d', 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4');
  const polyline = document.createElementNS(svgNS, 'polyline');
  polyline.setAttribute('points', '7 10 12 15 17 10');
  const line = document.createElementNS(svgNS, 'line');
  line.setAttribute('x1', '12');
  line.setAttribute('y1', '15');
  line.setAttribute('x2', '12');
  line.setAttribute('y2', '3');
  iconSvg.append(path, polyline, line);

  const labelSpan = document.createElement('span');
  labelSpan.textContent = '导出';
  btn.append(dot, iconSvg, labelSpan);

  // Vertical drag support without interfering with normal clicks
  let startY = 0;
  let startTop = 0;
  let dragged = false;

  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    startY = e.clientY;
    startTop = host.getBoundingClientRect().top;
    dragged = false;
    btn.setPointerCapture(e.pointerId);
  });

  btn.addEventListener('pointermove', (e) => {
    if (!btn.hasPointerCapture(e.pointerId)) return;
    const dy = e.clientY - startY;
    if (Math.abs(dy) > 5) dragged = true;
    if (!dragged) return;
    const minTop = 16;
    const maxTop = window.innerHeight - 52;
    const nextTop = Math.min(maxTop, Math.max(minTop, startTop + dy));
    host.style.top = `${Math.round(nextTop)}px`;
  });

  btn.addEventListener('pointerup', (e) => {
    if (btn.hasPointerCapture(e.pointerId)) {
      btn.releasePointerCapture(e.pointerId);
    }
    if (dragged) {
      const ratio = host.getBoundingClientRect().top / Math.max(1, window.innerHeight);
      saveButtonTopRatio(ratio);
      dragged = false;
      return;
    }
    syncTheme();
    onClick();
  });

  shadow.append(style, btn);
  (document.documentElement || document.body).appendChild(host);

  return {
    setBusy(text) {
      if (text) {
        btn.disabled = true;
        labelSpan.textContent = text;
      } else {
        btn.disabled = false;
        labelSpan.textContent = '导出';
      }
    },
    destroy() {
      host.remove();
    },
  };
}
