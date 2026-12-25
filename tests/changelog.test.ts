import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('CHANGELOG.md release notes extraction', () => {
  it('extracts a real changelog section for the current package.json version', () => {
    const root = process.cwd();
    const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as {
      version: string;
    };
    const tmp = mkdtempSync(join(tmpdir(), 'ace-notes-'));
    try {
      const outFile = join(tmp, 'release-notes.md');
      execFileSync(
        process.execPath,
        [resolve(root, 'scripts/extract-changelog.mjs'), pkg.version, outFile],
        { cwd: root },
      );
      const notes = readFileSync(outFile, 'utf8');
      expect(notes).not.toContain('常规构建发布');
      expect(notes).toContain('ai-chat-exporter.user.js');
      expect(notes.length).toBeGreaterThan(60);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
