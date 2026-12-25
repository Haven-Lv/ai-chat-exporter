import type { SiteConfig } from '../types';
import { chatgptSite } from './chatgpt';
import { deepseekSite } from './deepseek';
import { doubaoSite } from './doubao';
import { geminiSite } from './gemini';
import { workbuddySite } from './workbuddy';

export const ALL_SITES: readonly SiteConfig[] = [
  workbuddySite,
  geminiSite,
  deepseekSite,
  chatgptSite,
  doubaoSite,
];

export function matchSite(url: string): SiteConfig | null {
  try {
    const parsed = new URL(url);
    return ALL_SITES.find((site) => site.hosts.includes(parsed.hostname)) ?? null;
  } catch {
    return null;
  }
}
