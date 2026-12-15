#!/usr/bin/env node
import console from 'node:console';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT_DIR = process.cwd();
const BASELINE_REL = '.cbs-audit-baseline.json';
const BASELINE_PATH = path.join(ROOT_DIR, BASELINE_REL);
const UPDATE_MODE = process.argv.includes('--update-baseline');

/** @type {Array<{ file: string; line: number; rule: string; hint: string }>} */
const violations = [];

function reportViolation(file, line, rule, hint) {
  violations.push({ file, line, rule, hint });
}

function walkFiles(relDir) {
  const absDir = path.join(ROOT_DIR, relDir);
  if (!fs.existsSync(absDir)) return [];
  /** @type {string[]} */
  const results = [];
  /** @type {string[]} */
  const stack = [relDir];

  while (stack.length > 0) {
    const currentRel = stack.pop();
    if (!currentRel) continue;
    const currentAbs = path.join(ROOT_DIR, currentRel);
    const entries = fs.readdirSync(currentAbs, { withFileTypes: true });
    for (const entry of entries) {
      const childRel = path.posix.join(currentRel.replace(/\\/g, '/'), entry.name);
      if (entry.isDirectory()) {
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'target') {
          continue;
        }
        stack.push(childRel);
      } else if (entry.isFile()) {
        results.push(childRel);
      }
    }
  }
  return results.sort();
}

function countFileLines(content) {
  if (content.length === 0) return 0;
  return content.replace(/\r?\n$/, '').split(/\r?\n/).length;
}

// ---------------------------------------------------------------------------
// 1a. P0 Zero-Tolerance Scan (TS/JS/CSS in src/ & scripts/, plus Rust in src-tauri/src/)
// ---------------------------------------------------------------------------
const EXCLUDED_P0_FILES = new Set([
  'scripts/verify-autofix.mjs',
  'scripts/audit-ratchet.mjs',
]);

const CODE_EXT_RE = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const TEXT_EXT_RE = /\.(ts|tsx|js|jsx|mjs|cjs|css|json|md|html)$/;
const TEST_FILE_RE = /\.(test|spec)\.(ts|tsx|js|jsx|mjs|cjs)$/;

const TS_SUPPRESSION_RULES = [
  {
    rule: 'P0_NO_ESLINT_DISABLE',
    re: /eslint-disable/,
    hint: 'Remove eslint-disable and fix the underlying lint violation or split the module.',
  },
  {
    rule: 'P0_NO_TS_IGNORE',
    re: /@ts-ignore/,
    hint: 'Remove @ts-ignore and provide accurate TypeScript types.',
  },
  {
    rule: 'P0_NO_TS_EXPECT_ERROR',
    re: /@ts-expect-error/,
    hint: 'Remove @ts-expect-error and resolve the type mismatch directly.',
  },
  {
    rule: 'P0_NO_TS_NOCHECK',
    re: /@ts-nocheck/,
    hint: 'Remove @ts-nocheck and enable full TypeScript checking for this file.',
  },
];

const EXPLICIT_ANY_RE = /(:\s*any\b|\bas\s+any\b|<any>)/;
const HOST_PATH_RE = /(?:\/Users\/(?!<user>)|\/home\/(?!<user>)|C:\\Users\\(?!<user>))[A-Za-z0-9._-]+/;

function scanFrontendAndScripts() {
  const candidates = [...walkFiles('src'), ...walkFiles('scripts')];
  for (const relPath of candidates) {
    if (EXCLUDED_P0_FILES.has(relPath)) continue;
    if (TEST_FILE_RE.test(relPath) || relPath.includes('/__tests__/')) continue;
    if (!TEXT_EXT_RE.test(relPath)) continue;

    const content = fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
    const lines = content.split(/\r?\n/);
    const isCode = CODE_EXT_RE.test(relPath);

    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx] ?? '';
      const trimmed = line.trim();

      if (HOST_PATH_RE.test(line)) {
        reportViolation(
          relPath,
          idx + 1,
          'P0_NO_HOST_PATH',
          'Replace hardcoded local user path with relative path, $HOME, or /Users/<user> placeholder.',
        );
      }

      if (!isCode) continue;

      for (const item of TS_SUPPRESSION_RULES) {
        if (item.re.test(line)) {
          reportViolation(relPath, idx + 1, item.rule, item.hint);
        }
      }

      const isCommentLine = trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*');
      if (!isCommentLine && EXPLICIT_ANY_RE.test(line)) {
        reportViolation(
          relPath,
          idx + 1,
          'P0_NO_EXPLICIT_ANY',
          'Replace explicit any with a concrete type, unknown, or discriminated union.',
        );
      }
    }
  }
}

const RUST_P0_RULES = [
  {
    rule: 'P0_RUST_NO_UNWRAP',
    re: /\.unwrap\s*\(/,
    hint: 'Propagate errors with ? or match/if-let instead of unwrap() in production Rust paths.',
  },
  {
    rule: 'P0_RUST_NO_EXPECT',
    re: /\.expect\s*\(/,
    hint: 'Return structured Result errors instead of expect() in production Rust paths.',
  },
  {
    rule: 'P0_RUST_NO_PANIC',
    re: /\bpanic!\s*\(/,
    hint: 'Return a typed domain error instead of panic!() in production Rust paths.',
  },
  {
    rule: 'P0_RUST_NO_TODO',
    re: /\btodo!\s*\(/,
    hint: 'Complete the implementation or return an explicit unsupported error instead of todo!().',
  },
  {
    rule: 'P0_RUST_NO_DBG',
    re: /\bdbg!\s*\(/,
    hint: 'Remove dbg!() debug macro from production Rust code.',
  },
  {
    rule: 'P0_RUST_NO_PRINTLN',
    re: /\bprintln!\s*\(/,
    hint: 'Remove println!() from production Rust code (use structured diagnostics or tracing).',
  },
];

function scanRustSources() {
  const rsFiles = walkFiles('src-tauri/src').filter((f) => f.endsWith('.rs'));
  for (const relPath of rsFiles) {
    const content = fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
    const lines = content.split(/\r?\n/);

    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx] ?? '';
      const trimmed = line.trim();
      if (/^#\[\s*cfg\s*\(\s*test\s*\)\s*\]/.test(trimmed)) {
        break;
      }
      if (HOST_PATH_RE.test(line)) {
        reportViolation(
          relPath,
          idx + 1,
          'P0_NO_HOST_PATH',
          'Replace hardcoded local user path with sanitized placeholder.',
        );
      }
      if (trimmed.startsWith('//')) continue;
      for (const item of RUST_P0_RULES) {
        if (item.re.test(line)) {
          reportViolation(relPath, idx + 1, item.rule, item.hint);
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 1b. Four-File Version Alignment (package.json, tauri.conf.json, Cargo.toml, Cargo.lock)
// ---------------------------------------------------------------------------
function findJsonVersion(relPath) {
  const abs = path.join(ROOT_DIR, relPath);
  if (!fs.existsSync(abs)) {
    reportViolation(relPath, 1, 'VERSION_FILE_MISSING', `Required version file ${relPath} not found.`);
    return null;
  }
  const raw = fs.readFileSync(abs, 'utf8');
  const lines = raw.split(/\r?\n/);
  const parsed = JSON.parse(raw);
  const version = typeof parsed.version === 'string' ? parsed.version : '';
  const lineIdx = lines.findIndex((l) => /"version"\s*:/.test(l));
  return { version, line: lineIdx >= 0 ? lineIdx + 1 : 1 };
}

function parseCargoTomlPackage(relPath) {
  const abs = path.join(ROOT_DIR, relPath);
  if (!fs.existsSync(abs)) {
    reportViolation(relPath, 1, 'VERSION_FILE_MISSING', `Required file ${relPath} not found.`);
    return null;
  }
  const lines = fs.readFileSync(abs, 'utf8').split(/\r?\n/);
  let inPackage = false;
  let name = '';
  let version = '';
  let versionLine = 1;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = (lines[i] ?? '').trim();
    if (trimmed.startsWith('[')) {
      inPackage = trimmed === '[package]';
      continue;
    }
    if (!inPackage) continue;
    const nameMatch = trimmed.match(/^name\s*=\s*"([^"]+)"/);
    if (nameMatch?.[1]) name = nameMatch[1];
    const verMatch = trimmed.match(/^version\s*=\s*"([^"]+)"/);
    if (verMatch?.[1]) {
      version = verMatch[1];
      versionLine = i + 1;
    }
  }
  return { name, version, line: versionLine };
}

function parseCargoLockPackageVersion(relPath, packageName) {
  const abs = path.join(ROOT_DIR, relPath);
  if (!fs.existsSync(abs)) {
    reportViolation(relPath, 1, 'VERSION_FILE_MISSING', `Required file ${relPath} not found.`);
    return null;
  }
  const lines = fs.readFileSync(abs, 'utf8').split(/\r?\n/);
  let inBlock = false;
  let matchedName = false;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = (lines[i] ?? '').trim();
    if (trimmed === '[[package]]') {
      inBlock = true;
      matchedName = false;
      continue;
    }
    if (trimmed.startsWith('[') && trimmed !== '[[package]]') {
      inBlock = false;
      matchedName = false;
      continue;
    }
    if (!inBlock) continue;

    const nameMatch = trimmed.match(/^name\s*=\s*"([^"]+)"/);
    if (nameMatch?.[1]) {
      matchedName = nameMatch[1] === packageName;
      continue;
    }
    if (matchedName) {
      const verMatch = trimmed.match(/^version\s*=\s*"([^"]+)"/);
      if (verMatch?.[1]) {
        return { version: verMatch[1], line: i + 1 };
      }
    }
  }
  reportViolation(
    relPath,
    1,
    'CARGO_LOCK_PACKAGE_MISSING',
    `Root package "${packageName}" not found in ${relPath}. Run "npm run verify:rust" to sync Cargo.lock.`,
  );
  return null;
}

function checkVersionAlignment() {
  const pkg = findJsonVersion('package.json');
  const tauriConf = findJsonVersion('src-tauri/tauri.conf.json');
  const cargoToml = parseCargoTomlPackage('src-tauri/Cargo.toml');
  if (!pkg || !tauriConf || !cargoToml) return;

  const expected = pkg.version;
  if (tauriConf.version !== expected) {
    reportViolation(
      'src-tauri/tauri.conf.json',
      tauriConf.line,
      'VERSION_MISMATCH',
      `Expected version "${expected}" (from package.json), found "${tauriConf.version}".`,
    );
  }
  if (cargoToml.version !== expected) {
    reportViolation(
      'src-tauri/Cargo.toml',
      cargoToml.line,
      'VERSION_MISMATCH',
      `Expected version "${expected}" (from package.json), found "${cargoToml.version}".`,
    );
  }
  if (cargoToml.name) {
    const cargoLock = parseCargoLockPackageVersion('src-tauri/Cargo.lock', cargoToml.name);
    if (cargoLock && cargoLock.version !== expected) {
      reportViolation(
        'src-tauri/Cargo.lock',
        cargoLock.line,
        'VERSION_MISMATCH',
        `Expected ${cargoToml.name} version "${expected}" (from package.json), found "${cargoLock.version}". Run "npm run verify:rust" to update Cargo.lock.`,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 1c. Debt Ratchet Lock (src/index.css line cap & unlayered !important cap)
// ---------------------------------------------------------------------------
function measureCssMetrics() {
  const indexCssRel = 'src/index.css';
  const indexCssAbs = path.join(ROOT_DIR, indexCssRel);
  const indexCssContent = fs.existsSync(indexCssAbs) ? fs.readFileSync(indexCssAbs, 'utf8') : '';
  const indexCssLines = countFileLines(indexCssContent);

  const cssFiles = walkFiles('src').filter((f) => f.endsWith('.css'));
  let unlayeredImportantCount = 0;
  /** @type {{ file: string; line: number } | null} */
  let lastImportantLoc = null;

  for (const relFile of cssFiles) {
    const lines = fs.readFileSync(path.join(ROOT_DIR, relFile), 'utf8').split(/\r?\n/);
    let braceDepth = 0;
    /** @type {number | null} */
    let layerStartDepth = null;

    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i] ?? '';
      const stripped = rawLine.replace(/\/\*.*?\*\//g, '');
      const trimmed = stripped.trim();

      if (trimmed.startsWith('@layer ') && trimmed.includes('{') && layerStartDepth === null) {
        layerStartDepth = braceDepth;
      }

      if (layerStartDepth === null) {
        const matches = stripped.match(/!important\b/g);
        if (matches && matches.length > 0) {
          unlayeredImportantCount += matches.length;
          lastImportantLoc = { file: relFile, line: i + 1 };
        }
      }

      for (const ch of stripped) {
        if (ch === '{') {
          braceDepth++;
        } else if (ch === '}') {
          braceDepth--;
          if (layerStartDepth !== null && braceDepth <= layerStartDepth) {
            layerStartDepth = null;
          }
        }
      }
    }
  }

  return { indexCssLines, unlayeredImportantCount, lastImportantLoc };
}

function handleRatchetBaseline() {
  const metrics = measureCssMetrics();

  if (UPDATE_MODE) {
    if (fs.existsSync(BASELINE_PATH)) {
      const prev = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
      if (
        typeof prev.indexCssMaxLines === 'number' &&
        metrics.indexCssLines > prev.indexCssMaxLines
      ) {
        reportViolation(
          'src/index.css',
          metrics.indexCssLines,
          'RATCHET_INCREASE_DENIED',
          `Cannot raise indexCssMaxLines from ${prev.indexCssMaxLines} to ${metrics.indexCssLines}. Reduce src/index.css lines first.`,
        );
      }
      if (
        typeof prev.unlayeredImportantMaxCount === 'number' &&
        metrics.unlayeredImportantCount > prev.unlayeredImportantMaxCount
      ) {
        const loc = metrics.lastImportantLoc ?? { file: BASELINE_REL, line: 1 };
        reportViolation(
          loc.file,
          loc.line,
          'RATCHET_INCREASE_DENIED',
          `Cannot raise unlayeredImportantMaxCount from ${prev.unlayeredImportantMaxCount} to ${metrics.unlayeredImportantCount}. Remove new unlayered !important declarations first.`,
        );
      }
      if (violations.length > 0) return;
    }

    const nextBaseline = {
      schemaVersion: 1,
      indexCssMaxLines: metrics.indexCssLines,
      unlayeredImportantMaxCount: metrics.unlayeredImportantCount,
    };
    fs.writeFileSync(BASELINE_PATH, `${JSON.stringify(nextBaseline, null, 2)}\n`, 'utf8');
    console.log(
      `[AUDIT_RATCHET] Baseline locked in ${BASELINE_REL}: indexCssMaxLines=${nextBaseline.indexCssMaxLines}, unlayeredImportantMaxCount=${nextBaseline.unlayeredImportantMaxCount}`,
    );
    return;
  }

  if (!fs.existsSync(BASELINE_PATH)) {
    reportViolation(
      BASELINE_REL,
      1,
      'BASELINE_MISSING',
      `Missing ${BASELINE_REL}. Run "npm run audit:ratchet:update" to initialize the ratchet baseline.`,
    );
    return;
  }

  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
  if (metrics.indexCssLines > baseline.indexCssMaxLines) {
    reportViolation(
      'src/index.css',
      metrics.indexCssLines,
      'RATCHET_INDEX_CSS_LINES',
      `src/index.css has ${metrics.indexCssLines} lines (ratchet max: ${baseline.indexCssMaxLines}). src/index.css is frozen; extract new styles into src/styles/*.css.`,
    );
  }
  if (metrics.unlayeredImportantCount > baseline.unlayeredImportantMaxCount) {
    const loc = metrics.lastImportantLoc ?? { file: 'src/index.css', line: 1 };
    reportViolation(
      loc.file,
      loc.line,
      'RATCHET_UNLAYERED_IMPORTANT',
      `Found ${metrics.unlayeredImportantCount} unlayered !important declarations across src/**/*.css (ratchet max: ${baseline.unlayeredImportantMaxCount}). Avoid unlayered !important.`,
    );
  }

  if (
    violations.length === 0 &&
    (metrics.indexCssLines < baseline.indexCssMaxLines ||
      metrics.unlayeredImportantCount < baseline.unlayeredImportantMaxCount)
  ) {
    console.log(
      `[AUDIT_RATCHET] Debt decreased (index.css: ${metrics.indexCssLines}/${baseline.indexCssMaxLines}, unlayered !important: ${metrics.unlayeredImportantCount}/${baseline.unlayeredImportantMaxCount}). Run "npm run audit:ratchet:update" to lock in the lower watermark.`,
    );
  }
}

scanFrontendAndScripts();
scanRustSources();
checkVersionAlignment();
handleRatchetBaseline();

if (violations.length > 0) {
  for (const v of violations) {
    console.error(`[AUDIT_RATCHET] ${v.file}:${v.line} | ${v.rule} | ${v.hint}`);
  }
  process.exit(1);
}
