import { useEffect, useMemo, useRef, useState } from 'react';
import { TOOL_NAME_EN } from './i18n';
import { usePreferences, type UiSkin } from './preferences';
import { triggerStarlightEasterEgg, triggerStarryWhale3D } from './supernovaEvents';
import type { ToolDefinition } from './types';

export interface CommandPaletteModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly tools: readonly ToolDefinition[];
  readonly onSelectTool: (toolId: string) => void;
  readonly onSelectLayoutCount: (count: 1 | 2 | 3 | 4) => void;
  readonly onToggleTheme: () => void;
  readonly onOpenExportStudio: () => void;
  readonly onOpenHelpManual: () => void;
  readonly onOpenSettings: () => void;
  readonly onOpenInstall: () => void;
}

interface CommandItem {
  readonly id: string;
  readonly group: string;
  readonly label: string;
  readonly keywords: string;
  readonly hint?: string;
  readonly run: () => void;
}

/**
 * Linear Geist 風格極速指令列（⌘K / Ctrl+K 或點擊 Geist 終端 HUD 開啟）。
 */
export function CommandPaletteModal({
  open,
  onClose,
  tools,
  onSelectTool,
  onSelectLayoutCount,
  onToggleTheme,
  onOpenExportStudio,
  onOpenHelpManual,
  onOpenSettings,
  onOpenInstall,
}: CommandPaletteModalProps) {
  const { locale, setUiSkin, toggleLocale } = usePreferences();
  const isEn = locale === 'en';
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => inputRef.current?.focus());
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown, true);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener('keydown', onGlobalKeyDown, true);
    };
  }, [open, onClose]);

  const commands = useMemo<readonly CommandItem[]>(() => {
    const skins: ReadonlyArray<{ readonly id: UiSkin; readonly zh: string; readonly en: string }> = [
      { id: 'default', zh: '經典 Slate', en: 'Classic Slate' },
      { id: 'apple', zh: 'Apple 紙白', en: 'Apple Paper' },
      { id: 'geist', zh: 'Linear 極致', en: 'Linear Geist' },
      { id: 'swiss', zh: 'Swiss 工業', en: 'Swiss Orange' },
    ];

    const list: CommandItem[] = [
      ...tools.map((tool) => {
        const enName = TOOL_NAME_EN[tool.id]?.name ?? tool.name;
        return {
          id: `tool-${tool.id}`,
          group: isEn ? 'Tools' : '切換工具',
          label: isEn ? enName : tool.name,
          keywords: `${tool.id} ${tool.name} ${enName} tool 工具`,
          hint: 'TOOL',
          run: () => onSelectTool(tool.id),
        };
      }),
      {
        id: 'supernova-whale',
        group: isEn ? 'Actions' : '快捷動作',
        label: isEn
          ? '🐋 Summon 2D Supernova Whale & Align All Canvases'
          : '🐋 召喚 2D 超新星鯨魚・全場畫布歸位',
        keywords: 'whale supernova 2d align fit center 鯨魚 星空 歸位 整理',
        hint: 'Alt+W',
        run: () => triggerStarlightEasterEgg(),
      },
      {
        id: 'starry-whale-3d',
        group: isEn ? 'Actions' : '快捷動作',
        label: isEn
          ? '🌌 Summon 3D Starry Whale Flyby & Align All Canvases'
          : '🌌 召喚 3D 星空鯨魚飛越・全場畫布歸位',
        keywords: 'whale 3d starry flyby align fit center 3D 鯨魚 飛越 星空 歸位',
        hint: 'Alt+Shift+W',
        run: () => triggerStarryWhale3D(),
      },
      {
        id: 'toggle-theme',
        group: isEn ? 'Actions' : '快捷動作',
        label: isEn ? 'Toggle Light / Dark Mode' : '切換深色／淺色模式',
        keywords: 'theme dark light 深色 淺色 主題',
        hint: 'Alt+T',
        run: onToggleTheme,
      },
      {
        id: 'toggle-locale',
        group: isEn ? 'Actions' : '快捷動作',
        label: isEn ? 'Switch Language (中文 / EN)' : '切換介面語言（中文 / EN）',
        keywords: 'language locale english chinese 語言 英文 中文',
        hint: 'Alt+L',
        run: toggleLocale,
      },
      {
        id: 'open-export',
        group: isEn ? 'Actions' : '快捷動作',
        label: isEn ? 'Open Export Studio (PNG / SVG)' : '開啟匯出工作室（PNG / SVG）',
        keywords: 'export png svg image 匯出 下載 圖片',
        hint: 'Alt+E',
        run: onOpenExportStudio,
      },
      {
        id: 'open-help',
        group: isEn ? 'Actions' : '快捷動作',
        label: isEn ? 'Open Help Manual' : '開啟操作說明書',
        keywords: 'help manual guide shortcuts 說明 快捷鍵',
        hint: 'Alt+H',
        run: onOpenHelpManual,
      },
      {
        id: 'open-settings',
        group: isEn ? 'Actions' : '快捷動作',
        label: isEn ? 'Open System Settings' : '開啟系統設定',
        keywords: 'settings preferences 設定 偏好',
        hint: 'Alt+S',
        run: onOpenSettings,
      },
      {
        id: 'open-install',
        group: isEn ? 'Actions' : '快捷動作',
        label: isEn ? 'Open Download Center' : '開啟下載中心',
        keywords: 'download install app apk dmg 下載 安裝',
        run: onOpenInstall,
      },
      ...([1, 2, 3, 4] as const).map((count) => ({
        id: `layout-${count}`,
        group: isEn ? 'Workspace Layout' : '多工視窗分割',
        label: isEn ? `${count}-Pane Workspace` : `${count} 圖多工分割視窗`,
        keywords: `layout pane split ${count} 分割 視窗`,
        hint: `${count}P`,
        run: () => onSelectLayoutCount(count),
      })),
      ...skins.map((skin) => ({
        id: `skin-${skin.id}`,
        group: isEn ? 'Themes' : '介面主題',
        label: isEn ? `Theme: ${skin.en}` : `主題：${skin.zh}`,
        keywords: `skin theme ${skin.id} ${skin.zh} ${skin.en} 主題 風格`,
        run: () => setUiSkin(skin.id),
      })),
    ];
    return list;
  }, [
    isEn,
    onOpenExportStudio,
    onOpenHelpManual,
    onOpenInstall,
    onOpenSettings,
    onSelectLayoutCount,
    onSelectTool,
    onToggleTheme,
    setUiSkin,
    toggleLocale,
    tools,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.hint?.toLowerCase().includes(q) ?? false),
    );
  }, [commands, query]);

  if (!open) return null;

  const safeIndex = filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Command Palette' : '極速指令列'}
      className="cbs-modal-backdrop-enter fixed inset-0 z-[75] flex items-start justify-center bg-slate-950/55 px-4 pt-[14vh] backdrop-blur-sm"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="cbs-modal-sheet-enter liquid-glass w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-300/80 shadow-2xl dark:border-zinc-700/90"
      >
        <div className="flex items-center gap-2 border-b border-zinc-200/80 px-4 py-3 dark:border-zinc-800">
          <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
            &gt;_
          </span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (filtered.length > 0) setActiveIndex((i) => (i + 1) % filtered.length);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (filtered.length > 0) {
                  setActiveIndex((i) => (i - 1 + filtered.length) % filtered.length);
                }
              } else if (e.key === 'Enter' && filtered[safeIndex]) {
                e.preventDefault();
                const target = filtered[safeIndex];
                onClose();
                target.run();
              }
            }}
            placeholder={
              isEn ? 'Type a command, tool, or theme…' : '輸入工具、主題或動作關鍵字…'
            }
            className="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-500 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-400"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : '關閉'}
            className="rounded-lg px-2 py-1 text-sm font-bold text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            ✕
          </button>
        </div>

        <ul className="max-h-72 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-zinc-500">
              {isEn ? 'No matching commands.' : '找不到符合的指令。'}
            </li>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === safeIndex;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      onClose();
                      item.run();
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                      selected
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                        : 'text-zinc-800 hover:bg-zinc-200/70 dark:text-zinc-200 dark:hover:bg-zinc-800/80'
                    }`}
                  >
                    <span className="truncate font-semibold">{item.label}</span>
                    <span
                      className={`shrink-0 font-mono text-[10px] ${
                        selected ? 'opacity-80' : 'text-zinc-400'
                      }`}
                    >
                      {item.hint ?? item.group}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
