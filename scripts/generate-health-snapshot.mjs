import { execFileSync, spawnSync } from 'node:child_process';
import console from 'node:console';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const repoRoot = process.cwd();
const outPath = path.join(repoRoot, '.cbs-health-snapshot.json');

function getShortCommit() {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim() || 'UNKNOWN';
  } catch {
    return 'UNKNOWN';
  }
}

function measureEslint() {
  const res = spawnSync('npx', ['eslint', '.', '--format', 'json'], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  try {
    const data = JSON.parse(res.stdout || '[]');
    let eslintErrors = 0;
    let eslintWarnings = 0;
    for (const item of data) {
      eslintErrors += item.errorCount || 0;
      eslintWarnings += item.warningCount || 0;
    }
    return { eslintErrors, eslintWarnings };
  } catch {
    return { eslintErrors: -1, eslintWarnings: -1 };
  }
}

function measureVerify() {
  const t0 = Date.now();
  const res = spawnSync('npm', ['run', 'verify'], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  const verifyDurationSec = Math.round(((Date.now() - t0) / 1000) * 100) / 100;
  const combined = `${res.stdout || ''}\n${res.stderr || ''}`;
  const filesMatch = combined.match(/Test Files\s+(?:\d+\s+failed\s*\|\s*)?(\d+)\s+passed\s*\((\d+)\)/);
  const testsMatch = combined.match(/Tests\s+(?:(\d+)\s+failed\s*\|\s*)?(\d+)\s+passed\s*\((\d+)\)/);
  return {
    verifyPassed: res.status === 0,
    verifyDurationSec,
    vitestFiles: filesMatch ? Number(filesMatch[2]) : 0,
    vitestPassed: testsMatch ? Number(testsMatch[2]) : 0,
    vitestFailed: testsMatch && testsMatch[1] ? Number(testsMatch[1]) : 0,
  };
}

const eslintStats = measureEslint();
const verifyStats = measureVerify();
const snapshot = {
  commit: getShortCommit(),
  generatedAt: new Date().toISOString(),
  ...eslintStats,
  ...verifyStats,
};

fs.writeFileSync(outPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
console.log('Health snapshot written to .cbs-health-snapshot.json:', snapshot);
