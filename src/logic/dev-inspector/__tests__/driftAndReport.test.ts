import { DEV_INSPECTOR_META } from 'virtual:dev-inspector-meta';
import { describe, expect, it } from 'vitest';
import {
  generateAiStateReportMarkdown,
  sanitizeReportText,
} from '../aiReportGenerator';
import { ARCHITECTURE_REGISTRY } from '../architectureRegistry';
import {
  detectArchitectureDrift,
  isDriftNoisePath,
  isForbiddenTrackedPrefix,
} from '../driftDetector';
import type { ArchitectureRegistry } from '../types';

const SAMPLE_REGISTRY: ArchitectureRegistry = [
  {
    id: 'core',
    name: 'Core Module',
    primaryLanguage: 'typescript',
    dataStructure: 'Binary Tree',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N)',
    liveStatus: { kind: 'static', label: 'static' },
    explanation: { summary: 's', tradeoff: 't' },
    microComponents: [
      {
        id: 'c1',
        name: 'Builder',
        filePath: 'src/core/builder.ts',
        language: 'typescript',
        dataStructure: 'Tree',
        timeComplexity: 'O(N)',
        spaceComplexity: 'O(N)',
        explanation: { summary: 's', tradeoff: 't' },
      },
    ],
    trackedPaths: ['src/core/helpers/'],
  },
];

describe('dev-inspector drift detector, virtual module & AI report', () => {
  it('filters test/declaration/generated noise paths and detects UNTRACKED and MISSING accurately', () => {
    expect(isDriftNoisePath('src/core/__tests__/foo.test.ts')).toBe(true);
    expect(isDriftNoisePath('src/vite-env.d.ts')).toBe(true);
    expect(isDriftNoisePath('src/logic/dev-inspector/langStats.generated.json')).toBe(true);
    expect(isDriftNoisePath('src/core/builder.ts')).toBe(false);

    const drifted = detectArchitectureDrift(
      [
        'src/core/helpers/util.ts',
        'src/unlisted/newFeature.ts',
        'src/unlisted/newFeature.test.ts',
      ],
      SAMPLE_REGISTRY,
      '2026-12-14T00:00:00Z',
    );
    expect(drifted.status.kind).toBe('drifted');
    if (drifted.status.kind === 'drifted') {
      expect(drifted.status.missing).toEqual(['src/core/builder.ts']);
      expect(drifted.status.untracked).toEqual(['src/unlisted/newFeature.ts']);
    }

    const clean = detectArchitectureDrift(
      ['src/core/builder.ts', 'src/core/helpers/util.ts', 'src/core/builder.test.ts'],
      SAMPLE_REGISTRY,
      '2026-12-14T00:00:00Z',
    );
    expect(clean.status).toEqual({ kind: 'clean' });
  });

  it('resolves virtual:dev-inspector-meta in Vitest with relative paths only and zero drift', () => {
    expect(DEV_INSPECTOR_META.scannedFiles.length).toBeGreaterThan(10);
    for (const filePath of DEV_INSPECTOR_META.scannedFiles) {
      expect(filePath.startsWith('/Users/')).toBe(false);
      expect(/^[A-Za-z]:\\/.test(filePath)).toBe(false);
    }
    const drift = detectArchitectureDrift(
      DEV_INSPECTOR_META.scannedFiles,
      ARCHITECTURE_REGISTRY,
      DEV_INSPECTOR_META.generatedAt,
    );
    expect(drift.status).toEqual({ kind: 'clean' });
  });

  it('generates structured 5-section Markdown report and sanitizes absolute paths & secrets', () => {
    const sanitized = sanitizeReportText(
      'Path /Users/alice/repo/src/App.tsx and C:\\Users\\bob\\proj\\src-tauri\\src\\lib.rs and /Users/alice/secret.txt API_KEY=xyz123',
    );
    expect(sanitized).not.toContain('/Users/');
    expect(sanitized).not.toContain('C:\\Users\\');
    expect(sanitized).toContain('src/App.tsx');
    expect(sanitized).toContain('src-tauri/src/lib.rs');
    expect(sanitized).toContain('<REDACTED_PATH>');
    expect(sanitized).toContain('[REDACTED_SECRET]');

    const md = generateAiStateReportMarkdown({
      generatedAt: '2026-12-14T18:00:00Z',
      git: { status: 'available', branch: 'main', shortCommit: 'd99d00f', dirty: false },
      languageStats: DEV_INSPECTOR_META.languageStats,
      drift: {
        checkedAt: '2026-12-14T18:00:00Z',
        trackedCount: 1,
        scannedCount: 1,
        status: { kind: 'clean' },
      },
      registry: SAMPLE_REGISTRY,
      techStack: DEV_INSPECTOR_META.techStack,
      runtimeSummary: {
        activeToolId: 'tree-visualizer',
        activePaneCount: 1,
        registeredToolCount: 4,
      },
    });

    expect(md).toContain('## 1. 版本指紋');
    expect(md).toContain('## 2. 技術棧與語言佔比');
    expect(md).toContain('## 3. 架構斷層警示');
    expect(md).toContain('## 4. 架構註冊表摘要');
    expect(md).toContain('## 5. 當下畫布運行摘要');
    expect(md).toContain('## 6. 離線健康快照');
    expect(md).toContain('Top 10 Largest Files');
    expect(md).toContain('NOT_RUN');
    expect(md).toContain('CLEAN');
    expect(md).not.toContain('Canvas Metrics');

    const staleMd = generateAiStateReportMarkdown({
      generatedAt: '2026-12-15T00:00:00Z',
      git: { status: 'available', branch: 'main', shortCommit: 'head999', dirty: false },
      languageStats: DEV_INSPECTOR_META.languageStats,
      drift: { checkedAt: '2026-12-15T00:00:00Z', trackedCount: 1, scannedCount: 1, status: { kind: 'clean' } },
      registry: SAMPLE_REGISTRY,
      techStack: DEV_INSPECTOR_META.techStack,
      healthSnapshot: {
        status: 'available',
        commit: 'old1234',
        generatedAt: '2026-12-15T00:00:00Z',
        eslintErrors: 0,
        eslintWarnings: 69,
        vitestFiles: 36,
        vitestPassed: 154,
        vitestFailed: 0,
        verifyDurationSec: 7.9,
        verifyPassed: true,
      },
      runtimeSummary: { activeToolId: 'tree-visualizer', activePaneCount: 1, registeredToolCount: 4 },
    });
    expect(staleMd).toContain('`STALE` (snapshot@old1234 != head@head999)');
    expect(DEV_INSPECTOR_META.languageStats.topLargestFiles?.length).toBeLessThanOrEqual(10);
  });

  it('Test A: forbids top-level container directory prefixes in ARCHITECTURE_REGISTRY', () => {
    for (const macro of ARCHITECTURE_REGISTRY) {
      for (const tracked of macro.trackedPaths ?? []) {
        expect(isForbiddenTrackedPrefix(tracked)).toBe(false);
      }
    }
  });

  it('Test B: detects newly added feature files as UNTRACKED drift against real registry', () => {
    const simulatedScanned = [
      ...DEV_INSPECTOR_META.scannedFiles,
      'src/tools/future-tool/index.ts',
      'src/logic/new-feature/core.ts',
    ];
    const drift = detectArchitectureDrift(
      simulatedScanned,
      ARCHITECTURE_REGISTRY,
      '2026-12-14T18:30:00Z',
    );
    expect(drift.status.kind).toBe('drifted');
    if (drift.status.kind === 'drifted') {
      expect(drift.status.untracked).toContain('src/tools/future-tool/index.ts');
      expect(drift.status.untracked).toContain('src/logic/new-feature/core.ts');
    }
  });
});
