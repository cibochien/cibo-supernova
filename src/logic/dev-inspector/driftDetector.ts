import { isExcludedPath } from './langStatsCore';
import type { ArchitectureRegistry, DriftReport } from './types';

export const FORBIDDEN_TRACKED_PREFIXES: readonly string[] = [
  'src/',
  'src/tools/',
  'src/logic/',
  'src/ui/',
  'src/shell/',
  'src-tauri/src/',
];

export function isForbiddenTrackedPrefix(entry: string): boolean {
  const normalized = normalizeRepoPath(entry);
  return FORBIDDEN_TRACKED_PREFIXES.includes(normalized);
}

const DRIFT_NOISE_PATTERNS: readonly RegExp[] = [
  /(?:^|\/)__tests__\//,
  /\.test\.tsx?$/,
  /\.spec\.tsx?$/,
  /\.d\.ts$/,
  /\.generated\.json$/,
];

export function normalizeRepoPath(rawPath: string): string {
  return rawPath.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
}

export function isDriftNoisePath(filePath: string): boolean {
  const normalized = normalizeRepoPath(filePath);
  if (!normalized || isExcludedPath(normalized)) return true;
  return DRIFT_NOISE_PATTERNS.some((pattern) => pattern.test(normalized));
}

function collectRegistryRules(registry: ArchitectureRegistry): {
  readonly exactMicroPaths: readonly string[];
  readonly trackedExact: ReadonlySet<string>;
  readonly trackedPrefixes: readonly string[];
} {
  const exactMicroPaths: string[] = [];
  const trackedExact = new Set<string>();
  const trackedPrefixes: string[] = [];

  for (const macro of registry) {
    for (const micro of macro.microComponents) {
      const p = normalizeRepoPath(micro.filePath);
      exactMicroPaths.push(p);
      trackedExact.add(p);
    }
    for (const entry of macro.trackedPaths ?? []) {
      const normalized = normalizeRepoPath(entry);
      if (!normalized || isForbiddenTrackedPrefix(normalized)) continue;
      if (normalized.endsWith('/')) {
        trackedPrefixes.push(normalized);
      } else {
        trackedExact.add(normalized);
      }
    }
  }

  return { exactMicroPaths, trackedExact, trackedPrefixes };
}

function isTrackedByRegistry(
  filePath: string,
  trackedExact: ReadonlySet<string>,
  trackedPrefixes: readonly string[],
): boolean {
  if (trackedExact.has(filePath)) return true;
  return trackedPrefixes.some((prefix) => filePath.startsWith(prefix));
}

export function detectArchitectureDrift(
  scannedFiles: readonly string[],
  registry: ArchitectureRegistry,
  checkedAt = new Date().toISOString(),
): DriftReport {
  const filteredScanned = scannedFiles
    .map(normalizeRepoPath)
    .filter((p) => !isDriftNoisePath(p));
  const scannedSet = new Set<string>(filteredScanned);
  const { exactMicroPaths, trackedExact, trackedPrefixes } = collectRegistryRules(registry);

  const missing = exactMicroPaths.filter((p) => !scannedSet.has(p)).sort();
  const untracked = [...scannedSet]
    .filter((p) => !isTrackedByRegistry(p, trackedExact, trackedPrefixes))
    .sort();

  return {
    checkedAt,
    trackedCount: exactMicroPaths.length,
    scannedCount: scannedSet.size,
    status:
      untracked.length === 0 && missing.length === 0
        ? { kind: 'clean' }
        : { kind: 'drifted', untracked, missing },
  };
}
