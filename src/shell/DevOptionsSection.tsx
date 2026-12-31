import { useEffect, useRef, useState } from 'react';
import { usePreferences } from './preferences';
import {
  readDevUnlockedSession,
  verifyDevPasscode,
  writeDevUnlockedSession,
} from './devLock';

type LockPhase = 'locked' | 'error' | 'unlocking' | 'unlocked' | 'locking';

interface DevOptionsSectionProps {
  isEn: boolean;
  onClose: () => void;
  onOpenButtonLab: () => void;
  onOpenNodeLab: () => void;
  onOpenThemeLab: () => void;
  onOpenPerfSandbox: () => void;
  onOpenWhaleLab: () => void;
  onOpenArchInspector: () => void;
}

function AnimatedPadlockIcon({ phase }: { phase: LockPhase }) {
  const isOpen = phase === 'unlocking' || phase === 'unlocked';
  const colorClass =
    phase === 'error'
      ? 'text-rose-600 dark:text-rose-400'
      : phase === 'locking'
        ? 'text-amber-600 dark:text-amber-400'
        : isOpen
          ? 'text-emerald-600 dark:text-emerald-400'
          : 'text-zinc-500 dark:text-zinc-400';

  const bodyAnim =
    phase === 'unlocking'
      ? 'cbs-lock-unlock-pop'
      : phase === 'locking'
        ? 'cbs-lock-snap'
        : '';

  return (
    <svg
      viewBox="0 -2 24 26"
      fill="none"
      aria-hidden="true"
      className={`h-4 w-4 shrink-0 overflow-visible transition-colors duration-200 ${colorClass} ${bodyAnim}`}
    >
      {/* 鎖鉤：解開時上浮並微傾，鎖上時俐落扣回 */}
      <path
        d="M7.5 10.5V7.5a4.5 4.5 0 0 1 9 0v3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        style={{
          transformOrigin: '16.5px 10.5px',
          transform: isOpen ? 'translateY(-2.4px) rotate(22deg)' : 'translateY(0) rotate(0deg)',
          transition: 'transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      />
      {/* 鎖身 */}
      <rect
        x="5"
        y="10.5"
        width="14"
        height="10"
        rx="2.6"
        stroke="currentColor"
        strokeWidth="1.9"
        fill="currentColor"
        fillOpacity={phase === 'unlocking' || phase === 'unlocked' ? 0.14 : 0.08}
      />
      {/* 鎖孔 */}
      <circle cx="12" cy="15.3" r="1.25" fill="currentColor" />
    </svg>
  );
}

export function DevOptionsSection({
  isEn,
  onClose,
  onOpenButtonLab,
  onOpenNodeLab,
  onOpenThemeLab,
  onOpenPerfSandbox,
  onOpenWhaleLab,
  onOpenArchInspector,
}: DevOptionsSectionProps) {
  const [devExpanded, setDevExpanded] = useState(false);
  const { showPerfHud, setShowPerfHud } = usePreferences();
  const [phase, setPhase] = useState<LockPhase>(() =>
    readDevUnlockedSession() ? 'unlocked' : 'locked',
  );
  const [passcode, setPasscode] = useState('');
  const [shakeTick, setShakeTick] = useState(0);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (devExpanded && (phase === 'locked' || phase === 'error')) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [devExpanded, phase]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase === 'unlocking' || phase === 'locking') return;
    if (verifyDevPasscode(passcode)) {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      setPhase('unlocking');
      setFailedAttempts(0);
      writeDevUnlockedSession(true);
      timerRef.current = window.setTimeout(() => {
        setPasscode('');
        setPhase('unlocked');
      }, 420);
      return;
    }
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setPhase('error');
    setFailedAttempts((n) => n + 1);
    setShakeTick((n) => n + 1);
    inputRef.current?.select();
    timerRef.current = window.setTimeout(() => {
      setPhase('locked');
    }, 520);
  };

  const handleLockNow = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (phase === 'locking') return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    writeDevUnlockedSession(false);
    setPasscode('');
    setFailedAttempts(0);
    setPhase('locking');
    timerRef.current = window.setTimeout(() => {
      setPhase('locked');
      setDevExpanded(false);
    }, 340);
  };

  const isUnlocked = phase === 'unlocked';

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
      <div className="flex w-full items-center justify-between bg-zinc-50 px-3 py-2.5 transition hover:bg-zinc-100 dark:bg-zinc-900/80 dark:hover:bg-zinc-900">
        <button
          type="button"
          data-sound-layer="tab"
          onClick={() => setDevExpanded((prev) => !prev)}
          aria-expanded={devExpanded}
          className="flex flex-1 items-center gap-2 text-left"
        >
          <AnimatedPadlockIcon phase={phase} />
          <span className="font-mono text-[11px] font-bold text-zinc-700 dark:text-zinc-200">
            {isEn ? 'Developer Options' : '開發人員選項'}
          </span>
        </button>
        <div className="flex items-center gap-2">
          {isUnlocked ? (
            <button
              type="button"
              onClick={handleLockNow}
              className="rounded-md border border-zinc-300/90 bg-white/80 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-600 transition hover:border-amber-400 hover:text-amber-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-amber-500/70 dark:hover:text-amber-300"
              title={isEn ? 'Lock Developer Options' : '立即上鎖開發人員選項'}
            >
              {isEn ? 'Lock' : '上鎖'}
            </button>
          ) : null}
          <button
            type="button"
            data-sound-layer="tab"
            onClick={() => setDevExpanded((prev) => !prev)}
            aria-label={isEn ? 'Toggle Developer Options' : '展開或收合開發人員選項'}
            className="font-mono text-[11px] text-zinc-400"
          >
            {devExpanded ? '▴' : '▾'}
          </button>
        </div>
      </div>

      {devExpanded ? (
        isUnlocked ? (
          <div className="animate-modal-spring space-y-2 border-t border-zinc-200 bg-white px-1.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
            {[
              {
                key: 'button',
                title: isEn ? 'UI Craft & Animation Lab' : 'UI 動效與按鍵實驗室',
                desc: isEn
                  ? 'Sandbox for testing button physics, Liquid Glass, and audio layers.'
                  : '測試按鍵手感、液態玻璃、分層音效與實驗性元件。',
                cta: 'OPEN',
                btnClass:
                  'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950',
                onOpen: onOpenButtonLab,
                highlight: false,
              },
              {
                key: 'node',
                title: isEn ? 'Node Animation Test' : '節點動畫測試',
                desc: isEn
                  ? 'Isolated sandbox for Liquid Glass tree nodes and bright green long-press ring.'
                  : '獨立測試液態玻璃樹節點與醒目綠色長按讀秒圈（不影響正式畫布）。',
                cta: 'TEST',
                btnClass:
                  'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-500 dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950',
                onOpen: onOpenNodeLab,
                highlight: false,
              },
              {
                key: 'theme',
                title: isEn ? 'Theme Transition Sandbox' : '黑白模式切換沙盒',
                desc: isEn
                  ? 'Isolated sandbox for testing Light/Dark transitions without affecting the main app.'
                  : '獨立測試黑白切換過場動畫與時長，不影響主程式目前主題。',
                cta: 'TEST',
                btnClass:
                  'border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-500 dark:border-indigo-500 dark:bg-indigo-500 dark:text-zinc-950',
                onOpen: onOpenThemeLab,
                highlight: false,
              },
              {
                key: 'perf',
                title: isEn ? 'Tree Performance & Storage Sandbox' : '樹狀結構效能對比與模擬沙盒',
                desc: isEn
                  ? 'Isolated sandbox comparing Array / BST / AVL & Array vs. Pointer storage.'
                  : '獨立沙盒：Array / BST / AVL 迭代壓測、O/Ω/Θ 對照與底層儲存浪費率分析。',
                cta: 'LAB',
                btnClass:
                  'border-amber-600 bg-amber-600 text-white hover:bg-amber-500 dark:border-amber-500 dark:bg-amber-500 dark:text-zinc-950',
                onOpen: onOpenPerfSandbox,
                highlight: false,
              },
              {
                key: 'whale',
                title: isEn ? '3D Starry Whale Seal Lab' : '3D 星空鯨魚鋼印實驗室',
                desc: isEn
                  ? 'Zero-dependency O(1) 3D embossed whale prototype with live tuning.'
                  : '零依賴 O(1) 純數學 3D 星空鯨魚鋼印原型，可即時微調並試看雙主題。',
                cta: '3D',
                btnClass:
                  'border-violet-600 bg-violet-600 text-white hover:bg-violet-500 dark:border-violet-500 dark:bg-violet-500 dark:text-zinc-950',
                onOpen: onOpenWhaleLab,
                highlight: false,
                keepOpen: false,
              },
              {
                key: 'telemetry',
                title: isEn ? 'Live Performance HUD Overlay' : '即時數據監測懸浮窗（可拖移）',
                desc: isEn
                  ? 'Toggle draggable FPS, frame pressure, CPU/GPU est., RAM & network HUD.'
                  : '開關畫面可拖移監測視窗：FPS、壓力、CPU/GPU 佔用估算、RAM 與網速。',
                cta: showPerfHud ? 'ON' : 'OFF',
                btnClass: showPerfHud
                  ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-500 dark:border-emerald-500 dark:bg-emerald-500 dark:text-zinc-950'
                  : 'border-zinc-400 bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200',
                onOpen: () => setShowPerfHud(!showPerfHud),
                highlight: false,
                keepOpen: true,
              },
              {
                key: 'inspector',
                title: isEn
                  ? 'System Architecture & Data Structure Inspector'
                  : '系統架構與資料結構監測面板',
                desc: isEn
                  ? 'Read-only language pie chart, macro modules & micro drill-down.'
                  : '唯讀檢視語言佔比圓餅圖、大部件資料結構與小部件下鑽科普。',
                cta: 'INSPECT',
                btnClass:
                  'border-sky-600 bg-sky-600 text-white hover:bg-sky-500 dark:border-sky-500 dark:bg-sky-500 dark:text-zinc-950',
                onOpen: onOpenArchInspector,
                highlight: true,
                keepOpen: false,
              },
            ].map((item, idx) => (
              <div
                key={item.key}
                className={
                  item.highlight
                    ? 'flex items-center justify-between gap-2 rounded-lg bg-sky-50/70 px-1.5 py-2 ring-1 ring-sky-200/80 dark:bg-sky-950/30 dark:ring-sky-800/50'
                    : `flex items-center justify-between gap-2 px-1.5 ${
                        idx > 0 ? 'border-t border-zinc-200/70 pt-2 dark:border-zinc-800/80' : ''
                      }`
                }
              >
                <div>
                  <div className={item.highlight ? 'text-xs font-bold text-zinc-800 dark:text-zinc-100' : 'font-semibold text-zinc-800 dark:text-zinc-100'}>
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {item.desc}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!('keepOpen' in item && item.keepOpen)) onClose();
                    item.onOpen();
                  }}
                  className={`btn-craft-linear shrink-0 rounded-lg border py-1.5 text-center font-mono text-[11px] font-bold ${
                    item.highlight ? 'px-3' : 'w-16 px-2'
                  } ${item.btnClass}`}
                >
                  {item.cta}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="animate-modal-spring border-t border-zinc-200 bg-white px-3 py-3 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div
              key={shakeTick}
              className={`flex items-center gap-2 ${phase === 'error' ? 'cbs-lock-shake' : ''}`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors duration-200 ${
                  phase === 'unlocking'
                    ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-700/70 dark:bg-emerald-950/50'
                    : phase === 'error'
                      ? 'border-rose-300 bg-rose-50 dark:border-rose-700/70 dark:bg-rose-950/50'
                      : 'border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900'
                }`}
              >
                <AnimatedPadlockIcon phase={phase} />
              </div>
              <input
                ref={inputRef}
                type="password"
                autoComplete="off"
                value={passcode}
                disabled={phase === 'unlocking' || phase === 'locking'}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={isEn ? 'Enter passcode...' : '輸入密碼以解鎖...'}
                aria-label={isEn ? 'Developer Options Passcode' : '開發人員選項密碼'}
                className={`h-8 min-w-0 flex-1 rounded-lg border bg-white px-2.5 font-mono text-xs tracking-widest outline-none transition dark:bg-zinc-900 ${
                  phase === 'error'
                    ? 'border-rose-500 text-rose-700 ring-2 ring-rose-500/20 dark:border-rose-500 dark:text-rose-200'
                    : phase === 'unlocking'
                      ? 'border-emerald-500 text-emerald-700 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:text-emerald-200'
                      : 'border-zinc-300 text-zinc-900 focus:border-zinc-900 dark:border-zinc-700 dark:text-zinc-100 dark:focus:border-zinc-300'
                }`}
              />
              <button
                type="submit"
                disabled={phase === 'unlocking' || phase === 'locking' || !passcode}
                className={`shrink-0 rounded-lg px-3 py-1.5 font-mono text-[11px] font-bold transition disabled:opacity-45 ${
                  phase === 'unlocking'
                    ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950'
                    : 'bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200'
                }`}
              >
                {phase === 'unlocking'
                  ? isEn
                    ? 'OK'
                    : '已解鎖'
                  : isEn
                    ? 'UNLOCK'
                    : '解鎖'}
              </button>
            </div>
            {phase === 'error' ? (
              <p className="mt-1.5 pl-10 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {isEn ? 'Incorrect passcode.' : '密碼錯誤，請再試一次。'}
              </p>
            ) : null}
            {failedAttempts >= 3 ? (
              <p className="mt-1 pl-10 text-[11px] text-amber-700 dark:text-amber-300">
                {isEn ? 'Hint: 西賓斯的學號默馬(3)' : '提示：西賓斯的學號默馬(3)'}
              </p>
            ) : null}
          </form>
        )
      ) : null}
    </div>
  );
}
