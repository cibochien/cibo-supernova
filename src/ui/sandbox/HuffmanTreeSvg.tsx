import type { HuffmanTreeVisual } from '../../logic/sandbox/engines/huffmanTreeLayout';

interface HuffmanTreeSvgProps {
  readonly visual: HuffmanTreeVisual;
  readonly isEn: boolean;
}

function formatNodeChar(ch: string): string {
  if (ch === ' ') return '␣';
  if (ch === '\n') return '\\n';
  if (ch === '\t') return '\\t';
  return ch;
}

/**
 * 霍夫曼嚴格二元樹 SVG 視覺化元件（K > 32 自動降級為精簡摘要，防畫布爆版）。
 */
export function HuffmanTreeSvg({ visual, isEn }: HuffmanTreeSvgProps) {
  if (visual.mode === 'empty') {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/70 px-3 py-4 text-center text-xs text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/50 dark:text-zinc-400">
        {isEn ? 'Enter text to build a Huffman binary tree.' : '輸入文字即可即時建構霍夫曼嚴格二元樹。'}
      </div>
    );
  }

  if (visual.mode === 'summary') {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
        {isEn
          ? `Tree SVG auto-collapsed: ${visual.uniqueChars} unique symbols exceed the visual limit (K ≤ ${visual.maxVisualK}). Inspect the codebook table below.`
          : `不重複字元數（K = ${visual.uniqueChars}）超過視覺上限（K ≤ ${visual.maxVisualK}），已自動切換為下方精簡碼表以防畫布爆版。`}
      </div>
    );
  }

  return (
    <div className="cbs-skin-card rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mb-1.5 flex items-center justify-between text-[11px]">
        <span className="font-bold text-zinc-800 dark:text-zinc-100">
          {isEn ? 'Huffman Strict Binary Tree (Left = 0, Right = 1)' : '霍夫曼嚴格二元樹（左邊 0、右邊 1）'}
        </span>
        <span className="font-mono text-[10px] text-zinc-500">
          {visual.nodes.length} nodes
        </span>
      </div>
      <div className="max-h-56 overflow-auto rounded-lg bg-zinc-50/70 p-2 dark:bg-zinc-900/60">
        <svg
          width={visual.width}
          height={visual.height}
          viewBox={`0 0 ${visual.width} ${visual.height}`}
          className="mx-auto block"
        >
          {visual.edges.map((edge) => {
            const mx = (edge.fromX + edge.toX) / 2;
            const my = (edge.fromY + edge.toY) / 2 - 4;
            return (
              <g key={edge.id}>
                <line
                  x1={edge.fromX}
                  y1={edge.fromY}
                  x2={edge.toX}
                  y2={edge.toY}
                  stroke="#94a3b8"
                  strokeWidth={1.5}
                />
                <text
                  x={mx + (edge.bit === '0' ? -6 : 6)}
                  y={my}
                  textAnchor="middle"
                  fill={edge.bit === '0' ? '#0284c7' : '#d97706'}
                  fontSize={10}
                  fontWeight={700}
                >
                  {edge.bit}
                </text>
              </g>
            );
          })}
          {visual.nodes.map((node) => (
            <g key={node.id}>
              <circle
                cx={node.x}
                cy={node.y}
                r={node.isLeaf ? 17 : 14}
                fill={node.isLeaf ? '#ecfdf5' : '#f1f5f9'}
                stroke={node.isLeaf ? '#10b981' : '#64748b'}
                strokeWidth={1.6}
              />
              <text
                x={node.x}
                y={node.isLeaf ? node.y - 2 : node.y + 4}
                textAnchor="middle"
                fill="#0f172a"
                fontSize={node.isLeaf ? 10 : 10}
                fontWeight={700}
              >
                {node.isLeaf && node.char !== null ? formatNodeChar(node.char) : node.freq}
              </text>
              {node.isLeaf ? (
                <text
                  x={node.x}
                  y={node.y + 10}
                  textAnchor="middle"
                  fill="#047857"
                  fontSize={9}
                  fontWeight={600}
                >
                  {node.freq}
                </text>
              ) : null}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
