import { build } from 'esbuild';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const version = pkg.version;

const DOWNLOAD_URL =
  'https://github.com/Haven-Lv/ai-chat-exporter/releases/latest/download/ai-chat-exporter.user.js';

const banner = `// ==UserScript==
// @name         AI Chat Exporter (WorkBuddy / Gemini / DeepSeek / ChatGPT / Doubao)
// @name:zh-CN   AI 对话导出助手（WorkBuddy / Gemini / DeepSeek / ChatGPT / 豆包）
// @namespace    https://github.com/Haven-Lv/ai-chat-exporter
// @version      ${version}
// @description  Lightweight, zero-overhead conversation exporter supporting Markdown (with optional thinking blocks), JSON, PDF, and PNG.
// @description:zh-CN 轻量无卡顿的多平台 AI 对话导出工具，支持勾选轮次、可选思考过程，导出 Markdown / JSON / PDF / PNG 长图。
// @author       Haven-Lv
// @license      MIT
// @match        https://www.workbuddy.cn/*
// @match        https://gemini.google.com/*
// @match        https://business.gemini.google/*
// @match        https://chat.deepseek.com/*
// @match        https://chatgpt.com/*
// @match        https://chat.openai.com/*
// @match        https://www.doubao.com/*
// @grant        GM_getValue
// @grant        GM_setValue
// @downloadURL  ${DOWNLOAD_URL}
// @updateURL    ${DOWNLOAD_URL}
// @run-at       document-idle
// ==/UserScript==
`;

mkdirSync(resolve(root, 'dist'), { recursive: true });
const outfile = resolve(root, 'dist/ai-chat-exporter.user.js');

await build({
  entryPoints: [resolve(root, 'src/main.ts')],
  bundle: true,
  format: 'iife',
  target: ['chrome110', 'edge110', 'firefox115', 'safari16'],
  outfile,
  minify: false,
  charset: 'utf8',
  banner: { js: banner },
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
});

const sizeKB = (statSync(outfile).size / 1024).toFixed(1);
console.log(`Built ${outfile} (${sizeKB} KB)`);
