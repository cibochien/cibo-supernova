import type { PointerEvent as ReactPointerEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { PlayPauseButton } from './PlayPauseButton';
import { usePreferences, type UiSkin } from './preferences';
import {
  playDangerThud,
  playShellTick,
  playSoftSnap,
  playStepTone,
  playUiClick,
} from './sound';

interface ButtonLabModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

type StyleId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';

export function ButtonLabModal({ open, onClose }: ButtonLabModalProps) {
  const { uiSkin, setUiSkin } = usePreferences();
  const [selectedStyle, setSelectedStyle] = useState<StyleId>('A');
  const [count, setCount] = useState<number>(0);
  const [spinSeq, setSpinSeq] = useState<number>(0);
  const [demoPlaying, setDemoPlaying] = useState<boolean>(false);

  // E. 磁吸位移狀態（僅單一按鈕，O(1)）
  const [magOffset, setMagOffset] = useState<{ readonly x: number; readonly y: number }>({
    x: 0,
    y: 0,
  });

  // F. Copy -> Check 形變確認
  const [copied, setCopied] = useState<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);

  // G. 長按防誤刪
  const [isHoldingDelete, setIsHoldingDelete] = useState<boolean>(false);
  const [deletedToast, setDeletedToast] = useState<boolean>(false);
  const holdTimerRef = useRef<number | null>(null);

  // H. 滑動膠囊分段選擇
  const [segmentIndex, setSegmentIndex] = useState<number>(0);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
    };
  }, []);

  if (!open) return null;

  const handleMagneticMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 8;
    setMagOffset({ x: dx, y: dy });
  };

  const handleCopyDemo = () => {
    playSoftSnap(0.8);
    setCopied(true);
    setCount((c) => c + 1);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1400);
  };

  const startHoldDelete = () => {
    setDeletedToast(false);
    setIsHoldingDelete(true);
    if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      setIsHoldingDelete(false);
      setDeletedToast(true);
      playStepTone('delete', 0, 0.65);
      setCount((c) => c + 1);
      window.setTimeout(() => setDeletedToast(false), 1500);
    }, 780);
  };

  const cancelHoldDelete = () => {
    setIsHoldingDelete(false);
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const cardClass = (id: StyleId) =>
    `cursor-pointer rounded-xl border p-3.5 transition ${
      selectedStyle === id
        ? 'border-zinc-900 bg-white shadow-sm dark:border-zinc-200 dark:bg-zinc-900'
        : 'border-zinc-200 bg-white/75 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60'
    }`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Button Craft Lab"
      onClick={onClose}
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/55 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-spring flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
      >
        {/* 頂部：純黑白極簡標題列 */}
        <div className="flex items-center justify-between border-b border-zinc-200 bg-white px-5 py-3.5 dark:border-zinc-800 dark:bg-zinc-900">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
              Design Direction Lab · 8 Contextual Micro-Interactions
            </p>
            <h2 className="mt-0.5 text-sm font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              去 Gemini 風格 — 8 款情境式極簡觸覺按鍵原型（全部 O(1) GPU 合成）
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-zinc-500">
              互動次數：<strong className="text-zinc-900 dark:text-zinc-100">{count}</strong>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-2 py-1 text-xs font-semibold text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              ESC
            </button>
          </div>
        </div>

        {/* 頂部：3 套整體「背景 × 字體 × 字色」即時皮膚切換 + 液態玻璃 4 層音效試聽 */}
        <div
          data-sound-layer="skip"
          className="space-y-2.5 border-b border-zinc-200 bg-gradient-to-r from-zinc-100 via-white to-zinc-100 px-5 py-3 dark:border-zinc-800 dark:from-zinc-900 dark:via-zinc-950 dark:to-zinc-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Global Surface · Typography · Text Hierarchy（即時預覽全站）
              </p>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                點擊下方直接即時套用到背後整個工作區，可搭配深色／淺色對比查看：
              </p>
            </div>
            <div className="liquid-glass inline-flex flex-wrap items-center gap-1 rounded-full p-1">
              {(
                [
                  { id: 'default', label: '原版 Slate' },
                  { id: 'apple', label: '1. Apple 溫潤紙白' },
                  { id: 'geist', label: '2. Linear 純黑純白' },
                  { id: 'swiss', label: '3. Swiss 工業暖灰' },
                ] as ReadonlyArray<{ readonly id: UiSkin; readonly label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-skip-ui-click="true"
                  onClick={() => {
                    playSoftSnap(0.8);
                    setUiSkin(item.id);
                  }}
                  className={`liquid-glass-btn rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                    uiSkin === item.id
                      ? 'bg-zinc-900 text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-zinc-700 hover:bg-zinc-900/5 dark:text-zinc-200 dark:hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/70 pt-2 dark:border-zinc-800">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Apple Liquid Glass · 4-Layer Acoustic Hierarchy
              </p>
            </div>
            <div className="liquid-glass inline-flex items-center gap-1 rounded-full p-1">
              <button
                type="button"
                data-skip-ui-click="true"
                onClick={() => {
                  playShellTick(0.8);
                  setCount((c) => c + 1);
                }}
                className="liquid-glass-btn rounded-full px-2.5 py-1 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10"
              >
                L1 頂部殼層
              </button>
              <button
                type="button"
                data-skip-ui-click="true"
                onClick={() => {
                  playSoftSnap(0.8);
                  setCount((c) => c + 1);
                }}
                className="liquid-glass-btn rounded-full px-2.5 py-1 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10"
              >
                L2 頁籤切換
              </button>
              <button
                type="button"
                data-skip-ui-click="true"
                onClick={() => {
                  playUiClick(0.8);
                  setCount((c) => c + 1);
                }}
                className="liquid-glass-btn rounded-full px-2.5 py-1 text-[11px] font-semibold text-zinc-800 hover:bg-zinc-900/5 dark:text-zinc-100 dark:hover:bg-white/10"
              >
                L3 功能動作
              </button>
              <button
                type="button"
                data-skip-ui-click="true"
                onClick={() => {
                  playDangerThud(0.8);
                  setCount((c) => c + 1);
                }}
                className="liquid-glass-btn rounded-full px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-500/10 dark:text-rose-300"
              >
                L4 危險清空
              </button>
            </div>
          </div>
        </div>

        {/* 8 款風格展示卡片 */}
        <div className="grid flex-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
          {/* Style A: Geist / Linear + PlayPause + 360° Spin */}
          <div onClick={() => setSelectedStyle('A')} className={cardClass('A')}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                A. Geist / Linear 精密切邊
              </span>
              <span className="font-mono text-[10px] text-zinc-400">適合：播放列・工具主鍵</span>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              幾何播放／暫停形變 ＋ 自動整理箭頭逆時針 360° 彈性旋轉。
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <div onClick={(e) => e.stopPropagation()}>
                <PlayPauseButton
                  isPlaying={demoPlaying}
                  labelPlay="播放"
                  labelPause="暫停"
                  onClick={() => {
                    setDemoPlaying((p) => !p);
                    setCount((c) => c + 1);
                  }}
                />
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playSoftSnap(0.75);
                  setSpinSeq((s) => s + 1);
                  setCount((c) => c + 1);
                }}
                className="group/spin btn-craft-linear inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-zinc-500"
              >
                <svg
                  key={spinSeq}
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  className={spinSeq > 0 ? 'icon-spin-ccw-triggered' : 'icon-spin-ccw'}
                >
                  <path d="M2 6a4 4 0 1 0 1.2-2.8M2 2.5v2.7h2.7" />
                </svg>
                自動整理
              </button>
            </div>
          </div>

          {/* Style B: Teenage Engineering / Tactile Keycap */}
          <div onClick={() => setSelectedStyle('B')} className={cardClass('B')}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                B. 實體機械鍵帽（Keycap）
              </span>
              <span className="font-mono text-[10px] text-zinc-400">適合：執行・隨機產生・步進</span>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              2.5px 硬底陰影＋單點國際橘，按下真實下壓 2px 搭配 Soft Snap。
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playSoftSnap(0.85);
                  setCount((c) => c + 1);
                }}
                className="btn-craft-keycap inline-flex items-center gap-1.5 rounded-lg border border-zinc-900 bg-[#ff5500] px-3 py-1.5 font-mono text-xs font-bold text-white"
              >
                RUN ▶
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playSoftSnap(0.85);
                  setCount((c) => c + 1);
                }}
                className="btn-craft-keycap inline-flex items-center gap-1.5 rounded-lg border border-zinc-900 bg-zinc-100 px-3 py-1.5 font-mono text-xs font-bold text-zinc-900 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
              >
                + NODE
              </button>
            </div>
          </div>

          {/* Style C: Slow Sheen Pill */}
          <div onClick={() => setSelectedStyle('C')} className={cardClass('C')}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                C. 慢速浮光掠影（820ms）
              </span>
              <span className="font-mono text-[10px] text-zinc-400">適合：純淨預覽・匯出・安裝</span>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              已放慢為 820ms 絲滑斜向高光掠過，沉穩不急躁。
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playUiClick(0.75);
                  setCount((c) => c + 1);
                }}
                className="btn-craft-sheen inline-flex items-center gap-1.5 rounded-full bg-zinc-950 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md dark:bg-zinc-100 dark:text-zinc-950"
              >
                純淨預覽
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playUiClick(0.75);
                  setCount((c) => c + 1);
                }}
                className="btn-craft-sheen inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-800 shadow-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              >
                匯出 SVG
              </button>
            </div>
          </div>

          {/* Style D: Slow Swiss Editorial */}
          <div onClick={() => setSelectedStyle('D')} className={cardClass('D')}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                D. 瑞士平面・優雅反白（480ms）
              </span>
              <span className="font-mono text-[10px] text-zinc-400">適合：套用建樹・演算法觸發</span>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              已放慢為 480ms 由左至右從容填滿反白，建築感強烈。
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playSoftSnap(0.75);
                  setCount((c) => c + 1);
                }}
                className="btn-craft-swiss rounded border border-zinc-900 px-3 py-1.5 font-mono text-xs font-semibold text-zinc-900 hover:text-white dark:border-zinc-200 dark:text-zinc-100 dark:hover:text-zinc-950"
              >
                <span className="relative z-10">BUILD TREE</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playSoftSnap(0.75);
                  setCount((c) => c + 1);
                }}
                className="btn-craft-swiss rounded border border-emerald-700 px-3 py-1.5 font-mono text-xs font-semibold text-emerald-700 hover:text-white dark:border-emerald-400 dark:text-emerald-300 dark:hover:text-zinc-950"
              >
                <span className="relative z-10">SYNC PLAY</span>
              </button>
            </div>
          </div>

          {/* Style E: Magnetic Pull Button */}
          <div onClick={() => setSelectedStyle('E')} className={cardClass('E')}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                E. 物理磁吸跟手（Magnetic）
              </span>
              <span className="font-mono text-[10px] text-zinc-400">適合：新增一棵樹・懸浮主動作</span>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              游標移上來會產生細膩的磁力微吸跟手，離開後彈簧歸位（Codrops 風格）。
            </p>
            <div className="mt-3.5 flex items-center gap-2">
              <button
                type="button"
                onPointerMove={handleMagneticMove}
                onPointerLeave={() => setMagOffset({ x: 0, y: 0 })}
                onClick={(e) => {
                  e.stopPropagation();
                  playSoftSnap(0.8);
                  setCount((c) => c + 1);
                }}
                style={{
                  transform: `translate3d(${magOffset.x.toFixed(1)}px, ${magOffset.y.toFixed(1)}px, 0)`,
                }}
                className="btn-craft-magnetic inline-flex items-center gap-1.5 rounded-xl border border-zinc-900 bg-zinc-900 px-4 py-2 text-xs font-semibold text-white shadow-md dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M6 2v8M2 6h8" />
                </svg>
                新增一棵樹（移上來試吸力）
              </button>
            </div>
          </div>

          {/* Style F: Copy -> Check Morph */}
          <div onClick={() => setSelectedStyle('F')} className={cardClass('F')}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                F. 複製成功「圖示形變確認」
              </span>
              <span className="font-mono text-[10px] text-zinc-400">適合：複製樹・複製子圖</span>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              點下去直接把複製圖示形變成翡翠勾勾「已複製」，完全不需多彈通知橫幅。
            </p>
            <div className="mt-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCopyDemo();
                }}
                className={`btn-craft-linear inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  copied
                    ? 'border-emerald-500/60 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'border-zinc-300 bg-white text-zinc-800 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100'
                }`}
              >
                <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    className="play-glyph-layer absolute"
                    style={{
                      opacity: copied ? 0 : 1,
                      transform: copied ? 'scale(0.4) rotate(-25deg)' : 'scale(1)',
                    }}
                  >
                    <rect x="4.5" y="4.5" width="7" height="7" rx="1.4" />
                    <path d="M9.5 4.5V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v5.5a1 1 0 0 0 1 1h1.5" />
                  </svg>
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 14 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="play-glyph-layer absolute text-emerald-600 dark:text-emerald-400"
                    style={{
                      opacity: copied ? 1 : 0,
                      transform: copied ? 'scale(1)' : 'scale(0.4) rotate(25deg)',
                    }}
                  >
                    <path d="M2.5 7.5 5.5 10.5 11.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <span>{copied ? '已複製' : '複製結構'}</span>
              </button>
            </div>
          </div>

          {/* Style G: Hold-to-Clear Safety Progress */}
          <div onClick={() => setSelectedStyle('G')} className={cardClass('G')}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                G. 長按 0.8s 防誤刪蓄力鍵
              </span>
              <span className="font-mono text-[10px] text-zinc-400">適合：清空畫布・重設整張圖</span>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              危險操作不再彈醜醜的確認窗：按住紅條流暢填滿才執行，中途放開即取消。
            </p>
            <div className="mt-3.5 flex items-center gap-2.5">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  startHoldDelete();
                }}
                onPointerUp={cancelHoldDelete}
                onPointerLeave={cancelHoldDelete}
                onPointerCancel={cancelHoldDelete}
                className="relative overflow-hidden rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 select-none dark:border-rose-800 dark:bg-zinc-900 dark:text-rose-300"
              >
                <span
                  aria-hidden="true"
                  className="btn-hold-fill pointer-events-none absolute inset-0 bg-rose-600/90"
                  style={{
                    transform: isHoldingDelete ? 'scaleX(1)' : 'scaleX(0)',
                    transitionDuration: isHoldingDelete ? '780ms' : '160ms',
                  }}
                />
                <span
                  className={`relative z-10 transition-colors ${
                    isHoldingDelete ? 'text-white' : ''
                  }`}
                >
                  {deletedToast
                    ? '✓ 已安全清空'
                    : isHoldingDelete
                      ? '繼續按住確認清空…'
                      : '長按清空畫布'}
                </span>
              </button>
            </div>
          </div>

          {/* Style H: Sliding Pill Segmented Control */}
          <div onClick={() => setSelectedStyle('H')} className={cardClass('H')}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                H. 滑動膠囊分段切換（Sliding Pill）
              </span>
              <span className="font-mono text-[10px] text-zinc-400">適合：1~4 圖・框選/平移・頁籤</span>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              背景實體膠囊以彈簧物理曲線「滑」過去，Linear / Apple 原生級質感。
            </p>
            <div className="mt-3.5">
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative inline-grid grid-cols-3 rounded-lg bg-zinc-200/80 p-0.5 dark:bg-zinc-800"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0.5 left-0.5 top-0.5 w-[calc((100%-4px)/3)] rounded-md bg-white shadow-xs dark:bg-zinc-700"
                  style={{
                    transform: `translateX(${segmentIndex * 100}%)`,
                    transition: 'transform 320ms var(--ease-spring)',
                  }}
                />
                {(['1 圖', '2 圖', '4 圖'] as const).map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      playSoftSnap(0.7);
                      setSegmentIndex(idx);
                      setCount((c) => c + 1);
                    }}
                    className={`relative z-10 px-3.5 py-1 text-xs font-bold transition-colors ${
                      segmentIndex === idx
                        ? 'text-zinc-950 dark:text-white'
                        : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-zinc-200 bg-white px-5 py-2.5 text-[11px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
          <span>
            聚焦：<strong className="font-mono text-zinc-900 dark:text-zinc-100">Style {selectedStyle}</strong>（每款都標了最適合的情境）
          </span>
          <span>試玩這 8 款後，告訴我哪些要直接實裝到主介面！</span>
        </div>
      </div>
    </div>
  );
}
