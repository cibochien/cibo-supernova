import { useEffect, useMemo, useState } from 'react';
import {
  benchmarkHuffman,
  huffmanEngine,
  type HuffmanBenchMetrics,
  type HuffmanSnapshot,
} from '../../logic/sandbox/engines/huffmanCodec';
import type { BenchmarkResult } from '../../logic/sandbox/types';
import { ComplexityBadge } from './ComplexityBadge';
import { HuffmanTreeSvg } from './HuffmanTreeSvg';
import { MetricsComparisonPanel } from './MetricsComparisonPanel';
import { SandboxAcademicDrawer } from './SandboxAcademicDrawer';

const MAX_INPUT_CHARS = 2000;
const BIT_PREVIEW_LIMIT = 240;

const PRESETS = [
  { labelZh: '英文', labelEn: 'EN', text: 'supernova binary tree compression' },
  { labelZh: '中文+Emoji', labelEn: 'ZH+Emoji', text: '二元樹霍夫曼壓縮 🌳🐋🐋🌳' },
  { labelZh: '單字元 "aaaa"', labelEn: '"aaaa"', text: 'aaaa' },
] as const;

export function HuffmanSimView({
  isEn,
  onSnapshotChange,
}: {
  readonly isEn: boolean;
  readonly onSnapshotChange?: (snapshot: HuffmanSnapshot) => void;
}) {
  const [text, setText] = useState<string>('supernova tree compression 🐋🐋');
  const [benchResult, setBenchResult] =
    useState<BenchmarkResult<HuffmanBenchMetrics> | null>(null);

  const snapshot = useMemo(() => huffmanEngine.simulate(text), [text]);
  useEffect(() => {
    onSnapshotChange?.(snapshot);
  }, [onSnapshotChange, snapshot]);
  const utf8SavedPct = Math.round(snapshot.utf8SavingsRatio * 1000) / 10;

  return (
    <div className="space-y-3 text-xs">
      {/* 一句話直覺結論卡 */}
      <div className="cbs-skin-accent-banner flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 dark:border-emerald-800/60 dark:bg-emerald-950/35">
        <div className="text-sm font-bold text-emerald-900 dark:text-emerald-100">
          {snapshot.utf8Bits === 0
            ? isEn
              ? 'Type any sentence to see how much space compression saves.'
              : '輸入任意句子，立刻看壓縮後省下多少空間。'
            : isEn
              ? `✨ Saved ${utf8SavedPct}% space (${snapshot.utf8Bits} → ${snapshot.huffmanDataBits} bits, 100% lossless)`
              : `✨ 省下 ${utf8SavedPct}% 空間（從 ${snapshot.utf8Bits} bits 縮成 ${snapshot.huffmanDataBits} bits，100% 原文還原）`}
        </div>
      </div>
      <div className="cbs-skin-card space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/80 p-3 dark:border-zinc-800 dark:bg-zinc-900/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-zinc-700 dark:text-zinc-200">
            {isEn ? 'Input Text (Unicode & Emoji Safe):' : '壓縮測試文字（支援中文／Emoji／單一重複字元）：'}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset.labelEn}
                type="button"
                onClick={() => setText(preset.text)}
                className="rounded border border-zinc-300 bg-white px-2 py-0.5 font-mono text-[10px] text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                {isEn ? preset.labelEn : preset.labelZh}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setBenchResult(benchmarkHuffman(20000))}
              className="cbs-skin-btn-primary btn-craft-linear rounded-lg border border-zinc-900 bg-zinc-900 px-3 py-1 font-mono text-[11px] font-bold text-white hover:bg-zinc-800 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
            >
              {isEn ? '20K CHAR BENCH' : '2萬字壓測'}
            </button>
          </div>
        </div>
        <textarea
          rows={2}
          maxLength={MAX_INPUT_CHARS}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span
            className={`rounded-full px-2 py-0.5 font-bold ${
              snapshot.losslessVerified
                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                : 'bg-rose-100 text-rose-900'
            }`}
          >
            {snapshot.losslessVerified
              ? isEn
                ? '✓ Decode === Input (100% Lossless)'
                : '✓ 解碼 100% 無損還原驗證通過'
              : '✗ Mismatch'}
          </span>
          <span className="font-mono text-zinc-500">
            {isEn
              ? `vs. 8-bit Fixed: Data ${(snapshot.dataSavingsRatio * 100).toFixed(1)}% · With Header ${(snapshot.totalSavingsRatio * 100).toFixed(1)}%`
              : `對比 8-bit 固定編碼：純資料省 ${(snapshot.dataSavingsRatio * 100).toFixed(1)}%・含碼表標頭 ${(snapshot.totalSavingsRatio * 100).toFixed(1)}%`}
          </span>
        </div>
      </div>

      <MetricsComparisonPanel
        treeHeader="Huffman"
        baselineHeader="UTF-8 / 8-bit"
        rows={[
          {
            label: isEn ? 'Pure Data vs. UTF-8 Bits' : '純資料 vs. 原始 UTF-8 位元',
            treeValue: `${snapshot.huffmanDataBits} bits`,
            baselineValue: `${snapshot.utf8Bits} bits`,
            highlight: true,
          },
          {
            label: isEn ? 'With Codebook Header (Honest)' : '含碼表標頭總位元（誠實估算）',
            treeValue: `${snapshot.totalWithHeaderBits} bits (+${snapshot.estimatedHeaderBits})`,
            baselineValue: `${snapshot.utf8Bits} bits`,
          },
          ...(benchResult?.status === 'completed'
            ? [
                {
                  label: isEn ? '20K Encode / Decode' : '2萬字編碼／解碼耗時',
                  treeValue: `${benchResult.metrics.encodeMs.toFixed(2)} / ${benchResult.metrics.decodeMs.toFixed(2)} ms`,
                  baselineValue: `${benchResult.metrics.fixedBits.toLocaleString()} bits`,
                  highlight: true,
                },
              ]
            : []),
        ]}
      />

      <HuffmanTreeSvg visual={snapshot.treeVisual} isEn={isEn} />

      {/* 可收合編碼細節（位元串預覽 + 二進位碼表 + Min-Heap 合併步驟，預設收合保持版面精簡） */}
      <details className="cbs-skin-card rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-[11px] font-bold text-zinc-700 select-none hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-900">
          <span>
            {isEn
              ? `Bitstream, Codebook (${snapshot.codeTable.length}) & Merge Steps (${snapshot.mergeSteps.length})`
              : `編碼細節：位元串（${snapshot.huffmanDataBits} bits）・碼表（${snapshot.codeTable.length}）・合併步驟（${snapshot.mergeSteps.length}）`}
          </span>
          <span className="font-normal text-zinc-400">{isEn ? 'Expand ▼' : '展開檢視 ▼'}</span>
        </summary>
        <div className="space-y-3 border-t border-zinc-200/80 p-3 dark:border-zinc-800">
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className="font-bold text-zinc-800 dark:text-zinc-100">
                {isEn ? 'Encoded Bitstream Preview' : '即時編碼位元串預覽'}
              </span>
              <span className="font-mono text-[10px] text-zinc-500">
                {snapshot.huffmanDataBits} bits
              </span>
            </div>
            <p className="break-all font-mono text-[10px] leading-relaxed text-zinc-600 dark:text-zinc-300">
              {snapshot.encodedBits.length === 0
                ? '—'
                : snapshot.encodedBits.length > BIT_PREVIEW_LIMIT
                  ? `${snapshot.encodedBits.slice(0, BIT_PREVIEW_LIMIT)}… (+${snapshot.encodedBits.length - BIT_PREVIEW_LIMIT} bits)`
                  : snapshot.encodedBits}
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="max-h-40 overflow-y-auto rounded-lg border border-zinc-200 bg-zinc-50/60 p-2.5 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="mb-1.5 font-bold text-zinc-800 dark:text-zinc-100">
                {isEn ? 'Binary Codebook' : 'Huffman 二進位碼表'}
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                {snapshot.codeTable.map((row) => (
                  <span
                    key={row.char}
                    className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 dark:border-zinc-800 dark:bg-zinc-950"
                  >
                    <strong className="text-indigo-700 dark:text-indigo-300">
                      {row.char === ' ' ? '␣' : row.char === '\n' ? '\\n' : row.char}
                    </strong>
                    ({row.freq}): {row.code}
                  </span>
                ))}
              </div>
            </div>

            <div className="max-h-40 overflow-y-auto rounded-lg border border-zinc-200 bg-zinc-50/60 p-2.5 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="mb-1.5 font-bold text-zinc-800 dark:text-zinc-100">
                {isEn ? 'Min-Heap Merge Steps' : 'Min-Heap 合併建樹步驟'}
              </div>
              <ol className="space-y-1 font-mono text-[10px] text-zinc-600 dark:text-zinc-400">
                {snapshot.mergeSteps.slice(0, 12).map((s) => (
                  <li key={s.step}>
                    #{s.step}: {s.leftLabel} + {s.rightLabel} → freq {s.mergedFreq}
                  </li>
                ))}
                {snapshot.mergeSteps.length === 0 ? (
                  <li>{isEn ? 'No merges needed (≤ 1 unique char)' : '單一或空字元無需合併'}</li>
                ) : null}
              </ol>
            </div>
          </div>
        </div>
      </details>

      <SandboxAcademicDrawer isEn={isEn}>
        <div className="grid gap-2 md:grid-cols-2">
          <ComplexityBadge title="Huffman Build" notation={snapshot.complexity.build} />
          <ComplexityBadge title="Encode / Decode" notation={snapshot.complexity.encodeDecode} />
        </div>
      </SandboxAcademicDrawer>
    </div>
  );
}
