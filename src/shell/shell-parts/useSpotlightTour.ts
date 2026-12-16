import { useEffect, useRef, useState } from 'react';

export interface TourStep {
  readonly selector: string;
  readonly titleZh: string;
  readonly titleEn: string;
  readonly descZh: string;
  readonly descEn: string;
}

export const TOUR_STEPS: readonly TourStep[] = [
  {
    selector: '[data-tour="tools-nav"]',
    titleZh: '四大核心演算法工具',
    titleEn: 'Four Core Algorithm Tools',
    descZh:
      '在這裡切換「二元樹視覺化」、「自由一般樹」、「圖論演算法」與「應用層面模擬（Huffman 壓縮 / Trie 補全）」。',
    descEn:
      'Switch between Binary Tree, Free General Tree, Graph Algorithms, and App Simulator (Huffman / Trie).',
  },
  {
    selector: '[data-tour="workspace-canvas"]',
    titleZh: '互動演算法畫布',
    titleEn: 'Interactive Algorithm Canvas',
    descZh:
      '滑鼠停在節點上可快速 + 新增或 × 刪除、長按 2 秒直接改資料；支援拖曳平移、滾輪縮放與逐步動畫播放。',
    descEn:
      'Hover nodes to quick-add or delete, hold 2s to edit directly, and pan/zoom or step through algorithm playback.',
  },
  {
    selector: '[data-tour="layout-switch"]',
    titleZh: '1 ～ 4 多工分割視窗',
    titleEn: '1–4 Multi-Pane Workspace',
    descZh:
      '可自由切換 1、2、3、4 視窗同時對照不同資料結構或演算法，並支援多視窗同步播放與一鍵匯出。',
    descEn:
      'Split into 1–4 panes to compare data structures side-by-side with synchronized playback and export.',
  },
  {
    selector: '[data-tour="theme-toggle"]',
    titleZh: '深淺色與視覺風格',
    titleEn: 'Light / Dark & Visual Themes',
    descZh:
      '一鍵切換深淺模式；搭配系統設定可自由切換經典、Apple 液態玻璃、Linear 與 Swiss 四大主題。',
    descEn:
      'Toggle light/dark mode instantly, or switch among Classic, Apple Liquid Glass, Linear, and Swiss themes in Settings.',
  },
  {
    selector: '[data-tour="help-button"]',
    titleZh: '操作說明書（說明欄）',
    titleEn: 'User Manual (Help Panel)',
    descZh:
      '忘記快捷鍵或功能怎麼用？隨時點選這裡的「?」說明欄即可開啟完整雙語說明書與畫布圖例開關。',
    descEn:
      'Click the "?" Help button anytime to open the bilingual manual and toggle canvas legends.',
  },
  {
    selector: '[data-tour="settings-button"]',
    titleZh: '系統設定與啟動導覽開關',
    titleEn: 'Settings & Startup Guide Toggle',
    descZh:
      '可調整液態玻璃風格與深淺度；若之後想重新開啟「啟動歡迎導覽」或再次重玩聚光燈互動教學，都在這裡切換！',
    descEn:
      'Customize Liquid Glass style/depth, re-enable the startup welcome modal, or replay this spotlight tour anytime.',
  },
];

export const TOOL_HIGHLIGHTS: ReadonlyArray<{
  readonly zh: string;
  readonly en: string;
  readonly tipZh: string;
  readonly tipEn: string;
}> = [
  {
    zh: '二元樹',
    en: 'Binary Tree',
    tipZh: '支援 BST、Max/Min-Heap、LCRS 轉換、NLR 著色與鏈結串列同步視圖。',
    tipEn: 'BST, Heap, LCRS conversion, NLR coloring, and synced Linked List view.',
  },
  {
    zh: '自由樹',
    en: 'Free Tree',
    tipZh: '不限分枝數與森林模式，支援拉線防成環與一鍵跨工具貼上。',
    tipEn: 'Unrestricted branching & forests with cycle-guarded drag linking.',
  },
  {
    zh: '圖論',
    en: 'Graph',
    tipZh: 'BFS/DFS、Dijkstra、Kruskal MST，支援課本記法 (v, a) / <v, a> 生圖。',
    tipEn: 'BFS/DFS, Dijkstra, Kruskal MST, plus textbook (v, a) / <v, a> input.',
  },
  {
    zh: '應用模擬',
    en: 'App Sim',
    tipZh: 'Huffman 無損壓縮與 Trie 自動補全，支援一鍵將樹匯入畫布渲染。',
    tipEn: 'Interactive Huffman & Trie with one-click export to main canvases.',
  },
];

export interface SpotlightBox {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

export function buildSpotlightOverlayPath(
  viewportW: number,
  viewportH: number,
  box: SpotlightBox | null,
  radius = 16,
): string {
  const outer = `M0 0 H${viewportW} V${viewportH} H0 Z`;
  if (!box) return outer;
  const r = Math.min(radius, box.width / 2, box.height / 2);
  const { left: x, top: y, width: w, height: h } = box;
  return `${outer} M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`;
}

function useAnimatedSpotlightBox(target: SpotlightBox | null): SpotlightBox | null {
  const [box, setBox] = useState<SpotlightBox | null>(target);
  const currentRef = useRef<SpotlightBox | null>(target);
  const hasTarget = target !== null;
  const tTop = target?.top ?? 0;
  const tLeft = target?.left ?? 0;
  const tWidth = target?.width ?? 0;
  const tHeight = target?.height ?? 0;

  useEffect(() => {
    if (!hasTarget) {
      currentRef.current = null;
      const frame = window.requestAnimationFrame(() => setBox(null));
      return () => window.cancelAnimationFrame(frame);
    }

    const nextTarget: SpotlightBox = { top: tTop, left: tLeft, width: tWidth, height: tHeight };
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = currentRef.current;

    if (!start || prefersReduced) {
      currentRef.current = nextTarget;
      const frame = window.requestAnimationFrame(() => setBox(nextTarget));
      return () => window.cancelAnimationFrame(frame);
    }

    const duration = 300;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - (1 - t) ** 3;
      const next: SpotlightBox = {
        top: start.top + (nextTarget.top - start.top) * eased,
        left: start.left + (nextTarget.left - start.left) * eased,
        width: start.width + (nextTarget.width - start.width) * eased,
        height: start.height + (nextTarget.height - start.height) * eased,
      };
      currentRef.current = next;
      setBox(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [hasTarget, tTop, tLeft, tWidth, tHeight]);

  return box;
}

export function useSpotlightTour(onClose: () => void) {
  const [stepIndex, setStepIndex] = useState(0);
  const [toolPreviewIdx, setToolPreviewIdx] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    const step = TOUR_STEPS[stepIndex];
    const el = step ? document.querySelector(step.selector) : null;
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }

    const updateRect = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      const targetEl = step ? document.querySelector(step.selector) : null;
      if (targetEl instanceof HTMLElement) {
        setRect(targetEl.getBoundingClientRect());
      } else {
        setRect(null);
      }
    };

    updateRect();
    const rafId = window.requestAnimationFrame(updateRect);
    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, true);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect, true);
    };
  }, [stepIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        setStepIndex((prev) => {
          if (prev + 1 >= TOUR_STEPS.length) {
            onClose();
            return prev;
          }
          return prev + 1;
        });
      } else if (e.key === 'ArrowLeft') {
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const step = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const pad = 8;
  const viewportW = viewport.width;
  const viewportH = viewport.height;

  const targetSpotlight: SpotlightBox | null = rect
    ? (() => {
        const left = Math.max(4, rect.left - pad);
        const top = Math.max(4, rect.top - pad);
        const width = Math.min(Math.max(36, rect.width + pad * 2), Math.max(36, viewportW - left - 4));
        const height = Math.min(Math.max(32, rect.height + pad * 2), Math.max(32, viewportH - top - 4));
        return { top, left, width, height };
      })()
    : null;

  const spotlightStyle = useAnimatedSpotlightBox(targetSpotlight);
  const estimatedCardHeight = stepIndex === 0 ? 276 : 196;
  const isLargeCanvasTarget = rect !== null && rect.height > viewportH * 0.65;
  const rawCardTop = isLargeCanvasTarget
    ? viewportH - estimatedCardHeight - 28
    : rect
      ? rect.bottom + 18 + estimatedCardHeight < viewportH
        ? rect.bottom + 18
        : rect.top - estimatedCardHeight - 16
      : viewportH / 2 - estimatedCardHeight / 2;
  const cardTop = Math.min(Math.max(16, rawCardTop), Math.max(16, viewportH - estimatedCardHeight - 16));

  const cardLeft = isLargeCanvasTarget
    ? Math.max(16, viewportW - 368)
    : rect
      ? Math.min(Math.max(16, rect.left), Math.max(16, viewportW - 360))
      : Math.max(16, viewportW / 2 - 170);

  return {
    step,
    stepIndex,
    setStepIndex,
    toolPreviewIdx,
    setToolPreviewIdx,
    isLast,
    viewportW,
    viewportH,
    spotlightStyle,
    cardTop,
    cardLeft,
  };
}
