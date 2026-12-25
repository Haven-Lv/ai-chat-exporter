import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function extractChangelogSection(changelog: string, version: string): string | null {
  const cleanVer = version.replace(/^v/i, '');
  const escaped = cleanVer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const headingRe = new RegExp(`^##\\s+\\[?v?${escaped}\\]?(?:\\s+.*)?$`, 'm');
  const match = headingRe.exec(changelog);
  if (!match) return null;

  const start = match.index + match[0].length;
  const rest = changelog.slice(start);
  const nextHeading = /^##\s+/m.exec(rest);
  const body = (nextHeading ? rest.slice(0, nextHeading.index) : rest).trim();
  return body || null;
}

export function buildReleaseNotes(changelog: string, version: string): string {
  const cleanVer = version.replace(/^v/i, '');
  const section = extractChangelogSection(changelog, cleanVer);
  const installTip =
    '---\n\n👉 **安装 / 更新**：点击下方资产中的 `ai-chat-exporter.user.js`，或直接访问 [一键安装直链](https://github.com/Haven-Lv/ai-chat-exporter/releases/latest/download/ai-chat-exporter.user.js) 通过 Tampermonkey 安装。';

  if (section) {
    return `${section}\n\n${installTip}\n`;
  }
  return `AI Chat Exporter \`v${cleanVer}\` 常规构建发布。\n\n${installTip}\n`;
}

// Run as CLI when executed directly
const isDirectRun =
  Boolean(process.argv[1]) && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const root = process.cwd();
  const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
  const version = process.argv[2] || pkg.version;
  const outPath = resolve(root, process.argv[3] || 'dist/release-notes.md');
  const changelog = readFileSync(resolve(root, 'CHANGELOG.md'), 'utf8');
  const notes = buildReleaseNotes(changelog, version);

  mkdirSync(resolve(outPath, '..'), { recursive: true });
  writeFileSync(outPath, notes, 'utf8');
  console.log(`Extracted release notes for v${version.replace(/^v/i, '')} -> ${outPath}`);
}
