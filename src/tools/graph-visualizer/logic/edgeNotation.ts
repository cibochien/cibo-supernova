import type { Result } from '../../../shell/result';
import { err, ok } from '../../../shell/result';
import type { GraphEdge, GraphNode } from './types';

export interface ParsedGraphNotation {
  readonly directed: boolean;
  readonly nodes: readonly GraphNode[];
  readonly edges: readonly GraphEdge[];
}

export function formatGraphEdge(
  from: string,
  to: string,
  directed: boolean,
  weight?: number,
): string {
  const pair = directed ? `<${from}, ${to}>` : `(${from}, ${to})`;
  return weight !== undefined && weight !== 1 ? `${pair}:${weight}` : pair;
}

export function formatGraphSets(
  nodes: readonly Pick<GraphNode, 'id' | 'label'>[],
  edges: readonly Pick<GraphEdge, 'from' | 'to' | 'weight'>[],
  directed: boolean,
): { readonly vertexSetText: string; readonly edgeSetText: string } {
  const labelById = new Map(nodes.map((n) => [n.id, n.label]));
  const vList = nodes.map((n) => n.label).join(', ');
  const eList = edges
    .map((e) =>
      formatGraphEdge(
        labelById.get(e.from) ?? e.from,
        labelById.get(e.to) ?? e.to,
        directed,
        e.weight,
      ),
    )
    .join(', ');
  return {
    vertexSetText: `V = { ${vList} }`,
    edgeSetText: `E = { ${eList} }`,
  };
}

/**
 * 解析課本邊集合記法：無向 `(v, a)` 或有向 `<v, a>`（可選第三欄權重如 `<v, a, 5>`）。
 */
export function parseGraphEdgeNotation(raw: string): Result<ParsedGraphNotation, string> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return err('請輸入至少一條邊，例如 (v, a), (a, b) 或 <v, a>, <a, b>');
  }

  const tokenRegex = /([(<])\s*([^,()<>]+?)\s*,\s*([^,()<>]+?)(?:\s*,\s*(-?\d+(?:\.\d+)?))?\s*([)>])/g;
  let hasUndirected = false;
  let hasDirected = false;
  const nodeOrder: string[] = [];
  const nodeSet = new Set<string>();
  const rawEdges: Array<{ readonly from: string; readonly to: string; readonly weight: number }> = [];

  let match: RegExpExecArray | null = tokenRegex.exec(trimmed);
  while (match !== null) {
    const [, open, fromRaw, toRaw, weightRaw, close] = match;
    const isUndirected = open === '(' && close === ')';
    const isDirected = open === '<' && close === '>';
    if (!isUndirected && !isDirected) {
      return err('括號不配對：無向邊請用 (u, v)，有向邊請用 <u, v>');
    }
    if (isUndirected) hasUndirected = true;
    if (isDirected) hasDirected = true;

    const from = (fromRaw ?? '').trim();
    const to = (toRaw ?? '').trim();
    if (!from || !to) {
      return err('節點名稱不可為空');
    }
    if (!nodeSet.has(from)) {
      nodeSet.add(from);
      nodeOrder.push(from);
    }
    if (!nodeSet.has(to)) {
      nodeSet.add(to);
      nodeOrder.push(to);
    }
    const weight = weightRaw !== undefined ? Number(weightRaw) : 1;
    rawEdges.push({ from, to, weight: Number.isFinite(weight) && weight > 0 ? weight : 1 });
    match = tokenRegex.exec(trimmed);
  }

  if (rawEdges.length === 0) {
    return err('無法解析邊集合，請使用 (v, a) 或 <v, a> 格式');
  }
  if (hasUndirected && hasDirected) {
    return err('不可同時混用無向 (u, v) 與有向 <u, v> 記法');
  }

  const count = nodeOrder.length;
  const radius = Math.max(95, Math.min(165, count * 26));
  const cx = 320;
  const cy = 200;
  const nodes: GraphNode[] = nodeOrder.map((label, idx) => {
    const angle = -Math.PI / 2 + (idx / Math.max(1, count)) * Math.PI * 2;
    return {
      id: label,
      label,
      x: Math.round(cx + Math.cos(angle) * radius),
      y: Math.round(cy + Math.sin(angle) * radius),
    };
  });

  const edges: GraphEdge[] = rawEdges.map((e, idx) => ({
    id: `e-${idx + 1}-${e.from}-${e.to}`,
    from: e.from,
    to: e.to,
    weight: e.weight,
  }));

  return ok({ directed: hasDirected, nodes, edges });
}
