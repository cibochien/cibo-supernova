import type { CodeLanguage, LanguageStatItem, LanguageStats, LargestFileEntry } from './types';

export interface FileLocSample {
  readonly filePath: string;
  readonly content: string;
}

export const LANGUAGE_META: Readonly<
  Record<CodeLanguage, { readonly label: string; readonly color: string }>
> = {
  typescript: { label: 'TypeScript', color: '#3178c6' },
  rust: { label: 'Rust', color: '#ea580c' },
  css: { label: 'CSS', color: '#7c3aed' },
  json: { label: 'JSON / Config', color: '#059669' },
  other: { label: 'Other', color: '#64748b' },
};

const EXCLUDED_SEGMENTS = new Set(['node_modules', 'dist', 'target', '.git', '.cbs-runs', '_inbox']);

export function isExcludedPath(relativePath: string): boolean {
  const normalized = relativePath.replace(/\\/g, '/');
  const parts = normalized.split('/');
  for (const part of parts) {
    if (EXCLUDED_SEGMENTS.has(part)) return true;
  }
  const fileName = parts[parts.length - 1] ?? '';
  return (
    fileName.endsWith('.lock') ||
    fileName.endsWith('.generated.json') ||
    fileName === 'package-lock.json' ||
    fileName === 'Cargo.lock'
  );
}

export function classifyLanguageByPath(filePath: string): CodeLanguage {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'typescript';
  if (lower.endsWith('.rs')) return 'rust';
  if (lower.endsWith('.css')) return 'css';
  if (lower.endsWith('.json') || lower.endsWith('.toml')) return 'json';
  return 'other';
}

export function countEffectiveLoc(content: string): number {
  if (!content) return 0;
  let count = 0;
  for (const line of content.split(/\r?\n/)) {
    if (line.trim().length > 0) count += 1;
  }
  return count;
}

export function aggregateLanguageStats(
  samples: readonly FileLocSample[],
  generatedAt: string,
): LanguageStats {
  const bucket = new Map<CodeLanguage, { files: number; loc: number }>();
  const allFileLocs: LargestFileEntry[] = [];
  let totalFiles = 0;
  let totalLoc = 0;

  for (const sample of samples) {
    if (isExcludedPath(sample.filePath)) continue;
    const lang = classifyLanguageByPath(sample.filePath);
    const loc = countEffectiveLoc(sample.content);
    const cur = bucket.get(lang) ?? { files: 0, loc: 0 };
    bucket.set(lang, { files: cur.files + 1, loc: cur.loc + loc });
    allFileLocs.push({ filePath: sample.filePath, loc, language: lang });
    totalFiles += 1;
    totalLoc += loc;
  }

  const topLargestFiles = allFileLocs
    .sort((a, b) => b.loc - a.loc || a.filePath.localeCompare(b.filePath))
    .slice(0, 10);

  const items: LanguageStatItem[] = Array.from(bucket.entries())
    .map(([language, stat]) => ({
      language,
      label: LANGUAGE_META[language].label,
      color: LANGUAGE_META[language].color,
      files: stat.files,
      loc: stat.loc,
      percentage: totalLoc > 0 ? Math.round((stat.loc / totalLoc) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.loc - a.loc);

  return { generatedAt, totalFiles, totalLoc, items, topLargestFiles };
}
