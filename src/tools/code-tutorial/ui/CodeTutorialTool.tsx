import type { KeyboardEvent } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePreferences } from '../../../shell/preferences';
import { ThemedSelect } from '../../../shell/ThemedSelect';
import { PaneToolbarSlot } from '../../../shell/workspacePane';
import { C_ARCHITECTURE_GUIDES } from '../logic/cArchitectureGuides';
import { runJsInSandbox, type CodeRunResult } from '../logic/codeRunner';
import {
  buildAiTutorPrompt,
  CODE_TUTORIAL_LESSONS,
  getCodeTutorialLesson,
  type TutorialLessonId,
} from '../logic/lessons';
import { CArchitectureCard } from './CArchitectureCard';

type EditorTab = 'js' | 'c' | 'py';

export function CodeTutorialTool() {
  const { locale, uiSkin } = usePreferences();
  const isClassicSkin = uiSkin === 'default';
  const isEn = locale === 'en';
  const [lessonId, setLessonId] = useState<TutorialLessonId>('binary-tree-basics');
  const lesson = useMemo(() => getCodeTutorialLesson(lessonId), [lessonId]);

  const [code, setCode] = useState<string>(lesson.starterJs);
  const [editorTab, setEditorTab] = useState<EditorTab>('js');
  const [autoRun, setAutoRun] = useState<boolean>(true);
  const [running, setRunning] = useState<boolean>(false);
  const [result, setResult] = useState<CodeRunResult | null>(null);
  const [promptCopied, setPromptCopied] = useState<boolean>(false);
  const [showPromptPreview, setShowPromptPreview] = useState<boolean>(false);
  const [showLessonDetail, setShowLessonDetail] = useState<boolean>(false);
  const runSeqRef = useRef<number>(0);

  const executeCode = useCallback(async (source: string) => {
    const mySeq = runSeqRef.current + 1;
    runSeqRef.current = mySeq;
    setRunning(true);
    const res = await runJsInSandbox(source, 1500);
    if (runSeqRef.current === mySeq) {
      setResult(res);
      setRunning(false);
    }
  }, []);

  const handleSelectLesson = (nextId: TutorialLessonId) => {
    const nextLesson = getCodeTutorialLesson(nextId);
    setLessonId(nextId);
    setCode(nextLesson.starterJs);
    setEditorTab('js');
    void executeCode(nextLesson.starterJs);
  };

  useEffect(() => {
    if (!autoRun) return;
    const timer = window.setTimeout(() => {
      void executeCode(code);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [code, autoRun, executeCode]);

  const aiPromptText = useMemo(
    () =>
      buildAiTutorPrompt({
        lesson,
        code,
        outputLines: result?.logs ?? [],
        errorMessage: result?.error ?? null,
        isEn,
      }),
    [lesson, code, result, isEn],
  );

  const handleCopyAiPrompt = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(aiPromptText);
      }
      setPromptCopied(true);
      window.setTimeout(() => setPromptCopied(false), 2000);
    } catch {
      setShowPromptPreview(true);
    }
  };

  const handleEditorKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      void executeCode(code);
      return;
    }
    if (event.key === 'Tab') {
      event.preventDefault();
      const el = event.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = `${code.slice(0, start)}  ${code.slice(end)}`;
      setCode(next);
      window.requestAnimationFrame(() => {
        el.selectionStart = start + 2;
        el.selectionEnd = start + 2;
      });
    }
  };

  return (
    <div className="cbs-skin-page flex h-full flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      <PaneToolbarSlot>
        <div className="cbs-skin-toolbar flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-white px-3.5 py-2 text-xs sm:px-4 sm:py-2.5 lg:px-5 lg:py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-2 lg:gap-3">
            <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {isEn ? 'Code Tutorial' : '程式教學'}
            </span>
            <ThemedSelect
              demoId="tutorial-lesson-select"
              ariaLabel={isEn ? 'Select lesson' : '選擇教學單元'}
              value={lessonId}
              onChange={(v) => handleSelectLesson(v as TutorialLessonId)}
              className="max-w-[260px]"
              groups={[
                {
                  label: isEn ? 'Data Structure Units' : '資料結構教學單元',
                  accent: 'indigo',
                  options: CODE_TUTORIAL_LESSONS.map((item) => ({
                    value: item.id,
                    label: isEn ? item.titleEn : item.titleZh,
                  })),
                },
              ]}
            />

            <button
              type="button"
              data-demo-id="tutorial-run-btn"
              onClick={() => void executeCode(code)}
              className="cbs-skin-btn-primary btn-craft-linear rounded-lg border border-indigo-600 bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-500"
            >
              {running ? (isEn ? 'Running...' : '執行中…') : isEn ? '▶ Run (⌘↵)' : '▶ 執行 (⌘↵)'}
            </button>

            <label className="flex cursor-pointer items-center gap-1.5 select-none text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={autoRun}
                onChange={(e) => setAutoRun(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
              />
              <span>{isEn ? 'Live Auto-Run' : '打字即時執行'}</span>
            </label>

            <button
              type="button"
              onClick={() => {
                setCode(lesson.starterJs);
                void executeCode(lesson.starterJs);
              }}
              className="cbs-skin-btn btn-craft-linear rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {isEn ? 'Reset' : '重設範本'}
            </button>
          </div>

          <button
            type="button"
            data-demo-id="tutorial-copy-prompt-btn"
            onClick={() => void handleCopyAiPrompt()}
            className="cbs-skin-btn btn-craft-linear inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-950/50 dark:text-indigo-200"
          >
            {promptCopied ? (
              <span>{isEn ? '✓ AI Tutor Prompt Copied!' : '✓ 已複製 AI 導師提示詞！'}</span>
            ) : (
              <>
                {isClassicSkin ? (
                  <span aria-hidden="true">🤖</span>
                ) : (
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2.5" y="4.5" width="11" height="8.5" rx="2" />
                    <path d="M8 2v2.5M6 8.5h.01M10 8.5h.01M6 11h4" />
                  </svg>
                )}
                <span>{isEn ? 'Copy AI Tutor Prompt' : '複製「請教 AI 導師」提示詞'}</span>
              </>
            )}
          </button>
        </div>
      </PaneToolbarSlot>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto p-2.5 lg:grid-cols-12 lg:gap-3.5 lg:overflow-hidden lg:p-3.5">
        {/* 左欄：精簡觀念列 ＋ 程式碼編輯器 / 課本對照 */}
        <section className="flex min-h-[360px] flex-col gap-2 lg:col-span-7 lg:min-h-0">
          <div
            key={lessonId}
            className="cbs-skin-card cbs-tutorial-panel-enter rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200">
                  {isEn ? lesson.levelEn : lesson.levelZh}
                </span>
                <h2 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                  {isEn ? lesson.titleEn : lesson.titleZh}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowLessonDetail((prev) => !prev)}
                aria-expanded={showLessonDetail}
                className="shrink-0 rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {showLessonDetail
                  ? isEn
                    ? 'Hide Notes ▲'
                    : '收合說明 ▲'
                  : isEn
                    ? 'Notes & Task ▼'
                    : '觀念與練習題 ▼'}
              </button>
            </div>
            {!showLessonDetail ? (
              <p className="mt-1 truncate text-[11px] text-amber-800 dark:text-amber-300">
                💡 {isEn ? lesson.challengeEn : lesson.challengeZh}
              </p>
            ) : null}
            <div className="cbs-collapsible-grid" data-open={showLessonDetail}>
              <div className="cbs-collapsible-inner">
                <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2 dark:border-slate-800">
                  <p className="leading-relaxed text-slate-600 dark:text-slate-300">
                    {isEn ? lesson.summaryEn : lesson.summaryZh}
                  </p>
                  <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-[11px] font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
                    💡 {isEn ? 'Try it: ' : '動手試試：'}
                    {isEn ? lesson.challengeEn : lesson.challengeZh}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="cbs-skin-card flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-3 py-1.5 text-[11px] font-bold dark:border-slate-800">
              <div className="relative inline-grid grid-cols-3 rounded-lg bg-slate-100/90 p-0.5 dark:bg-slate-800/90">
                <span
                  aria-hidden="true"
                  className="cbs-skin-btn-primary pointer-events-none absolute bottom-0.5 left-0.5 top-0.5 w-[calc((100%-4px)/3)] rounded-md bg-indigo-600 shadow-xs"
                  style={{
                    transform: `translateX(${editorTab === 'js' ? 0 : editorTab === 'c' ? 100 : 200}%)`,
                    transition: 'transform 280ms var(--ease-spring)',
                  }}
                />
                {(
                  [
                    ['js', isClassicSkin ? (isEn ? '✏️ JS Live' : '✏️ 互動練習 (JS)') : isEn ? 'JS Live' : '互動練習 (JS)'],
                    ['c', isClassicSkin ? (isEn ? '📘 C Arch' : '📘 C 語言架構') : isEn ? 'C Arch' : 'C 語言架構'],
                    ['py', isClassicSkin ? (isEn ? '🐍 Python' : '🐍 Python 對照') : isEn ? 'Python' : 'Python 對照'],
                  ] as const
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    data-demo-id={`tutorial-tab-${tab}`}
                    onClick={() => setEditorTab(tab)}
                    className={`relative z-10 rounded-md px-2.5 py-1 text-center transition-colors duration-200 ${
                      editorTab === tab
                        ? 'cbs-skin-tab-active text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="hidden text-[10px] font-normal text-slate-400 sm:inline">
                {editorTab === 'js'
                  ? isEn
                    ? 'Tab indents · ⌘/Ctrl+Enter runs'
                    : 'Tab 縮排 · ⌘/Ctrl+Enter 立即執行'
                  : isEn
                    ? 'Read-only textbook reference'
                    : '課本語法唯讀對照'}
              </span>
            </div>

            {editorTab === 'js' ? (
              <textarea
                key={`js-${lessonId}`}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={handleEditorKeyDown}
                spellCheck={false}
                aria-label={isEn ? 'JavaScript code editor' : 'JavaScript 練習程式碼編輯區'}
                className="cbs-tutorial-panel-enter min-h-[260px] flex-1 resize-none bg-slate-950 p-3 font-mono text-xs leading-6 text-slate-100 outline-none"
              />
            ) : (
              <div
                key={`${editorTab}-${lessonId}`}
                className="cbs-tutorial-panel-enter flex min-h-[260px] flex-1 flex-col overflow-hidden bg-slate-950"
              >
                {editorTab === 'c' ? (
                  <CArchitectureCard lessonId={lessonId} isEn={isEn} />
                ) : null}
                <pre className="flex-1 overflow-auto p-3 font-mono text-xs leading-6 text-emerald-200">
                  {editorTab === 'c'
                    ? C_ARCHITECTURE_GUIDES[lessonId].fullSkeletonC
                    : lesson.referencePy}
                </pre>
              </div>
            )}
          </div>
        </section>

        {/* 右欄：即時執行結果 ＋ AI 導師提問卡片 */}
        <section className="flex min-h-[280px] flex-col gap-2.5 lg:col-span-5 lg:min-h-0">
          <div className="cbs-skin-card flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-800">
              <span className="text-slate-800 dark:text-slate-100">
                {isEn ? 'Live Output Console' : '即時編譯／執行結果'}
              </span>
              {result ? (
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                    result.ok
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                >
                  {result.ok
                    ? `${isEn ? 'OK' : '成功'} · ${result.durationMs}ms`
                    : result.timedOut
                      ? isEn
                        ? 'Timed Out'
                        : '逾時熔斷'
                      : isEn
                        ? 'Error'
                        : '語法／執行錯誤'}
                </span>
              ) : null}
            </div>

            <div className="flex-1 overflow-y-auto bg-slate-900 p-3 font-mono text-xs leading-relaxed text-slate-100">
              {!result ? (
                <span className="text-slate-400">
                  {isEn ? 'Click Run to execute your code...' : '點擊執行或開始編輯即可即時看到輸出…'}
                </span>
              ) : (
                <>
                  {result.logs.length > 0 ? (
                    <div className="space-y-1">
                      {result.logs.map((line, idx) => (
                        <div key={idx} className="whitespace-pre-wrap break-words text-emerald-300">
                          <span className="mr-2 select-none text-slate-500">&gt;</span>
                          {line}
                        </div>
                      ))}
                    </div>
                  ) : result.ok ? (
                    <div className="text-slate-400">
                      {isEn
                        ? '(Ran successfully with no console.log output)'
                        : '（執行成功，但程式內尚未呼叫 console.log 印出內容）'}
                    </div>
                  ) : null}
                  {result.error ? (
                    <div className="mt-2 rounded-lg border border-rose-500/40 bg-rose-950/60 p-2.5 text-rose-200">
                      {result.error}
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </div>

          {/* 精簡單行收合列：預覽 AI 導師提示詞（零 API 消耗） */}
          <div className="cbs-skin-accent-banner rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs dark:border-indigo-500/30 dark:bg-indigo-950/35">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-bold text-indigo-900 dark:text-indigo-200">
                {isEn ? '🤖 AI Tutor Prompt (Zero API)' : '🤖 AI 導師提問提示詞（零 API 消耗）'}
              </span>
              <button
                type="button"
                onClick={() => setShowPromptPreview((prev) => !prev)}
                aria-expanded={showPromptPreview}
                className="shrink-0 text-[11px] font-semibold text-indigo-700 underline hover:text-indigo-900 dark:text-indigo-300"
              >
                {showPromptPreview
                  ? isEn
                    ? 'Hide ▲'
                    : '收合 ▲'
                  : isEn
                    ? 'Preview ▼'
                    : '預覽 ▼'}
              </button>
            </div>
            <div className="cbs-collapsible-grid" data-open={showPromptPreview}>
              <div className="cbs-collapsible-inner">
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {isEn
                    ? 'Packs your current code & output/error into a beginner-friendly tutor prompt for Gemini, ChatGPT, or Claude.'
                    : '自動打包目前程式碼與輸出／錯誤訊息，一鍵複製貼給 Gemini / ChatGPT / Claude。'}
                </p>
                <pre className="mt-1.5 max-h-36 overflow-y-auto rounded-lg border border-indigo-200/80 bg-white/90 p-2 font-mono text-[10px] leading-relaxed whitespace-pre-wrap text-slate-700 dark:border-indigo-500/20 dark:bg-slate-900/80 dark:text-slate-300">
                  {aiPromptText}
                </pre>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
