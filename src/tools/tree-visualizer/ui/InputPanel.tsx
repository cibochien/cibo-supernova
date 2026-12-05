import type { ChangeEvent, FormEvent } from 'react';
import { useRef, useState } from 'react';
import { usePreferences } from '../../../shell/preferences';
import type { RandomTreeShape } from '../logic/types';

interface InputPanelProps {
  readonly inputText: string;
  readonly onInputTextChange: (value: string) => void;
  readonly onApplyText: (text: string) => void;
  readonly onGenerateRandom: (nodeCount: number, shape: RandomTreeShape) => void;
  readonly onFileLoaded: (text: string, fileName: string) => void;
  readonly nodeCount: number;
  readonly treeHeight: number;
  readonly statusMessage: string | null;
}

export function InputPanel({
  inputText,
  onInputTextChange,
  onApplyText,
  onGenerateRandom,
  onFileLoaded,
  nodeCount,
  treeHeight,
  statusMessage,
}: InputPanelProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [randomCount, setRandomCount] = useState<number>(11);
  const [randomShape, setRandomShape] = useState<RandomTreeShape>('random');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
          <p className="text-xs text-slate-500">
            {isEn ? (
              <>
                Compact level-order format (<code className="rounded bg-slate-100 px-1">null</code> omits descendants), supports commas, spaces, or newlines
              </>
            ) : (
              <>
                精簡層序格式（遇 <code className="rounded bg-slate-100 px-1">null</code> 不佔後續子節點位置），支援逗號、空白或換行分隔
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium">
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-700">
            {isEn ? 'Nodes: ' : '節點數：'}
            <strong className="text-slate-900">{nodeCount}</strong>
          </span>
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-700">
            {isEn ? 'Height: ' : '樹高：'}
            <strong className="text-slate-900">{treeHeight}</strong>
          </span>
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
              placeholder={isEn ? 'e.g. 10, 5, 15, 3, 7, null, 20' : '例如：10, 5, 15, 3, 7, null, 20'}
              className="min-h-[42px] flex-1 resize-y rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <button
              type="submit"
              className="shrink-0 self-start rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
            >
              {isEn ? 'Build Tree' : '套用建樹'}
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
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              {isEn ? 'Generate' : '隨機產生'}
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
            className="w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700"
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
