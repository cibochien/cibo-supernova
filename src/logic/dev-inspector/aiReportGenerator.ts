import type { AiStateReportInput } from './types';

const UNIX_ABS_PATH_RE = /(?:\/Users\/|\/home\/|\/private\/var\/)[^\s`'")\]>]+/g;
const WIN_ABS_PATH_RE = /[A-Za-z]:\\[^\s`'")\]>]+/g;
const SECRET_ASSIGN_RE = /\b(?:API_KEY|SECRET|TOKEN|PASSWORD)\s*[:=]\s*[^\s,;]+/gi;

function normalizeAbsPathToRelative(absPath: string): string {
  const posix = absPath.replace(/\\/g, '/');
  const tauriIdx = posix.indexOf('/src-tauri/');
  if (tauriIdx !== -1) return posix.slice(tauriIdx + 1);
  const srcIdx = posix.indexOf('/src/');
  if (srcIdx !== -1) return posix.slice(srcIdx + 1);
  return '<REDACTED_PATH>';
}

/**
 * 強制路徑與敏感資訊脫敏檢查器：
 * 攔截所有本機絕對路徑（macOS / Linux / Windows）並正規化為專案相對路徑或 `<REDACTED_PATH>`。
 */
export function sanitizeReportText(raw: string): string {
  return raw
    .replace(UNIX_ABS_PATH_RE, (match) => normalizeAbsPathToRelative(match))
    .replace(WIN_ABS_PATH_RE, (match) => normalizeAbsPathToRelative(match))
    .replace(SECRET_ASSIGN_RE, '[REDACTED_SECRET]');
}

function formatGitSection(input: AiStateReportInput): string {
  const { git, generatedAt } = input;
  if (git.status === 'unknown') {
    return [
      '## 1. 版本指紋 (Version Fingerprint)',
      `- **Git**: UNKNOWN (\`${git.reason}\`)`,
      `- **Generated At**: ${generatedAt}`,
    ].join('\n');
  }
  return [
    '## 1. 版本指紋 (Version Fingerprint)',
    `- **Branch**: \`${git.branch}\``,
    `- **Commit**: \`${git.shortCommit}\``,
    `- **Working Tree**: ${git.dirty ? 'DIRTY (有未提交變更)' : 'CLEAN'}`,
    `- **Generated At**: ${generatedAt}`,
  ].join('\n');
}

function formatStackAndLangSection(input: AiStateReportInput): string {
  const { languageStats, techStack } = input;
  const langLines = languageStats.items.map(
    (item) => `- **${item.label}**: ${item.loc.toLocaleString()} LOC (${item.percentage}%) · ${item.files} files`,
  );
  const topLines =
    languageStats.topLargestFiles && languageStats.topLargestFiles.length > 0
      ? [
          '- **Top 10 Largest Files (effective LOC)**:',
          ...languageStats.topLargestFiles.map(
            (f, idx) => `  ${idx + 1}. \`${f.filePath}\` (${f.loc.toLocaleString()} LOC)`,
          ),
        ]
      : [];
  return [
    '## 2. 技術棧與語言佔比 (Tech Stack & Language Stats)',
    `- **Core Versions**: React \`${techStack.react}\` · Vite \`${techStack.vite}\` · Tauri \`${techStack.tauri}\``,
    `- **Total**: ${languageStats.totalFiles} files / ${languageStats.totalLoc.toLocaleString()} effective LOC`,
    ...langLines,
    ...topLines,
  ].join('\n');
}

function formatDriftSection(input: AiStateReportInput): string {
  const { drift } = input;
  if (drift.status.kind === 'clean') {
    return [
      '## 3. 架構斷層警示 (`DRIFT_WARNINGS`)',
      `- **Status**: \`CLEAN\` (scanned ${drift.scannedCount} files, tracked ${drift.trackedCount} micro entries)`,
    ].join('\n');
  }
  const lines = [
    '## 3. 架構斷層警示 (`DRIFT_WARNINGS`)',
    `- **UNTRACKED (${drift.status.untracked.length})**: ${
      drift.status.untracked.length > 0 ? drift.status.untracked.map((p) => `\`${p}\``).join(', ') : 'none'
    }`,
    `- **MISSING (${drift.status.missing.length})**: ${
      drift.status.missing.length > 0 ? drift.status.missing.map((p) => `\`${p}\``).join(', ') : 'none'
    }`,
  ];
  return lines.join('\n');
}

function formatRegistrySection(input: AiStateReportInput): string {
  const header = [
    '## 4. 架構註冊表摘要 (Architecture Registry)',
    '| Macro / Micro | Lang | Data Structure | Time | Space |',
    '| :--- | :--- | :--- | :--- | :--- |',
  ];
  const rows: string[] = [];
  for (const macro of input.registry) {
    rows.push(
      `| **${macro.name}** | ${macro.primaryLanguage} | ${macro.dataStructure} | ${macro.timeComplexity} | ${macro.spaceComplexity} |`,
    );
    for (const micro of macro.microComponents) {
      rows.push(
        `| ↳ ${micro.name} (\`${micro.filePath}\`) | ${micro.language} | ${micro.dataStructure} | ${micro.timeComplexity} | ${micro.spaceComplexity} |`,
      );
    }
  }
  return [...header, ...rows].join('\n');
}

function formatRuntimeSection(input: AiStateReportInput): string {
  const { runtimeSummary } = input;
  const lines = [
    '## 5. 當下畫布運行摘要 (Runtime Summary)',
    `- **Active Tool**: \`${runtimeSummary.activeToolId}\``,
    `- **Active Panes**: ${runtimeSummary.activePaneCount}`,
    `- **Registered Tools**: ${runtimeSummary.registeredToolCount}`,
  ];
  if (runtimeSummary.canvasMetricsLabel?.trim()) {
    lines.push(`- **Canvas Metrics**: ${runtimeSummary.canvasMetricsLabel.trim()}`);
  }
  return lines.join('\n');
}

function formatHealthSnapshotSection(input: AiStateReportInput): string {
  const snap = input.healthSnapshot;
  if (!snap || snap.status === 'not_run') {
    return [
      '## 6. 離線健康快照 (Offline Health Snapshot)',
      '- **Status**: `NOT_RUN`（執行 `npm run snapshot:health` 可寫入本機快照）',
    ].join('\n');
  }
  const headCommit = input.git.status === 'available' ? input.git.shortCommit : 'UNKNOWN';
  const freshness =
    headCommit !== 'UNKNOWN' && snap.commit !== headCommit
      ? `\`STALE\` (snapshot@${snap.commit} != head@${headCommit})`
      : `\`FRESH\` (${snap.commit})`;
  return [
    '## 6. 離線健康快照 (Offline Health Snapshot)',
    `- **Status**: ${freshness} · Generated ${snap.generatedAt}`,
    `- **ESLint**: ${snap.eslintErrors} errors / ${snap.eslintWarnings} warnings`,
    `- **Vitest**: ${snap.vitestPassed} passed / ${snap.vitestFailed} failed (${snap.vitestFiles} files)`,
    `- **Verify**: ${snap.verifyPassed ? 'PASS' : 'FAIL'} (${snap.verifyDurationSec}s)`,
  ].join('\n');
}

export function generateAiStateReportMarkdown(input: AiStateReportInput): string {
  const raw = [
    '# Cibo Supernova — AI System State Report',
    '',
    formatGitSection(input),
    '',
    formatStackAndLangSection(input),
    '',
    formatDriftSection(input),
    '',
    formatRegistrySection(input),
    '',
    formatRuntimeSection(input),
    '',
    formatHealthSnapshotSection(input),
  ].join('\n');

  return sanitizeReportText(raw);
}
