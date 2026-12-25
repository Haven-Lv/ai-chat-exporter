import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function walkTs(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkTs(full));
    else if (entry.name.endsWith('.ts')) out.push(full);
  }
  return out;
}

describe('Trusted Types safety (Google Gemini compatibility)', () => {
  it('never assigns innerHTML, outerHTML, or document.write anywhere in src/', () => {
    const files = walkTs(join(process.cwd(), 'src'));
    const violations: string[] = [];
    for (const file of files) {
      const code = readFileSync(file, 'utf8');
      if (/\.(?:innerHTML|outerHTML)\s*=/.test(code) || /\b(?:document|idoc)\.write\s*\(/.test(code)) {
        violations.push(file);
      }
    }
    expect(violations).toEqual([]);
  });
});
