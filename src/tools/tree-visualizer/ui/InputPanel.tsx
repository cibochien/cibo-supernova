import type { ChangeEvent, FormEvent } from 'react';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePreferences } from '../../../shell/preferences';
import { ThemedSelect } from '../../../shell/ThemedSelect';
import type { RandomTreeShape } from '../logic/types';

interface InputPanelProps {
  readonly inputText: string;
  readonly onInputTextChange: (value: string) => void;
  readonly onApplyText: (text: string) => void;
  readonly onGenerateRandom: (nodeCount: number, shape: RandomTreeShape) => void;
  readonly onFileLoaded: (text: string, fileName: string) => void;
  readonly statusMessage: string | null;
}

export function InputPanel({
  inputText,
  onInputTextChange,
  onApplyText,
  onGenerateRandom,
  onFileLoaded,
  statusMessage,
}: InputPanelProps) {
  const { locale, uiSkin } = usePreferences();
  const isEn = locale === 'en';
  const [randomCount, setRandomCount] = useState<number>(11);
  const [randomShape, setRandomShape] = useState<RandomTreeShape>('random');
  const [importModalOpen, setImportModalOpen] = useState<boolean>(false);
  const [promptCopied, setPromptCopied] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const aiTreePrompt = isEn
    ? 'Generate a binary tree in compact level-order JSON array format (use null for missing children), e.g. [50, 30, 70, 20, 40, null, 80]. Output ONLY the raw JSON array (no markdown fences or explanation) so I can save it as a .json/.txt file and import it into Cibo Supernova. Topic / requirements: <describe your tree here, e.g., 12-node balanced BST>.'
    : '請幫我產生一棵二元樹，格式必須是「精簡層序 JSON 陣列」（空子節點請用 null 表示），例如：[50, 30, 70, 20, 40, null, 80]。請只輸出純 JSON 陣列內容（不要加程式碼區塊標記或多餘說明），方便我直接存成 .txt / .json 匯入 Cibo Supernova。我的需求：<在這裡填入需求，例如：12 個節點的二元搜尋樹 / 紅黑樹範例>。';

  const handleCopyAiPrompt = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(aiTreePrompt);
      }
      setPromptCopied(true);
      window.setTimeout(() => setPromptCopied(false), 2000);
    } catch {
      // 忽略剪貼簿權限限制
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
    <section className="border-b border-slate-200 bg-white px-3.5 py-3 sm:px-5 sm:py-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {isEn ? 'Tree Visualizer' : '樹狀圖模擬器'}
          </h2>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:gap-6">
        {/* 手動輸入 */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-2 lg:col-span-5">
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
              data-demo-id="input-build-btn"
              className="btn-craft-swiss shrink-0 self-start rounded-lg border border-zinc-900 px-4 py-2 font-mono text-xs font-bold text-zinc-900 hover:text-white dark:border-zinc-200 dark:text-zinc-100 dark:hover:text-zinc-950"
            >
              <span className="relative z-10">{isEn ? 'Build Tree' : '套用建樹'}</span>
            </button>
          </div>
        </form>

        {/* 隨機產生測資與檔案匯入（同排精簡佈局；電腦版保留左側分隔與充裕間距） */}
        <div className="flex flex-col gap-2 lg:col-span-7 lg:border-l lg:border-slate-200 lg:pl-6 dark:lg:border-slate-800">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {isEn ? 'Random Generator & File Import' : '隨機產生測資 ／ 檔案匯入'}
          </span>
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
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
              className="h-8 w-20 rounded-lg border border-slate-300 bg-white px-2.5 font-sans text-xs font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            />
            <ThemedSelect
              value={randomShape}
              onChange={(v) => setRandomShape(v as RandomTreeShape)}
              ariaLabel={isEn ? 'Random tree shape' : '隨機樹形狀'}
              groups={[
                {
                  label: isEn ? 'Tree Shape' : '隨機樹形狀',
                  accent: 'indigo',
                  options: [
                    { value: 'random', label: isEn ? 'Random Binary Tree' : '隨機二元樹' },
                    { value: 'balanced', label: isEn ? 'Balanced Tree' : '完整平衡樹' },
                    { value: 'left-skewed', label: isEn ? 'Left-Skewed Tree' : '極端左斜樹' },
                    { value: 'right-skewed', label: isEn ? 'Right-Skewed Tree' : '極端右斜樹' },
                  ],
                },
              ]}
            />
            <button
              type="button"
              onClick={() => onGenerateRandom(randomCount, randomShape)}
              className="btn-craft-keycap inline-flex h-8 items-center rounded-lg border border-zinc-900 bg-zinc-100 px-3 font-sans text-xs font-bold text-zinc-900 dark:border-zinc-500 dark:bg-zinc-800 dark:text-zinc-100"
            >
              {isEn ? 'Generate' : '隨機產生'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv,.json,text/plain,text/csv,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              title={isEn ? 'Import .txt / .csv / .json' : '匯入 .txt / .csv / .json 檔案'}
              className="group/import btn-craft-linear inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-3 font-sans text-xs font-semibold text-zinc-700 hover:border-zinc-500 hover:bg-white dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200"
            >
              {uiSkin === 'default' ? (
                <span aria-hidden="true" className="import-file-part inline-block">
                  📂
                </span>
              ) : (
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {/* 上方資料頁片：hover 時掉入下方資料夾 */}
                  <g className="import-file-part">
                    <path d="M6 1.75h3.5l1.5 1.5V6.5H6V1.75Z" fill="currentColor" fillOpacity="0.16" />
                    <path d="M7.3 3.7h2.4M7.3 5h1.8" strokeWidth="1.1" />
                  </g>
                  {/* 下方資料夾外殼 */}
                  <path d="M2 5.2a1 1 0 0 1 1-1h2.4l1.1 1.2H13a1 1 0 0 1 1 1v6.1a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5.2Z" />
                </svg>
              )}
              <span>{isEn ? 'Import' : '匯入'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('cbs:open-export-studio'))}
              title={isEn ? 'Export current view (SVG / PNG)' : '開啟匯出中心（SVG / PNG）'}
              className="group/dl btn-craft-linear hidden h-8 shrink-0 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 font-sans text-xs font-semibold text-zinc-700 hover:border-indigo-400 hover:bg-indigo-50/60 hover:text-indigo-700 md:inline-flex dark:border-zinc-700 dark:bg-zinc-800/70 dark:text-zinc-200 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/50"
            >
              {uiSkin === 'default' ? (
                <span aria-hidden="true" className="dl-arrow-part inline-block">
                  📥
                </span>
              ) : (
                <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path className="dl-arrow-part" d="M7 2v7.2M4.2 6.5 7 9.3l2.8-2.8" />
                  <path d="M2.5 11.8h9" />
                </svg>
              )}
              <span>{isEn ? 'Export' : '匯出'}</span>
            </button>
          </div>
        </div>
      </div>

      {importModalOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="cbs-modal-backdrop-enter fixed inset-0 z-[90] flex items-center justify-center bg-zinc-950/55 p-4 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-label={isEn ? 'Import Tree File' : '匯入樹檔案與 AI 建樹提示詞'}
              onClick={() => setImportModalOpen(false)}
            >
              <div
                className="cbs-modal-sheet-enter liquid-glass w-full max-w-md rounded-2xl p-5 text-zinc-900 shadow-2xl dark:text-zinc-100"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">
                    {isEn
                      ? 'Import Tree File (.txt / .csv / .json)'
                      : '匯入樹檔案（.txt / .csv / .json）'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setImportModalOpen(false)}
                    className="rounded-lg border border-zinc-300/80 px-2 py-0.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    ✕
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setImportModalOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="mt-4 w-full rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  {isEn ? '📂 Choose Local File to Import' : '📂 直接選擇本機檔案匯入'}
                </button>

                <div className="mt-4 rounded-xl border border-indigo-200/80 bg-indigo-50/60 p-3 dark:border-indigo-500/30 dark:bg-indigo-950/35">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                      {isEn ? '✨ Optional: AI Tree Prompt' : '✨ 選用：丟給 AI 幫你建樹的提示詞'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyAiPrompt()}
                      className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-indigo-500"
                    >
                      {promptCopied
                        ? isEn
                          ? '✓ Copied!'
                          : '✓ 已複製！'
                        : isEn
                          ? 'Copy Prompt'
                          : '複製提示詞'}
                    </button>
                  </div>
                  <p className="mt-2 select-all rounded-lg border border-indigo-200/60 bg-white/80 p-2 font-mono text-[10px] leading-relaxed text-zinc-700 dark:border-indigo-500/20 dark:bg-zinc-900/70 dark:text-zinc-300">
                    {aiTreePrompt}
                  </p>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}

      {statusMessage ? (
        <p className="mt-2 text-xs font-medium text-indigo-700">{statusMessage}</p>
      ) : null}
    </section>
  );
}
