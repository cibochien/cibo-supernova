import type { FeatureDiagramKind } from './featureCatalogData';

interface FeatureOpDiagramProps {
  readonly kind: FeatureDiagramKind;
}

/** 輕量純 SVG 操作示意圖（零外部圖片、O(1) 渲染） */
export function FeatureOpDiagram({ kind }: FeatureOpDiagramProps) {
  return (
    <svg
      viewBox="0 0 112 68"
      className="h-[68px] w-[112px] shrink-0 rounded-xl border border-slate-200/80 bg-slate-50/90 dark:border-slate-700/80 dark:bg-slate-950/70"
      aria-hidden="true"
    >
      {kind === 'node-add-edit' ? (
        <>
          <line x1="56" y1="24" x2="32" y2="50" stroke="#6366f1" strokeWidth="1.6" strokeDasharray="3 2.5" />
          <circle cx="56" cy="24" r="13" fill="#4f46e5" />
          <text x="56" y="28" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff">42</text>
          <circle cx="32" cy="50" r="10" fill="rgba(99,102,241,0.18)" stroke="#6366f1" strokeWidth="1.4" strokeDasharray="3 2" />
          <text x="32" y="53" textAnchor="middle" fontSize="8" fontWeight="700" fill="#6366f1">?</text>
          <circle cx="40" cy="34" r="6" fill="#10b981" />
          <text x="40" y="37" textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff">+</text>
          <circle cx="72" cy="14" r="5.5" fill="#f43f5e" />
          <text x="72" y="17" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#fff">×</text>
        </>
      ) : null}

      {kind === 'tree-views' ? (
        <>
          <line x1="28" y1="20" x2="16" y2="44" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="28" y1="20" x2="40" y2="44" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="28" cy="20" r="7" fill="#f59e0b" />
          <circle cx="16" cy="44" r="6" fill="#64748b" />
          <circle cx="40" cy="44" r="6" fill="#f59e0b" />
          <path d="M53 34 L63 34" stroke="#6366f1" strokeWidth="1.8" markerEnd="none" />
          <polygon points="62,30 68,34 62,38" fill="#6366f1" />
          <rect x="72" y="24" width="14" height="20" rx="3" fill="#e0e7ff" stroke="#4f46e5" strokeWidth="1.3" />
          <rect x="92" y="24" width="14" height="20" rx="3" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.3" />
          <line x1="86" y1="34" x2="92" y2="34" stroke="#f59e0b" strokeWidth="1.6" />
        </>
      ) : null}

      {kind === 'nlr-focus' ? (
        <>
          <line x1="56" y1="18" x2="34" y2="44" stroke="#38bdf8" strokeWidth="1.8" />
          <line x1="56" y1="18" x2="78" y2="44" stroke="#a855f7" strokeWidth="1.8" />
          <circle cx="56" cy="18" r="9" fill="#f59e0b" />
          <text x="56" y="21" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff">N</text>
          <circle cx="34" cy="44" r="8.5" fill="#0ea5e9" />
          <text x="34" y="47" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff">L</text>
          <circle cx="78" cy="44" r="8.5" fill="#9333ea" />
          <text x="78" y="47" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff">R</text>
        </>
      ) : null}

      {kind === 'rule-guard' ? (
        <>
          <rect x="14" y="12" width="84" height="16" rx="5" fill="#fef2f2" stroke="#ef4444" strokeWidth="1.3" />
          <text x="56" y="23" textAnchor="middle" fontSize="8" fontWeight="700" fill="#dc2626">L &lt; Root &lt; R</text>
          <line x1="56" y1="36" x2="36" y2="54" stroke="#94a3b8" strokeWidth="1.4" />
          <line x1="56" y1="36" x2="76" y2="54" stroke="#ef4444" strokeWidth="1.6" />
          <circle cx="56" cy="36" r="7" fill="#334155" />
          <circle cx="36" cy="54" r="6" fill="#10b981" />
          <circle cx="76" cy="54" r="6" fill="#ef4444" />
        </>
      ) : null}

      {kind === 'free-forest' ? (
        <>
          <rect x="12" y="10" width="46" height="44" rx="5" fill="rgba(99,102,241,0.08)" stroke="#6366f1" strokeWidth="1.2" strokeDasharray="3 2" />
          <line x1="35" y1="22" x2="22" y2="42" stroke="#64748b" strokeWidth="1.4" />
          <line x1="35" y1="22" x2="35" y2="44" stroke="#64748b" strokeWidth="1.4" />
          <line x1="35" y1="22" x2="48" y2="42" stroke="#64748b" strokeWidth="1.4" />
          <circle cx="35" cy="22" r="6" fill="#4f46e5" />
          <circle cx="22" cy="42" r="5" fill="#818cf8" />
          <circle cx="35" cy="44" r="5" fill="#818cf8" />
          <circle cx="48" cy="42" r="5" fill="#818cf8" />
          <path d="M53 42 Q70 52 84 36" fill="none" stroke="#10b981" strokeWidth="1.6" strokeDasharray="3 2" />
          <circle cx="88" cy="32" r="7" fill="#10b981" />
        </>
      ) : null}

      {kind === 'cross-paste' ? (
        <>
          <rect x="10" y="14" width="36" height="40" rx="6" fill="#ecfdf5" stroke="#10b981" strokeWidth="1.3" />
          <circle cx="28" cy="25" r="5" fill="#10b981" />
          <circle cx="19" cy="42" r="4" fill="#34d399" />
          <circle cx="37" cy="42" r="4" fill="#34d399" />
          <path d="M50 34 L62 34" stroke="#4f46e5" strokeWidth="2" />
          <polygon points="60,30 67,34 60,38" fill="#4f46e5" />
          <rect x="70" y="14" width="32" height="40" rx="6" fill="#eef2ff" stroke="#4f46e5" strokeWidth="1.3" />
          <circle cx="82" cy="25" r="5" fill="#4f46e5" />
          <circle cx="82" cy="43" r="4" fill="#818cf8" />
          <circle cx="94" cy="43" r="4" fill="#818cf8" />
        </>
      ) : null}

      {kind === 'graph-algo' ? (
        <>
          <line x1="24" y1="22" x2="56" y2="18" stroke="#6366f1" strokeWidth="2.2" />
          <line x1="56" y1="18" x2="88" y2="34" stroke="#6366f1" strokeWidth="2.2" />
          <line x1="24" y1="22" x2="46" y2="50" stroke="#94a3b8" strokeWidth="1.4" />
          <line x1="46" y1="50" x2="88" y2="34" stroke="#94a3b8" strokeWidth="1.4" />
          <circle cx="24" cy="22" r="7" fill="#4f46e5" />
          <circle cx="56" cy="18" r="7" fill="#0ea5e9" />
          <circle cx="88" cy="34" r="7" fill="#10b981" />
          <circle cx="46" cy="50" r="6.5" fill="#64748b" />
          <text x="40" y="15" fontSize="8" fontWeight="700" fill="#4f46e5">4</text>
          <text x="74" y="21" fontSize="8" fontWeight="700" fill="#4f46e5">2</text>
        </>
      ) : null}

      {kind === 'graph-drag-link' ? (
        <>
          <circle cx="30" cy="36" r="10" fill="#4f46e5" />
          <circle cx="20" cy="46" r="5.5" fill="#f59e0b" />
          <text x="20" y="49" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff">↗</text>
          <path d="M26 44 Q54 14 78 28" fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="3.5 2.5" />
          <circle cx="84" cy="32" r="10" fill="#10b981" />
        </>
      ) : null}

      {kind === 'app-sim-export' ? (
        <>
          <rect x="10" y="16" width="38" height="36" rx="6" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.3" />
          <text x="29" y="32" textAnchor="middle" fontSize="8" fontWeight="800" fill="#b45309">0101</text>
          <text x="29" y="43" textAnchor="middle" fontSize="7" fontWeight="700" fill="#d97706">Trie</text>
          <path d="M52 34 L64 34" stroke="#6366f1" strokeWidth="2" />
          <polygon points="62,30 69,34 62,38" fill="#6366f1" />
          <line x1="88" y1="20" x2="77" y2="44" stroke="#6366f1" strokeWidth="1.6" />
          <line x1="88" y1="20" x2="99" y2="44" stroke="#6366f1" strokeWidth="1.6" />
          <circle cx="88" cy="20" r="6" fill="#4f46e5" />
          <circle cx="77" cy="44" r="5.5" fill="#10b981" />
          <circle cx="99" cy="44" r="5.5" fill="#0ea5e9" />
        </>
      ) : null}

      {kind === 'multi-pane' ? (
        <>
          <rect x="12" y="10" width="42" height="22" rx="4" fill="#eef2ff" stroke="#4f46e5" strokeWidth="1.5" />
          <circle cx="19" cy="17" r="2.5" fill="#10b981" />
          <rect x="58" y="10" width="42" height="22" rx="4" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.2" />
          <rect x="12" y="36" width="42" height="22" rx="4" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.2" />
          <rect x="58" y="36" width="42" height="22" rx="4" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.2" />
        </>
      ) : null}

      {kind === 'clean-export' ? (
        <>
          <rect x="16" y="12" width="80" height="44" rx="8" fill="#ffffff" stroke="#6366f1" strokeWidth="1.5" />
          <text x="56" y="33" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#4f46e5">SVG / PNG</text>
          <text x="56" y="45" textAnchor="middle" fontSize="7.5" fill="#64748b">✨ Clean View</text>
        </>
      ) : null}

      {kind === 'theme-glass' ? (
        <>
          <circle cx="28" cy="34" r="13" fill="#334155" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="56" cy="34" r="13" fill="rgba(129,140,248,0.28)" stroke="#38bdf8" strokeWidth="2" />
          <circle cx="84" cy="34" r="13" fill="#18181b" stroke="#ea580c" strokeWidth="2" strokeDasharray="4 3" />
        </>
      ) : null}

      {kind === 'code-lab' ? (
        <>
          <rect x="10" y="10" width="92" height="48" rx="7" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
          <circle cx="19" cy="18" r="2.2" fill="#f43f5e" />
          <circle cx="26" cy="18" r="2.2" fill="#f59e0b" />
          <circle cx="33" cy="18" r="2.2" fill="#10b981" />
          <text x="17" y="34" fontSize="8" fontWeight="700" fontFamily="monospace" fill="#38bdf8">struct Node</text>
          <text x="17" y="47" fontSize="7.5" fontWeight="600" fontFamily="monospace" fill="#a5b4fc">malloc() ▶</text>
          <rect x="74" y="39" width="22" height="12" rx="4" fill="#10b981" />
          <text x="85" y="47.5" textAnchor="middle" fontSize="7" fontWeight="800" fill="#fff">RUN</text>
        </>
      ) : null}

      {kind === 'live-demo' ? (
        <>
          <rect x="12" y="12" width="88" height="44" rx="7" fill="#eef2ff" stroke="#6366f1" strokeWidth="1.3" />
          <rect x="18" y="18" width="22" height="8" rx="3" fill="#4f46e5" />
          <rect x="44" y="18" width="22" height="8" rx="3" fill="#c7d2fe" />
          <rect x="70" y="18" width="22" height="8" rx="3" fill="#c7d2fe" />
          <circle cx="48" cy="40" r="8" fill="rgba(99,102,241,0.22)" stroke="#4f46e5" strokeWidth="1.5" />
          <circle cx="48" cy="40" r="3" fill="#4f46e5" />
          <rect x="64" y="35" width="28" height="11" rx="5.5" fill="#10b981" />
          <text x="78" y="42.5" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#fff">✨ 14</text>
        </>
      ) : null}

      {kind === 'shortcuts' ? (
        <>
          <rect x="14" y="16" width="36" height="20" rx="5" fill="#1e293b" />
          <text x="32" y="29" textAnchor="middle" fontSize="9" fontWeight="700" fill="#f8fafc">⌘ K</text>
          <rect x="56" y="16" width="42" height="20" rx="5" fill="#eef2ff" stroke="#6366f1" strokeWidth="1.2" />
          <text x="77" y="29" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#4f46e5">Space</text>
          <rect x="26" y="42" width="60" height="16" rx="4" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.1" />
          <text x="56" y="53" textAnchor="middle" fontSize="8" fontWeight="700" fill="#475569">← / → / Esc</text>
        </>
      ) : null}
    </svg>
  );
}
