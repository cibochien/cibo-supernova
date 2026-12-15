import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import { aggregateLanguageStats, isExcludedPath } from '../src/logic/dev-inspector/langStatsCore';
import type {
  DevInspectorVirtualMeta,
  GitFingerprint,
  HealthSnapshot,
  TechStackVersions,
} from '../src/logic/dev-inspector/types';

export const VIRTUAL_MODULE_ID = 'virtual:dev-inspector-meta';
const RESOLVED_VIRTUAL_ID = `\0${VIRTUAL_MODULE_ID}`;
const SCAN_ROOTS = ['src', 'src-tauri/src'] as const;
const DEBOUNCE_MS = 550;

function toPosixRelative(repoRoot: string, absPath: string): string {
  return path.relative(repoRoot, absPath).replace(/\\/g, '/');
}

function collectSourceFiles(
  repoRoot: string,
): {
  readonly scannedFiles: readonly string[];
  readonly fileContents: ReadonlyArray<{ readonly filePath: string; readonly content: string }>;
} {
  const scannedFiles: string[] = [];
  const fileContents: Array<{ readonly filePath: string; readonly content: string }> = [];
  const stack: string[] = [];

  for (const relRoot of SCAN_ROOTS) {
    const absRoot = path.join(repoRoot, relRoot);
    if (fs.existsSync(absRoot)) stack.push(absRoot);
  }

  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) break;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const fullPath = path.join(current, entry.name);
      const relPath = toPosixRelative(repoRoot, fullPath);
      if (isExcludedPath(relPath)) continue;
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.isFile()) {
        scannedFiles.push(relPath);
        try {
          const content = fs.readFileSync(fullPath, 'utf8');
          fileContents.push({ filePath: relPath, content });
        } catch {
          // skip unreadable binary/transient file
        }
      }
    }
  }

  scannedFiles.sort();
  return { scannedFiles, fileContents };
}

function readGitFingerprint(repoRoot: string): GitFingerprint {
  try {
    const opts = { cwd: repoRoot, encoding: 'utf8' as const, stdio: ['ignore', 'pipe', 'ignore'] as ['ignore', 'pipe', 'ignore'] };
    const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], opts).trim() || 'HEAD';
    const shortCommit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], opts).trim() || 'UNKNOWN';
    const statusOut = execFileSync('git', ['status', '--porcelain'], opts).trim();
    return {
      status: 'available',
      branch,
      shortCommit,
      dirty: statusOut.length > 0,
    };
  } catch {
    return { status: 'unknown', reason: 'git-unavailable' };
  }
}

function readTechStackVersions(repoRoot: string): TechStackVersions {
  try {
    const raw = fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8');
    const pkg = JSON.parse(raw) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const deps = { ...pkg.devDependencies, ...pkg.dependencies };
    return {
      react: deps.react ?? 'UNKNOWN',
      vite: deps.vite ?? 'UNKNOWN',
      tauri: deps['@tauri-apps/cli'] ?? 'UNKNOWN',
    };
  } catch {
    return { react: 'UNKNOWN', vite: 'UNKNOWN', tauri: 'UNKNOWN' };
  }
}

const HEALTH_SNAPSHOT_FILE = '.cbs-health-snapshot.json';

function readHealthSnapshot(repoRoot: string): HealthSnapshot {
  const filePath = path.join(repoRoot, HEALTH_SNAPSHOT_FILE);
  if (!fs.existsSync(filePath)) return { status: 'not_run' };
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Partial<
      Extract<HealthSnapshot, { status: 'available' }>
    >;
    if (
      typeof raw.commit === 'string' &&
      typeof raw.generatedAt === 'string' &&
      typeof raw.eslintErrors === 'number' &&
      typeof raw.eslintWarnings === 'number' &&
      typeof raw.vitestFiles === 'number' &&
      typeof raw.vitestPassed === 'number' &&
      typeof raw.vitestFailed === 'number' &&
      typeof raw.verifyDurationSec === 'number' &&
      typeof raw.verifyPassed === 'boolean'
    ) {
      return {
        status: 'available',
        commit: raw.commit,
        generatedAt: raw.generatedAt,
        eslintErrors: raw.eslintErrors,
        eslintWarnings: raw.eslintWarnings,
        vitestFiles: raw.vitestFiles,
        vitestPassed: raw.vitestPassed,
        vitestFailed: raw.vitestFailed,
        verifyDurationSec: raw.verifyDurationSec,
        verifyPassed: raw.verifyPassed,
      };
    }
  } catch {
    // 損毀或格式不符時安全回退 NOT_RUN
  }
  return { status: 'not_run' };
}

function buildSnapshot(repoRoot: string): DevInspectorVirtualMeta {
  const generatedAt = new Date().toISOString();
  const { scannedFiles, fileContents } = collectSourceFiles(repoRoot);
  return {
    generatedAt,
    git: readGitFingerprint(repoRoot),
    languageStats: aggregateLanguageStats(fileContents, generatedAt),
    scannedFiles,
    techStack: readTechStackVersions(repoRoot),
    healthSnapshot: readHealthSnapshot(repoRoot),
  };
}

function isWatchedSourceFile(repoRoot: string, filePath: string): boolean {
  const rel = toPosixRelative(repoRoot, filePath);
  if (rel === HEALTH_SNAPSHOT_FILE || rel === 'package.json') return true;
  if (isExcludedPath(rel)) return false;
  return SCAN_ROOTS.some((root) => rel.startsWith(`${root}/`));
}

export function devInspectorPlugin(): Plugin {
  let repoRoot = process.cwd();
  let cachedMeta: DevInspectorVirtualMeta | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  return {
    name: 'cbs-dev-inspector-meta',
    configResolved(config) {
      repoRoot = config.root;
    },
    resolveId(id) {
      if (id === VIRTUAL_MODULE_ID) return RESOLVED_VIRTUAL_ID;
      return null;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) return null;
      const meta = cachedMeta ?? buildSnapshot(repoRoot);
      cachedMeta = meta;
      return `export const DEV_INSPECTOR_META = ${JSON.stringify(meta)};\nexport default DEV_INSPECTOR_META;\n`;
    },
    configureServer(server: ViteDevServer) {
      // Vitest 環境下嚴禁啟動持續檔案監聽器，避免測試程序卡死
      if (process.env.VITEST) return;

      const scheduleRefresh = (changedPath: string) => {
        if (!isWatchedSourceFile(repoRoot, changedPath)) return;
        if (debounceTimer !== null) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          debounceTimer = null;
          cachedMeta = buildSnapshot(repoRoot);
          const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID);
          if (mod) server.moduleGraph.invalidateModule(mod);
          server.ws.send({
            type: 'custom',
            event: 'dev-inspector:update',
            data: cachedMeta,
          });
        }, DEBOUNCE_MS);
      };

      server.watcher.add([
        path.join(repoRoot, HEALTH_SNAPSHOT_FILE),
        path.join(repoRoot, 'package.json'),
      ]);
      server.watcher.on('add', scheduleRefresh);
      server.watcher.on('change', scheduleRefresh);
      server.watcher.on('unlink', scheduleRefresh);
      server.httpServer?.once('close', () => {
        if (debounceTimer !== null) {
          clearTimeout(debounceTimer);
          debounceTimer = null;
        }
      });
    },
  };
}
