import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import process from 'node:process';

const ROOT_DIR = resolve(process.cwd());
const SCAN_DIRS = ['src', 'src-tauri/src'];
const OUTPUT_PATH = resolve(ROOT_DIR, 'src/logic/dev-inspector/langStats.generated.json');

const EXCLUDED_DIRS = new Set(['node_modules', 'dist', 'target', '.git', '.cbs-runs', '_inbox']);
const LANG_META = {
  typescript: { label: 'TypeScript', color: '#3178c6' },
  rust: { label: 'Rust', color: '#ea580c' },
  css: { label: 'CSS', color: '#7c3aed' },
  json: { label: 'JSON / Config', color: '#059669' },
  other: { label: 'Other', color: '#64748b' },
};

function isExcludedFile(name) {
  return (
    name.endsWith('.lock') ||
    name.endsWith('.generated.json') ||
    name === 'package-lock.json' ||
    name === 'Cargo.lock'
  );
}

function classifyLang(filePath) {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'typescript';
  if (lower.endsWith('.rs')) return 'rust';
  if (lower.endsWith('.css')) return 'css';
  if (lower.endsWith('.json') || lower.endsWith('.toml')) return 'json';
  return 'other';
}

function countLoc(content) {
  let count = 0;
  for (const line of content.split(/\r?\n/)) {
    if (line.trim().length > 0) count += 1;
  }
  return count;
}

function walkIterative(startDirs) {
  const files = [];
  const stack = startDirs.map((d) => resolve(ROOT_DIR, d));
  while (stack.length > 0) {
    const dir = stack.pop();
    if (!dir) continue;
    let entries;
    try {
      entries = readdirSync(dir);
    } catch {
      continue;
    }
    for (const name of entries) {
      if (EXCLUDED_DIRS.has(name)) continue;
      const fullPath = join(dir, name);
      const st = statSync(fullPath);
      if (st.isDirectory()) {
        stack.push(fullPath);
      } else if (st.isFile() && !isExcludedFile(name)) {
        files.push(fullPath);
      }
    }
  }
  return files;
}

const bucket = new Map();
let totalFiles = 0;
let totalLoc = 0;

for (const absPath of walkIterative(SCAN_DIRS)) {
  const rel = relative(ROOT_DIR, absPath);
  const lang = classifyLang(rel);
  const loc = countLoc(readFileSync(absPath, 'utf8'));
  const cur = bucket.get(lang) ?? { files: 0, loc: 0 };
  bucket.set(lang, { files: cur.files + 1, loc: cur.loc + loc });
  totalFiles += 1;
  totalLoc += loc;
}

const items = Array.from(bucket.entries())
  .map(([language, stat]) => ({
    language,
    label: LANG_META[language].label,
    color: LANG_META[language].color,
    files: stat.files,
    loc: stat.loc,
    percentage: totalLoc > 0 ? Math.round((stat.loc / totalLoc) * 1000) / 10 : 0,
  }))
  .sort((a, b) => b.loc - a.loc);

const payload = {
  generatedAt: new Date().toISOString().slice(0, 10),
  totalFiles,
  totalLoc,
  items,
};

writeFileSync(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
process.stdout.write(
  `[generate-lang-stats] ${totalFiles} files, ${totalLoc} LOC -> ${relative(ROOT_DIR, OUTPUT_PATH)}\n`,
);
