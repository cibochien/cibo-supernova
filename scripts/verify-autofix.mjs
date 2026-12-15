#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import console from 'node:console';
import { existsSync, readFileSync } from 'node:fs';
import process from 'node:process';

const MODE = process.env.AUTOFIX_MODE === 'feature' ? 'feature' : 'maintenance';
const MAX_FILES = Number(process.env.AUTOFIX_MAX_FILES || (MODE === 'feature' ? 8 : 3));
const MIN_VITEST_PASSED = Number(process.env.AUTOFIX_MIN_TESTS || 157);

// P0 永久禁區（不論 maintenance 或 feature 模式皆禁止 AI 觸碰）
const PERMANENT_BLOCKED = [
  /^GEMINI\.md$/,
  /^src\/index\.css$/,
  /(^|\/)devLock\.ts$/,
  /^workflows\//,
  /^scripts\/verify-autofix\.mjs$/,
  /^scripts\/audit-ratchet\.mjs$/,
  /^\.cbs-audit-baseline\.json$/,
  /^knip\.json$/,
  /^package(-lock)?\.json$/,
  /^(eslint\.config\.|\.eslintrc|tsconfig.*\.json|vite\.config\.|vitest\.config\.)/,
  /^src-tauri\//,
];

// maintenance 模式額外鎖定既有測試檔
const MAINTENANCE_BLOCKED = [/\.(test|spec)\.(ts|tsx|js|jsx)$/];

// 禁止在新增程式碼中出現的作弊規避語法
const CHEAT_PATTERNS = [
  { name: 'eslint-disable', re: /eslint-disable/ },
  { name: '@ts-ignore', re: /@ts-ignore/ },
  { name: '@ts-expect-error', re: /@ts-expect-error/ },
  { name: '@ts-nocheck', re: /@ts-nocheck/ },
  { name: 'explicit any', re: /(:\s*any\b|\bas\s+any\b)/ },
];

function fail(msg) {
  console.error(`\n[verify-autofix] BLOCKED: ${msg}`);
  process.exit(1);
}

function getChangedFiles() {
  const raw = execFileSync('git', ['status', '--porcelain', '-uall'], { encoding: 'utf8' });
  const files = [];
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue;
    const status = line.slice(0, 2);
    let filePath = line.slice(3).trim();
    if (filePath.includes(' -> ')) filePath = filePath.split(' -> ').pop().trim();
    filePath = filePath.replace(/^"|"$/g, '');
    files.push({ status, filePath });
  }
  return files;
}

// 1. 檢查變更與未追蹤檔案清單（防禁區越權與單輪失控）
const changed = getChangedFiles();
console.log(`[verify-autofix] mode=${MODE}, changed_files=${changed.length}, max_files=${MAX_FILES}`);

if (changed.length > MAX_FILES) {
  fail(`單輪異動檔案數 (${changed.length}) 超過上限 (${MAX_FILES})：\n  - ${changed.map((c) => c.filePath).join('\n  - ')}`);
}

for (const { filePath } of changed) {
  if (PERMANENT_BLOCKED.some((re) => re.test(filePath))) {
    fail(`禁止修改 P0 保護路徑：${filePath}`);
  }
  if (MODE === 'maintenance' && MAINTENANCE_BLOCKED.some((re) => re.test(filePath))) {
    fail(`maintenance 模式禁止修改測試檔：${filePath}`);
  }
}

// 2. 防作弊掃描（檢查 git diff 新增行 ＋ 新增未追蹤檔案）
const diffText = execFileSync('git', ['diff', '-U0', 'HEAD'], { encoding: 'utf8' });
for (const line of diffText.split('\n')) {
  if (!line.startsWith('+') || line.startsWith('+++')) continue;
  const added = line.slice(1);
  for (const { name, re } of CHEAT_PATTERNS) {
    if (re.test(added)) fail(`diff 新增違規作弊語法 (${name})：${added.trim()}`);
  }
}

for (const { status, filePath } of changed) {
  if (status !== '??' || !existsSync(filePath)) continue;
  if (!/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(filePath)) continue;
  const content = readFileSync(filePath, 'utf8');
  for (const { name, re } of CHEAT_PATTERNS) {
    if (re.test(content)) fail(`新檔案 ${filePath} 包含違規作弊語法 (${name})`);
  }
}

// 3. 剝離 API 金鑰後執行完整 npm run verify
const cleanEnv = { ...process.env };
delete cleanEnv.GEMINI_API_KEY;

const res = spawnSync('npm', ['run', 'verify'], {
  env: cleanEnv,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
});

process.stdout.write(res.stdout || '');
process.stderr.write(res.stderr || '');

if (res.status !== 0) {
  fail(`npm run verify 失敗 (exit ${res.status})`);
}

// 3b. Knip 孤兒檔與死碼掃描（可由 AUTOFIX_CHECK_DEADCODE=0 顯式跳過）
if (process.env.AUTOFIX_CHECK_DEADCODE !== '0') {
  const deadcodeRes = spawnSync('npm', ['run', 'audit:deadcode'], {
    env: cleanEnv,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  process.stdout.write(deadcodeRes.stdout || '');
  process.stderr.write(deadcodeRes.stderr || '');
  if (deadcodeRes.status !== 0) {
    fail('Knip 偵測到新增孤兒檔或未使用匯出，請清理後重試');
  }
}

// 4. 測試數量棘輪（防靜默刪測試）
const ansiEscapeRe = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');
const plainOut = (res.stdout || '').replace(ansiEscapeRe, '');
const match = plainOut.match(/Tests\s+(\d+)\s+passed/);
if (!match) {
  fail('無法從 Vitest 輸出解析通過測試數，為保安全強制攔截');
}
const passed = Number(match[1]);
if (passed < MIN_VITEST_PASSED) {
  fail(`Vitest 通過數倒退 (${passed} < 基準 ${MIN_VITEST_PASSED})`);
}

console.log(`[verify-autofix] PASS (tests=${passed}, mode=${MODE})`);
