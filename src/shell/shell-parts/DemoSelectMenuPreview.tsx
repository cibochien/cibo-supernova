import type { SpotlightBox } from './useSpotlightTour';

export interface SelectPreviewOption {
  readonly value: string;
  readonly label: string;
  readonly disabled: boolean;
}

export interface SelectPreviewGroup {
  readonly groupLabel: string | null;
  readonly options: readonly SelectPreviewOption[];
}

export interface SelectMenuPreviewState {
  readonly anchorBox: SpotlightBox;
  readonly groups: readonly SelectPreviewGroup[];
  readonly totalOptions: number;
  readonly currentValue: string;
  readonly targetValue: string;
  readonly highlightTarget: boolean;
}

export function extractSelectMenuPreview(
  selectEl: HTMLSelectElement,
  anchorBox: SpotlightBox,
  targetValue: string,
): SelectMenuPreviewState {
  const groups: SelectPreviewGroup[] = [];
  let ungrouped: SelectPreviewOption[] = [];
  let totalOptions = 0;

  for (const child of Array.from(selectEl.children)) {
    if (child instanceof HTMLOptGroupElement) {
      if (ungrouped.length > 0) {
        groups.push({ groupLabel: null, options: ungrouped });
        ungrouped = [];
      }
      const opts = Array.from(child.children)
        .filter((el): el is HTMLOptionElement => el instanceof HTMLOptionElement)
        .map((opt) => ({
          value: opt.value,
          label: (opt.textContent ?? opt.value).trim(),
          disabled: opt.disabled,
        }));
      totalOptions += opts.length;
      if (opts.length > 0) {
        groups.push({ groupLabel: child.label || null, options: opts });
      }
    } else if (child instanceof HTMLOptionElement) {
      ungrouped.push({
        value: child.value,
        label: (child.textContent ?? child.value).trim(),
        disabled: child.disabled,
      });
      totalOptions += 1;
    }
  }
  if (ungrouped.length > 0) {
    groups.push({ groupLabel: null, options: ungrouped });
  }

  return {
    anchorBox,
    groups,
    totalOptions,
    currentValue: selectEl.value,
    targetValue,
    highlightTarget: false,
  };
}

interface DemoSelectMenuPreviewProps {
  readonly preview: SelectMenuPreviewState;
  readonly isEn: boolean;
  readonly viewport: { readonly width: number; readonly height: number };
}

export function DemoSelectMenuPreview({
  preview,
  isEn,
  viewport,
}: DemoSelectMenuPreviewProps) {
  const panelWidth = Math.min(310, Math.max(220, preview.anchorBox.width + 44));
  const left = Math.max(
    10,
    Math.min(preview.anchorBox.left, viewport.width - panelWidth - 10),
  );
  const spaceBelow = viewport.height - (preview.anchorBox.top + preview.anchorBox.height);
  const openAbove = spaceBelow < 210 && preview.anchorBox.top > 220;
  const top = openAbove
    ? Math.max(12, preview.anchorBox.top - Math.min(280, preview.totalOptions * 26 + 56))
    : preview.anchorBox.top + preview.anchorBox.height + 6;
  const activeValue = preview.highlightTarget ? preview.targetValue : preview.currentValue;

  return (
    <div
      aria-hidden="true"
      style={{ top: `${top}px`, left: `${left}px`, width: `${panelWidth}px` }}
      className="cbs-modal-sheet-enter pointer-events-none fixed z-[89] max-h-[290px] overflow-hidden rounded-xl border border-indigo-400/75 bg-white/95 p-2 text-left shadow-2xl backdrop-blur-md dark:border-indigo-400/55 dark:bg-slate-900/95"
    >
      <div className="mb-1.5 flex items-center justify-between border-b border-slate-200/80 pb-1 text-[10px] font-bold text-indigo-700 dark:border-slate-700/80 dark:text-indigo-300">
        <span>{isEn ? 'Menu Options Overview' : '選單功能一覽'}</span>
        <span className="rounded-full bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[9.5px]">
          {preview.totalOptions}
        </span>
      </div>
      <div className="space-y-1.5">
        {preview.groups.map((group, gIdx) => {
          const badgePalette = [
            'bg-sky-500/12 text-sky-700 dark:bg-sky-400/18 dark:text-sky-300',
            'bg-amber-500/14 text-amber-700 dark:bg-amber-400/18 dark:text-amber-300',
            'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/18 dark:text-emerald-300',
            'bg-violet-500/12 text-violet-700 dark:bg-violet-400/18 dark:text-violet-300',
          ];
          const dotPalette = ['bg-sky-500', 'bg-amber-500', 'bg-emerald-500', 'bg-violet-500'];
          const badgeCls = badgePalette[gIdx % badgePalette.length]!;
          const dotCls = dotPalette[gIdx % dotPalette.length]!;
          return (
          <div key={group.groupLabel ?? `group-${gIdx}`}>
            {group.groupLabel ? (
              <div className={`mb-1 flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold tracking-wide ${badgeCls}`}>
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotCls}`} />
                <span>{group.groupLabel}</span>
              </div>
            ) : null}
            <div className="space-y-0.5">
              {group.options.map((opt) => {
                const isActive = opt.value === activeValue;
                return (
                  <div
                    key={opt.value}
                    className={`flex items-center justify-between rounded-md px-2 py-1 text-[11px] transition-colors ${
                      isActive
                        ? 'bg-indigo-600 font-bold text-white shadow-xs'
                        : opt.disabled
                          ? 'text-slate-400 line-through dark:text-slate-600'
                          : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    {isActive ? <span className="ml-1.5 shrink-0 text-[10px]">✓</span> : null}
                  </div>
                );
              })}
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}
