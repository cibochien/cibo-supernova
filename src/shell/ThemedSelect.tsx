import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePreferences } from './preferences';

export type SelectGroupAccent = 'sky' | 'amber' | 'emerald' | 'violet' | 'rose' | 'indigo';

export interface ThemedSelectOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

export interface ThemedSelectGroup {
  readonly label?: string;
  readonly accent?: SelectGroupAccent;
  readonly options: readonly ThemedSelectOption[];
}

interface ThemedSelectProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly groups: readonly ThemedSelectGroup[];
  readonly ariaLabel?: string;
  readonly demoId?: string;
  readonly disabled?: boolean;
  readonly className?: string;
}

const ACCENT_STYLES: Record<
  SelectGroupAccent,
  { readonly dot: string; readonly badge: string }
> = {
  sky: {
    dot: 'bg-sky-500',
    badge: 'bg-sky-500/12 text-sky-700 dark:bg-sky-400/18 dark:text-sky-300',
  },
  amber: {
    dot: 'bg-amber-500',
    badge: 'bg-amber-500/14 text-amber-700 dark:bg-amber-400/18 dark:text-amber-300',
  },
  emerald: {
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/18 dark:text-emerald-300',
  },
  violet: {
    dot: 'bg-violet-500',
    badge: 'bg-violet-500/12 text-violet-700 dark:bg-violet-400/18 dark:text-violet-300',
  },
  rose: {
    dot: 'bg-rose-500',
    badge: 'bg-rose-500/12 text-rose-700 dark:bg-rose-400/18 dark:text-rose-300',
  },
  indigo: {
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-500/12 text-indigo-700 dark:bg-indigo-400/18 dark:text-indigo-300',
  },
};

const FALLBACK_ACCENTS: readonly SelectGroupAccent[] = [
  'sky',
  'amber',
  'emerald',
  'violet',
  'rose',
  'indigo',
];

export function ThemedSelect({
  value,
  onChange,
  groups,
  ariaLabel,
  demoId,
  disabled = false,
  className = '',
}: ThemedSelectProps) {
  const { uiSkin } = usePreferences();
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{
    readonly top: number;
    readonly left: number;
    readonly minWidth: number;
    readonly openUp: boolean;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();

  const activeLabel = useMemo(() => {
    for (const g of groups) {
      const hit = g.options.find((opt) => opt.value === value);
      if (hit) return hit.label;
    }
    return value;
  }, [groups, value]);

  useEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const btn = triggerRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const estWidth = Math.max(rect.width, 200);
      const left = Math.max(8, Math.min(rect.left, vw - estWidth - 8));
      const spaceBelow = vh - rect.bottom;
      const openUp = spaceBelow < 220 && rect.top > 240;
      setMenuPos({
        top: openUp ? rect.top - 6 : rect.bottom + 6,
        left,
        minWidth: Math.min(300, estWidth),
        openUp,
      });
    };
    updatePosition();

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open]);

  const activeItemClass =
    uiSkin === 'swiss'
      ? 'bg-[#ff5500] font-bold text-white shadow-xs'
      : uiSkin === 'geist'
        ? 'bg-zinc-900 font-bold text-white dark:bg-zinc-100 dark:text-zinc-950'
        : uiSkin === 'apple'
          ? 'bg-indigo-600/90 font-bold text-white shadow-xs dark:bg-indigo-500/85'
          : 'bg-indigo-600 font-bold text-white shadow-xs';

  return (
    <div className={`relative inline-flex max-w-full items-center ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="cbs-themed-select-trigger inline-flex h-8 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-2.5 font-sans text-xs font-semibold leading-none text-slate-900 transition hover:border-indigo-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-indigo-500"
      >
        <span className="truncate leading-normal">{activeLabel}</span>
        <svg
          width="11"
          height="11"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`shrink-0 opacity-65 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        >
          <path d="M2.5 4.5 6 8l3.5-3.5" />
        </svg>
      </button>

      {/* 隱藏同步原生 <select>：零破壞實機演示自動操作與選單預覽 */}
      {demoId ? (
        <select
          data-demo-id={demoId}
          tabIndex={-1}
          aria-hidden="true"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        >
          {groups.map((group, idx) =>
            group.label ? (
              <optgroup key={group.label} label={group.label}>
                {group.options.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                    {opt.label}
                  </option>
                ))}
              </optgroup>
            ) : (
              group.options.map((opt) => (
                <option key={`${idx}-${opt.value}`} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))
            ),
          )}
        </select>
      ) : null}

      {open && menuPos && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={menuRef}
              id={listboxId}
              role="listbox"
              aria-label={ariaLabel}
              style={{
                top: `${menuPos.top}px`,
                left: `${menuPos.left}px`,
                minWidth: `${menuPos.minWidth}px`,
                transform: menuPos.openUp ? 'translateY(-100%)' : undefined,
              }}
              className="cbs-themed-select-menu cbs-modal-sheet-enter fixed z-[95] max-h-[min(62dvh,320px)] overflow-y-auto p-1.5"
            >
              <div className="space-y-1.5">
                {groups.map((group, gIdx) => {
                  const accentKey = group.accent ?? FALLBACK_ACCENTS[gIdx % FALLBACK_ACCENTS.length]!;
                  const accent = ACCENT_STYLES[accentKey];
                  return (
                    <div key={group.label ?? `g-${gIdx}`} className="space-y-0.5">
                      {group.label ? (
                        <div
                          className={`mx-0.5 mb-1 flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-extrabold tracking-wide ${accent.badge}`}
                        >
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${accent.dot}`} />
                          <span className="truncate">{group.label}</span>
                        </div>
                      ) : null}
                      {group.options.map((opt) => {
                        const isSelected = opt.value === value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            disabled={opt.disabled}
                            onClick={() => {
                              onChange(opt.value);
                              setOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left font-sans text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                              isSelected
                                ? activeItemClass
                                : 'font-medium text-slate-700 hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10'
                            }`}
                          >
                            <span className="truncate">{opt.label}</span>
                            {isSelected ? <span className="shrink-0 text-[11px]">✓</span> : null}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
