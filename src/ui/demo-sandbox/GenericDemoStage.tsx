import type { DemoScenarioId, DemoStep } from './demoScripts';

interface GenericDemoStageProps {
  readonly scenarioId: Exclude<DemoScenarioId, 'dynamic-island-add'>;
  readonly step: DemoStep;
  readonly isEn: boolean;
}

/**
 * 隔離沙盒通用舞台：呈現長按編輯、走訪聚焦、自由樹防成環、圖論與應用匯入等自動游標示範。
 */
export function GenericDemoStage({ scenarioId, step, isEn }: GenericDemoStageProps) {
  const isCommit = step.phase === 'commit';
  const isStretch = step.phase === 'stretch';
  const isWarn = step.phase === 'warn';

  return (
    <svg
      viewBox="0 0 320 148"
      className="h-40 w-full select-none rounded-xl bg-white/90 dark:bg-zinc-950/80"
      aria-hidden="true"
    >
      {scenarioId === 'long-press-edit' ? (
        <>
          <line x1="160" y1="54" x2="108" y2="108" stroke="#cbd5e1" strokeWidth="2" />
          <line x1="160" y1="54" x2="212" y2="108" stroke="#cbd5e1" strokeWidth="2" />
          <circle cx="108" cy="108" r="14" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="212" cy="108" r="14" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
          <text x="108" y="112" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">20</text>
          <text x="212" y="112" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">75</text>

          {/* 亮綠長按蓄力圓環 */}
          {isStretch ? (
            <circle
              cx="160"
              cy="54"
              r="23"
              fill="none"
              stroke="#22c55e"
              strokeWidth="3.2"
              strokeDasharray="112 36"
              strokeLinecap="round"
            />
          ) : null}
          <circle
            cx="160"
            cy="54"
            r="17"
            fill={isCommit ? '#d1fae5' : '#eef2ff'}
            stroke={isCommit ? '#10b981' : '#4f46e5'}
            strokeWidth="2.4"
          />
          <text x="160" y="58" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1e293b">
            {isCommit ? '88' : '50'}
          </text>

          {isCommit ? (
            <g>
              <rect x="114" y="84" width="92" height="24" rx="8" fill="#ffffff" stroke="#4f46e5" strokeWidth="1.6" />
              <text x="160" y="99" textAnchor="middle" fontSize="10" fontWeight="700" fill="#312e81">
                {isEn ? 'Value: 88 ✓' : '新數值：88 ✓'}
              </text>
            </g>
          ) : null}
        </>
      ) : null}

      {scenarioId === 'traversal-focus' ? (
        <>
          <line
            x1="160"
            y1="42"
            x2="108"
            y2="96"
            stroke={isStretch || isCommit ? '#10b981' : '#cbd5e1'}
            strokeWidth={isStretch || isCommit ? 3 : 2}
          />
          <line
            x1="160"
            y1="42"
            x2="214"
            y2="96"
            stroke={isCommit ? '#10b981' : '#cbd5e1'}
            strokeWidth={isCommit ? 3 : 2}
            strokeOpacity={isStretch ? 0.3 : 1}
          />
          <circle
            cx="160"
            cy="42"
            r="16"
            fill="#d1fae5"
            stroke="#10b981"
            strokeWidth="2.5"
          />
          <text x="160" y="46" textAnchor="middle" fontSize="11" fontWeight="800" fill="#065f46">N</text>

          <circle
            cx="108"
            cy="96"
            r="15"
            fill={isStretch || isCommit ? '#d1fae5' : '#f8fafc'}
            stroke={isStretch || isCommit ? '#10b981' : '#94a3b8'}
            strokeWidth="2.4"
          />
          <text x="108" y="100" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1e293b">L</text>

          <g style={{ opacity: isStretch ? 0.28 : 1, transition: 'opacity 280ms ease' }}>
            <circle
              cx="214"
              cy="96"
              r="15"
              fill={isCommit ? '#d1fae5' : '#f8fafc'}
              stroke={isCommit ? '#10b981' : '#94a3b8'}
              strokeWidth="2.4"
            />
            <text x="214" y="100" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1e293b">R</text>
          </g>
        </>
      ) : null}

      {scenarioId === 'free-tree-link' ? (
        <>
          <line x1="160" y1="40" x2="104" y2="94" stroke="#94a3b8" strokeWidth="2" />
          <line x1="160" y1="40" x2="160" y2="94" stroke="#94a3b8" strokeWidth="2" />
          {isWarn ? (
            <path d="M104 94 Q120 32 146 40" fill="none" stroke="#ef4444" strokeWidth="2.4" strokeDasharray="4 3" />
          ) : null}
          {isCommit ? (
            <line x1="230" y1="54" x2="104" y2="94" stroke="#10b981" strokeWidth="2.6" />
          ) : null}
          <circle cx="160" cy="40" r="15" fill="#eef2ff" stroke={isWarn ? '#ef4444' : '#4f46e5'} strokeWidth="2.2" />
          <circle cx="104" cy="94" r="14" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2.2" />
          <circle cx="160" cy="94" r="14" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="230" cy="54" r="15" fill={isCommit ? '#d1fae5' : '#f8fafc'} stroke={isCommit ? '#10b981' : '#64748b'} strokeWidth="2.2" />
          <text x="160" y="44" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1e293b">R1</text>
          <text x="104" y="98" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400e">A</text>
          <text x="160" y="98" textAnchor="middle" fontSize="10" fontWeight="700" fill="#475569">B</text>
          <text x="230" y="58" textAnchor="middle" fontSize="10" fontWeight="700" fill="#065f46">R2</text>
          {isWarn ? (
            <text x="160" y="132" textAnchor="middle" fontSize="10" fontWeight="700" fill="#dc2626">
              {isEn ? 'Cycle Blocked!' : '已攔截成環連線！'}
            </text>
          ) : null}
        </>
      ) : null}

      {scenarioId === 'graph-app-export' ? (
        <>
          <line x1="84" y1="82" x2="164" y2="40" stroke={isStretch || isCommit ? '#f59e0b' : '#cbd5e1'} strokeWidth={isStretch || isCommit ? 3 : 2} />
          <line x1="164" y1="40" x2="244" y2="82" stroke={isCommit ? '#10b981' : '#cbd5e1'} strokeWidth={isCommit ? 3 : 2} />
          <line x1="84" y1="82" x2="164" y2="118" stroke="#cbd5e1" strokeWidth="1.8" />
          <line x1="164" y1="118" x2="244" y2="82" stroke="#cbd5e1" strokeWidth="1.8" />
          <circle cx="84" cy="82" r="15" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2.4" />
          <circle cx="164" cy="40" r="15" fill={isStretch || isCommit ? '#fef3c7' : '#ffffff'} stroke={isStretch || isCommit ? '#f59e0b' : '#94a3b8'} strokeWidth="2.4" />
          <circle cx="164" cy="118" r="14" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.8" />
          <circle cx="244" cy="82" r="15" fill={isCommit ? '#d1fae5' : '#ffffff'} stroke={isCommit ? '#10b981' : '#94a3b8'} strokeWidth="2.4" />
          <text x="84" y="86" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#92400e">S</text>
          <text x="164" y="44" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#1e293b">U</text>
          <text x="164" y="122" textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748b">V</text>
          <text x="244" y="86" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#065f46">T</text>
        </>
      ) : null}

      {/* 共用虛擬滑鼠游標 */}
      <g
        style={{
          transform: `translate(${step.cursorX}px, ${step.cursorY}px)`,
          transition: 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="pointer-events-none"
      >
        <circle
          r={step.clicking || step.holding ? 14 : 10}
          fill={step.holding ? '#22c55e' : '#6366f1'}
          fillOpacity={step.clicking || step.holding ? 0.32 : 0.18}
          style={{ transition: 'all 220ms ease-out' }}
        />
        <path
          d="M0 0 L0 14 L4 10.5 L7.5 16 L9.8 14.8 L6.2 9.4 L11 9.4 Z"
          fill="#4f46e5"
          stroke="#ffffff"
          strokeWidth="1.2"
        />
      </g>
    </svg>
  );
}
