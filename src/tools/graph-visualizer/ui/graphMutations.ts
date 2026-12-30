import type { Dispatch, SetStateAction } from 'react';
import { formatGraphEdge, parseGraphEdgeNotation } from '../logic/edgeNotation';
import { GRAPH_PRESETS } from '../logic/presets';
import type { GraphEdge, GraphModel, GraphPresetId } from '../logic/types';
import type { GraphEditMode } from './GraphCanvas';

export type ControlTab = 'simulate' | 'edit';

export interface GraphTopology {
  readonly directed: boolean;
  readonly weighted: boolean;
  readonly nodes: readonly { readonly id: string; readonly label: string }[];
  readonly edges: readonly GraphEdge[];
}

export type NodePositions = Readonly<Record<string, { readonly x: number; readonly y: number }>>;

export function splitPresetGraph(model: GraphModel): {
  readonly topology: GraphTopology;
  readonly positions: NodePositions;
} {
  const positions: Record<string, { x: number; y: number }> = {};
  const nodes = model.nodes.map((n) => {
    positions[n.id] = { x: n.x, y: n.y };
    return { id: n.id, label: n.label };
  });
  return {
    topology: {
      directed: model.directed,
      weighted: model.weighted,
      nodes,
      edges: model.edges,
    },
    positions,
  };
}

function nextNodeLabel(existingIds: readonly string[]): string {
  const used = new Set(existingIds);
  for (let code = 65; code <= 90; code += 1) {
    const ch = String.fromCharCode(code);
    if (!used.has(ch)) return ch;
  }
  let n = 1;
  while (used.has(`N${n}`)) n += 1;
  return `N${n}`;
}

export interface GraphMutationsParams {
  readonly isEn: boolean;
  readonly activeTab: ControlTab;
  readonly editMode: GraphEditMode;
  readonly topology: GraphTopology;
  readonly positions: NodePositions;
  readonly selectedNodeId: string | null;
  readonly edgeSourceNodeId: string | null;
  readonly newEdgeWeight: number;
  readonly notationInput: string;
  readonly setPresetId: Dispatch<SetStateAction<GraphPresetId>>;
  readonly setTopology: Dispatch<SetStateAction<GraphTopology>>;
  readonly setPositions: Dispatch<SetStateAction<NodePositions>>;
  readonly setStartNodeId: Dispatch<SetStateAction<string>>;
  readonly setSelectedNodeId: Dispatch<SetStateAction<string | null>>;
  readonly setEdgeSourceNodeId: Dispatch<SetStateAction<string | null>>;
  readonly setStatusMessage: Dispatch<SetStateAction<string | null>>;
  readonly setFitTrigger: Dispatch<SetStateAction<number>>;
  readonly stopAndResetPlayback: () => void;
}

function createNodeHandlers(p: GraphMutationsParams) {
  const handleMoveNode = (nodeId: string, x: number, y: number) => {
    p.setPositions((prev) => ({ ...prev, [nodeId]: { x, y } }));
  };

  const handleCanvasAddNode = (x: number, y: number) => {
    const label = nextNodeLabel(p.topology.nodes.map((n) => n.id));
    p.setPositions((prev) => ({ ...prev, [label]: { x, y } }));
    p.setTopology((prev) => ({ ...prev, nodes: [...prev.nodes, { id: label, label }] }));
    p.setSelectedNodeId(label);
    p.stopAndResetPlayback();
  };

  const handleQuickAddNeighbor = (sourceNodeId: string) => {
    const sourcePos = p.positions[sourceNodeId] ?? { x: 200, y: 200 };
    const label = nextNodeLabel(p.topology.nodes.map((n) => n.id));
    const angle = (p.topology.nodes.length * 1.15) % (Math.PI * 2);
    const nextX = Math.round(sourcePos.x + Math.cos(angle) * 110);
    const nextY = Math.round(sourcePos.y + Math.sin(angle) * 110);
    const weight = Number.isFinite(p.newEdgeWeight) ? p.newEdgeWeight : 1;
    p.setPositions((prev) => ({ ...prev, [label]: { x: nextX, y: nextY } }));
    p.setTopology((prev) => ({
      ...prev,
      nodes: [...prev.nodes, { id: label, label }],
      edges: [
        ...prev.edges,
        { id: `e-${sourceNodeId}-${label}-${Date.now()}`, from: sourceNodeId, to: label, weight },
      ],
    }));
    p.setSelectedNodeId(label);
    p.stopAndResetPlayback();
  };

  const handleQuickRenameNode = (nodeId: string, nextLabel: string) => {
    const trimmed = nextLabel.trim();
    if (!trimmed) return;
    p.setTopology((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === nodeId ? { ...n, label: trimmed } : n)),
    }));
  };

  const handleQuickDeleteNode = (nodeId: string) => {
    p.setTopology((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== nodeId),
      edges: prev.edges.filter((e) => e.from !== nodeId && e.to !== nodeId),
    }));
    p.setPositions((prev) => {
      const copy = { ...prev };
      delete copy[nodeId];
      return copy;
    });
    p.setSelectedNodeId((prev) => (prev === nodeId ? null : prev));
    p.setEdgeSourceNodeId((prev) => (prev === nodeId ? null : prev));
    p.stopAndResetPlayback();
  };

  const handleDeleteSelectedNode = () => {
    if (!p.selectedNodeId) return;
    handleQuickDeleteNode(p.selectedNodeId);
  };

  return {
    handleMoveNode,
    handleCanvasAddNode,
    handleQuickAddNeighbor,
    handleQuickRenameNode,
    handleQuickDeleteNode,
    handleDeleteSelectedNode,
  };
}

export function createGraphMutations(p: GraphMutationsParams) {
  const nodeHandlers = createNodeHandlers(p);

  const handlePresetChange = (nextPresetId: GraphPresetId) => {
    const preset = GRAPH_PRESETS[nextPresetId];
    const split = splitPresetGraph(preset.graph);
    p.setPresetId(nextPresetId);
    p.setTopology(split.topology);
    p.setPositions(split.positions);
    p.setStartNodeId(preset.defaultStartNodeId);
    p.setSelectedNodeId(null);
    p.setEdgeSourceNodeId(null);
    p.setStatusMessage(null);
    p.setFitTrigger((n) => n + 1);
    p.stopAndResetPlayback();
  };

  const handleSelectNode = (nodeId: string) => {
    if (p.activeTab === 'edit' && p.editMode === 'add-edge') {
      if (!p.edgeSourceNodeId) {
        p.setEdgeSourceNodeId(nodeId);
        p.setSelectedNodeId(nodeId);
        return;
      }
      const source = p.edgeSourceNodeId;
      const weight = Number.isFinite(p.newEdgeWeight) ? p.newEdgeWeight : 1;
      p.setTopology((prev) => ({
        ...prev,
        edges: [...prev.edges, { id: `e-${source}-${nodeId}-${Date.now()}`, from: source, to: nodeId, weight }],
      }));
      p.setEdgeSourceNodeId(null);
      p.setSelectedNodeId(nodeId);
      p.stopAndResetPlayback();
      return;
    }

    p.setSelectedNodeId(nodeId);
    if (p.activeTab === 'simulate') {
      p.setStartNodeId(nodeId);
      p.stopAndResetPlayback();
    }
  };

  const handleConnectNodes = (fromId: string, toId: string) => {
    if (fromId === toId) {
      p.setStatusMessage(p.isEn ? 'Cannot connect a node to itself.' : '不支援自環（無法將節點連回自己）。');
      return;
    }
    const exists = p.topology.edges.some((e) =>
      p.topology.directed
        ? e.from === fromId && e.to === toId
        : (e.from === fromId && e.to === toId) || (e.from === toId && e.to === fromId),
    );
    if (exists) {
      p.setStatusMessage(
        p.isEn ? `Edge ${fromId} — ${toId} already exists.` : `邊 ${fromId} — ${toId} 已存在，不重複建立。`,
      );
      return;
    }
    const weight = Number.isFinite(p.newEdgeWeight) ? p.newEdgeWeight : 1;
    p.setTopology((prev) => ({
      ...prev,
      edges: [...prev.edges, { id: `e-${fromId}-${toId}-${Date.now()}`, from: fromId, to: toId, weight }],
    }));
    p.stopAndResetPlayback();
    const edgeText = formatGraphEdge(fromId, toId, p.topology.directed, weight);
    p.setStatusMessage(p.isEn ? `Connected ${edgeText}.` : `已連線 ${edgeText}。`);
  };

  const handleClearGraph = () => {
    p.setTopology((prev) => ({ ...prev, nodes: [], edges: [] }));
    p.setPositions({});
    p.setSelectedNodeId(null);
    p.setEdgeSourceNodeId(null);
    p.stopAndResetPlayback();
  };

  const handleBuildFromNotation = () => {
    const parsed = parseGraphEdgeNotation(p.notationInput);
    if (!parsed.ok) {
      p.setStatusMessage(parsed.error);
      return;
    }
    const nextNodes = parsed.value.nodes.map((n) => ({ id: n.id, label: n.label }));
    const nextPositions: Record<string, { readonly x: number; readonly y: number }> = {};
    for (const n of parsed.value.nodes) {
      nextPositions[n.id] = { x: n.x, y: n.y };
    }
    p.setTopology({
      directed: parsed.value.directed,
      weighted: parsed.value.edges.some((edge) => edge.weight !== 1),
      nodes: nextNodes,
      edges: [...parsed.value.edges],
    });
    p.setPositions(nextPositions);
    p.setStartNodeId(nextNodes[0]?.id ?? '');
    p.setSelectedNodeId(null);
    p.stopAndResetPlayback();
    p.setFitTrigger((n) => n + 1);
    p.setStatusMessage(
      p.isEn
        ? `Built ${parsed.value.directed ? 'directed' : 'undirected'} graph (${nextNodes.length} vertices, ${parsed.value.edges.length} edges).`
        : `已依記法建立${parsed.value.directed ? '有向圖' : '無向圖'}（${nextNodes.length} 頂點、${parsed.value.edges.length} 邊）。`,
    );
  };

  return {
    ...nodeHandlers,
    handlePresetChange,
    handleSelectNode,
    handleConnectNodes,
    handleClearGraph,
    handleBuildFromNotation,
  };
}
