import type { ExportOptions } from '../types';

declare function GM_getValue<T>(key: string, defaultValue: T): T;
declare function GM_setValue(key: string, value: unknown): void;

const STORAGE_KEY_PREFS = 'ace_export_prefs_v1';
const STORAGE_KEY_BTN_TOP = 'ace_btn_top_ratio_v1';

export const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  format: 'markdown',
  includeThinking: false,
  usePromptAsHeading: false,
  userLabel: '用户',
  assistantLabel: '助手',
};

function readRaw<T>(key: string, fallback: T): T {
  try {
    if (typeof GM_getValue === 'function') {
      return GM_getValue(key, fallback);
    }
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeRaw(key: string, value: unknown): void {
  try {
    if (typeof GM_setValue === 'function') {
      GM_setValue(key, value);
      return;
    }
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadExportOptions(): ExportOptions {
  const saved = readRaw<Partial<ExportOptions>>(STORAGE_KEY_PREFS, {});
  return {
    format:
      saved.format === 'markdown' || saved.format === 'json' || saved.format === 'pdf' || saved.format === 'png'
        ? saved.format
        : DEFAULT_EXPORT_OPTIONS.format,
    includeThinking:
      typeof saved.includeThinking === 'boolean'
        ? saved.includeThinking
        : DEFAULT_EXPORT_OPTIONS.includeThinking,
    usePromptAsHeading:
      typeof saved.usePromptAsHeading === 'boolean'
        ? saved.usePromptAsHeading
        : DEFAULT_EXPORT_OPTIONS.usePromptAsHeading,
    userLabel:
      typeof saved.userLabel === 'string' && saved.userLabel.trim()
        ? saved.userLabel.trim()
        : DEFAULT_EXPORT_OPTIONS.userLabel,
    assistantLabel:
      typeof saved.assistantLabel === 'string' && saved.assistantLabel.trim()
        ? saved.assistantLabel.trim()
        : DEFAULT_EXPORT_OPTIONS.assistantLabel,
  };
}

export function saveExportOptions(options: ExportOptions): void {
  writeRaw(STORAGE_KEY_PREFS, options);
}

export function loadButtonTopRatio(): number {
  const ratio = readRaw<number>(STORAGE_KEY_BTN_TOP, 0.72);
  return typeof ratio === 'number' && ratio >= 0.08 && ratio <= 0.92 ? ratio : 0.72;
}

export function saveButtonTopRatio(ratio: number): void {
  writeRaw(STORAGE_KEY_BTN_TOP, Math.min(0.92, Math.max(0.08, ratio)));
}
