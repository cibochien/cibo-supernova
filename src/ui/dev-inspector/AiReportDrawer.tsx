interface AiReportDrawerProps {
  readonly markdown: string;
  readonly isEn: boolean;
  readonly copyState: 'idle' | 'copied' | 'failed';
  readonly onCopy: () => void;
  readonly onClose: () => void;
}

export function AiReportDrawer({
  markdown,
  isEn,
  copyState,
  onCopy,
  onClose,
}: AiReportDrawerProps) {
  return (
    <section className="animate-modal-spring rounded-xl border border-sky-200/90 bg-sky-50/50 p-3 dark:border-sky-800/60 dark:bg-sky-950/25">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-bold text-sky-900 dark:text-sky-200">
          {isEn ? 'AI State Report Preview (Sanitized Markdown)' : 'AI 系統狀態報告預覽（已強制脫敏）'}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCopy}
            className="rounded-md bg-sky-600 px-2.5 py-1 font-mono text-[10px] font-bold text-white hover:bg-sky-500 dark:bg-sky-500 dark:text-zinc-950"
          >
            {copyState === 'copied'
              ? isEn
                ? '✓ Copied'
                : '✓ 已複製'
              : copyState === 'failed'
                ? isEn
                  ? 'Copy Failed'
                  : '複製失敗'
                : isEn
                  ? 'Copy Markdown'
                  : '複製 Markdown'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-[10px] font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            {isEn ? 'Hide' : '收合'}
          </button>
        </div>
      </div>
      <pre className="mt-2 max-h-60 overflow-auto rounded-lg border border-zinc-200 bg-white p-2.5 font-mono text-[10px] leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
        {markdown}
      </pre>
    </section>
  );
}
