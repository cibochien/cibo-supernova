import type { ChangeEvent, FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../../../shell/preferences';
import { playDangerThud } from '../../../shell/sound';
import type { RandomTreeShape } from '../logic/types';

interface InputPanelProps {
  readonly inputText: string;
  readonly onInputTextChange: (value: string) => void;
  readonly onApplyText: (text: string) => void;
  readonly onGenerateRandom: (nodeCount: number, shape: RandomTreeShape) => void;
  readonly onClearCanvas: () => void;
  readonly onFileLoaded: (text: string, fileName: string) => void;
  readonly statusMessage: string | null;
}

export function InputPanel({
  inputText,
  onInputTextChange,
  onApplyText,
  onGenerateRandom,
  onClearCanvas,
  onFileLoaded,
  statusMessage,
}: InputPanelProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [randomCount, setRandomCount] = useState<number>(11);
  const [randomShape, setRandomShape] = useState<RandomTreeShape>('random');
  const [isHoldingClear, setIsHoldingClear] = useState<boolean>(false);
  const holdTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  const cancelHoldClear = () => {
    setIsHoldingClear(false);
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onApplyText(inputText);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const content = await file.text();
    onFileLoaded(content, file.name);
    event.target.value = '';
  };

  return (
    <section className="border-b border-slate-200 bg-white px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {isEn ? 'Tree Visualizer' : '樹狀圖模擬器'}
          </h2>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* 手動輸入 */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-2 lg:col-span-6">
          <label
            htmlFor="tree-input-textarea"
            className="text-xs font-semibold text-slate-700"
          >
            {isEn ? 'Manual Level-Order Input' : '手動輸入層序資料'}
          </label>
          <div className="flex gap-2">
            <textarea
              id="tree-input-textarea"
              rows={2}
              value={inputText}
              onChange={(event) => onInputTextChange(event.target.value)}
              title={
                isEn
                  ? 'Compact level-order format (null omits descendants), supports commas, spaces, or newlines'
                  : '精簡層序格式（遇 null 不佔後續子節點位置），支援逗號、空白或換行分隔'
              }
              placeholder={
                isEn
                  ? 'e.g. 10, 5, 15 or 10 5 15 3 7 null 20 (comma or space)'
                  : '例如：10, 5, 15 或 10 5 15 3 7 null 20（逗號或空格皆可）'
              }
              className="min-h-[42px] flex-1 resize-y rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <button
              type="submit"
              className="btn-craft-swiss shrink-0 self-start rounded-lg border border-zinc-900 px-4 py-2 font-mono text-xs font-bold text-zinc-900 hover:text-white dark:border-zinc-200 dark:text-zinc-100 dark:hover:text-zinc-950"
            >
              <span className="relative z-10">{isEn ? 'Build Tree' : '套用建樹'}</span>
            </button>
          </div>
        </form>

        {/* 隨機產生 */}
        <div className="flex flex-col gap-2 lg:col-span-4">
          <span className="text-xs font-semibold text-slate-700">
            {isEn ? 'Random Generator' : '隨機產生測資'}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              min={1}
              max={300}
              value={randomCount}
              onChange={(event) => {
                const parsed = Number.parseInt(event.target.value, 10);
                setRandomCount(Number.isNaN(parsed) ? 1 : Math.min(300, Math.max(1, parsed)));
              }}
              aria-label={isEn ? 'Random node count' : '隨機節點數量'}
              className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <select
              value={randomShape}
              onChange={(event) => setRandomShape(event.target.value as RandomTreeShape)}
              aria-label={isEn ? 'Random tree shape' : '隨機樹形狀'}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="random">{isEn ? 'Random Binary Tree' : '隨機二元樹'}</option>
              <option value="balanced">{isEn ? 'Balanced Tree' : '完整平衡樹'}</option>
              <option value="left-skewed">{isEn ? 'Left-Skewed Tree' : '極端左斜樹'}</option>
              <option value="right-skewed">{isEn ? 'Right-Skewed Tree' : '極端右斜樹'}</option>
            </select>
            <button
              type="button"
              onClick={() => onGenerateRandom(randomCount, randomShape)}
              className="btn-craft-keycap rounded-lg border border-zinc-900 bg-zinc-100 px-3 py-1.5 font-mono text-xs font-bold text-zinc-900 dark:border-zinc-500 dark:bg-zinc-800 dark:text-zinc-100"
            >
              {isEn ? 'Generate' : '隨機產生'}
            </button>
            <button
              type="button"
              data-skip-ui-click="true"
              title={isEn ? 'Hold 0.8s to clear canvas safely' : '長按 0.8 秒安全清空畫布（防止誤觸）'}
              onPointerDown={() => {
                setIsHoldingClear(true);
                if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
                holdTimerRef.current = window.setTimeout(() => {
                  setIsHoldingClear(false);
                  holdTimerRef.current = null;
                  playDangerThud(0.8);
                  onClearCanvas();
                }, 780);
              }}
              onPointerUp={cancelHoldClear}
              onPointerLeave={cancelHoldClear}
              onPointerCancel={cancelHoldClear}
              className="relative overflow-hidden rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 select-none dark:border-rose-800 dark:bg-zinc-900 dark:text-rose-300"
            >
              <span
                aria-hidden="true"
                className="btn-hold-fill pointer-events-none absolute inset-0 bg-rose-600/90"
                style={{
                  transform: isHoldingClear ? 'scaleX(1)' : 'scaleX(0)',
                  transitionDuration: isHoldingClear ? '780ms' : '160ms',
                }}
              />
              <span className={`relative z-10 transition-colors ${isHoldingClear ? 'text-white' : ''}`}>
                {isHoldingClear
                  ? isEn
                    ? 'Hold…'
                    : '按住確認…'
                  : isEn
                    ? 'Clear Canvas'
                    : '清空畫布'}
              </span>
            </button>
          </div>
        </div>

        {/* 檔案匯入（支援 .txt / .csv / .json） */}
        <div className="flex flex-col gap-2 lg:col-span-2">
          <span className="text-xs font-semibold text-slate-700">
            {isEn ? 'Import File' : '檔案匯入'}
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv,.json,text/plain,text/csv,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-craft-linear w-full rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 hover:border-zinc-500 hover:bg-white dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200"
          >
            {isEn ? 'Import (.txt/.csv/.json)' : '匯入檔案 (.txt/.csv/.json)'}
          </button>
        </div>
      </div>

      {statusMessage ? (
        <p className="mt-2 text-xs font-medium text-indigo-700">{statusMessage}</p>
      ) : null}
    </section>
  );
}
