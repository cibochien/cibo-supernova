/**
 * 極輕量純向量名詞結構微圖解（每個 < 0.8 KB，零點陣圖、零外部依賴）。
 */
export function GlossaryMiniSvg({ entryId }: { readonly entryId: string }) {
  switch (entryId) {
    case 'root-leaf':
      return (
        <svg viewBox="0 0 120 64" className="h-14 w-full" aria-hidden="true">
          <line x1="60" y1="16" x2="32" y2="48" stroke="#94a3b8" strokeWidth="2" />
          <line x1="60" y1="16" x2="88" y2="48" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="60" cy="16" r="10" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="32" cy="48" r="9" fill="#d1fae5" stroke="#10b981" strokeWidth="2" />
          <circle cx="88" cy="48" r="9" fill="#d1fae5" stroke="#10b981" strokeWidth="2" />
          <text x="60" y="19" textAnchor="middle" fontSize="8" fontWeight="700" fill="#92400e">R</text>
          <text x="32" y="51" textAnchor="middle" fontSize="8" fontWeight="700" fill="#065f46">L</text>
          <text x="88" y="51" textAnchor="middle" fontSize="8" fontWeight="700" fill="#065f46">L</text>
        </svg>
      );
    case 'bst':
      return (
        <svg viewBox="0 0 120 64" className="h-14 w-full" aria-hidden="true">
          <line x1="60" y1="16" x2="32" y2="48" stroke="#94a3b8" strokeWidth="2" />
          <line x1="60" y1="16" x2="88" y2="48" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="60" cy="16" r="10" fill="#eef2ff" stroke="#4f46e5" strokeWidth="2" />
          <circle cx="32" cy="48" r="9" fill="#f8fafc" stroke="#64748b" strokeWidth="1.8" />
          <circle cx="88" cy="48" r="9" fill="#f8fafc" stroke="#64748b" strokeWidth="1.8" />
          <text x="60" y="19" textAnchor="middle" fontSize="8" fontWeight="700" fill="#312e81">50</text>
          <text x="32" y="51" textAnchor="middle" fontSize="8" fontWeight="700" fill="#334155">20</text>
          <text x="88" y="51" textAnchor="middle" fontSize="8" fontWeight="700" fill="#334155">80</text>
        </svg>
      );
    case 'heap':
      return (
        <svg viewBox="0 0 120 64" className="h-14 w-full" aria-hidden="true">
          <line x1="60" y1="15" x2="34" y2="44" stroke="#94a3b8" strokeWidth="2" />
          <line x1="60" y1="15" x2="86" y2="44" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="60" cy="15" r="10" fill="#ffe4e6" stroke="#e11d48" strokeWidth="2" />
          <circle cx="34" cy="44" r="9" fill="#f8fafc" stroke="#64748b" strokeWidth="1.8" />
          <circle cx="86" cy="44" r="9" fill="#f8fafc" stroke="#64748b" strokeWidth="1.8" />
          <text x="60" y="18" textAnchor="middle" fontSize="8" fontWeight="700" fill="#9f1239">99</text>
          <text x="34" y="47" textAnchor="middle" fontSize="8" fontWeight="700" fill="#334155">45</text>
          <text x="86" y="47" textAnchor="middle" fontSize="8" fontWeight="700" fill="#334155">72</text>
        </svg>
      );
    case 'lcrs':
      return (
        <svg viewBox="0 0 120 64" className="h-14 w-full" aria-hidden="true">
          <line x1="42" y1="16" x2="26" y2="46" stroke="#4f46e5" strokeWidth="2.2" />
          <line x1="26" y1="46" x2="62" y2="46" stroke="#f59e0b" strokeWidth="2.2" />
          <line x1="62" y1="46" x2="96" y2="46" stroke="#f59e0b" strokeWidth="2.2" />
          <circle cx="42" cy="16" r="9" fill="#eef2ff" stroke="#4f46e5" strokeWidth="2" />
          <circle cx="26" cy="46" r="8" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.8" />
          <circle cx="62" cy="46" r="8" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.8" />
          <circle cx="96" cy="46" r="8" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.8" />
        </svg>
      );
    case 'free-forest':
    case 'cycle-guard':
      return (
        <svg viewBox="0 0 120 64" className="h-14 w-full" aria-hidden="true">
          <line x1="36" y1="16" x2="18" y2="48" stroke="#94a3b8" strokeWidth="1.8" />
          <line x1="36" y1="16" x2="36" y2="48" stroke="#94a3b8" strokeWidth="1.8" />
          <line x1="36" y1="16" x2="54" y2="48" stroke="#94a3b8" strokeWidth="1.8" />
          <line x1="88" y1="20" x2="88" y2="48" stroke="#94a3b8" strokeWidth="1.8" />
          {entryId === 'cycle-guard' ? (
            <path d="M54 48 Q68 24 44 16" fill="none" stroke="#ef4444" strokeWidth="1.8" strokeDasharray="3 2" />
          ) : null}
          <circle cx="36" cy="16" r="8" fill="#d1fae5" stroke="#10b981" strokeWidth="2" />
          <circle cx="18" cy="48" r="6.5" fill="#f8fafc" stroke="#64748b" strokeWidth="1.6" />
          <circle cx="36" cy="48" r="6.5" fill="#f8fafc" stroke="#64748b" strokeWidth="1.6" />
          <circle cx="54" cy="48" r="6.5" fill="#f8fafc" stroke="#64748b" strokeWidth="1.6" />
          <circle cx="88" cy="20" r="8" fill="#e0e7ff" stroke="#6366f1" strokeWidth="2" />
          <circle cx="88" cy="48" r="6.5" fill="#f8fafc" stroke="#64748b" strokeWidth="1.6" />
        </svg>
      );
    case 'dijkstra':
    case 'mst-kruskal':
    case 'bfs-dfs':
      return (
        <svg viewBox="0 0 120 64" className="h-14 w-full" aria-hidden="true">
          <line x1="22" y1="32" x2="58" y2="14" stroke="#f59e0b" strokeWidth="2.6" />
          <line x1="58" y1="14" x2="98" y2="32" stroke="#f59e0b" strokeWidth="2.6" />
          <line x1="22" y1="32" x2="58" y2="50" stroke="#cbd5e1" strokeWidth="1.8" />
          <line x1="58" y1="50" x2="98" y2="32" stroke="#cbd5e1" strokeWidth="1.8" />
          <circle cx="22" cy="32" r="8" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="58" cy="14" r="8" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="58" cy="50" r="7.5" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.6" />
          <circle cx="98" cy="32" r="8" fill="#d1fae5" stroke="#10b981" strokeWidth="2" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 120 64" className="h-14 w-full" aria-hidden="true">
          <line x1="60" y1="14" x2="36" y2="36" stroke="#6366f1" strokeWidth="2" />
          <line x1="60" y1="14" x2="84" y2="36" stroke="#10b981" strokeWidth="2" />
          <line x1="36" y1="36" x2="22" y2="54" stroke="#6366f1" strokeWidth="1.8" />
          <line x1="36" y1="36" x2="50" y2="54" stroke="#6366f1" strokeWidth="1.8" />
          <circle cx="60" cy="14" r="7.5" fill="#eef2ff" stroke="#4f46e5" strokeWidth="2" />
          <circle cx="36" cy="36" r="7" fill="#eef2ff" stroke="#6366f1" strokeWidth="1.8" />
          <circle cx="84" cy="36" r="7" fill="#d1fae5" stroke="#10b981" strokeWidth="1.8" />
          <circle cx="22" cy="54" r="6" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.6" />
          <circle cx="50" cy="54" r="6" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.6" />
        </svg>
      );
  }
}
