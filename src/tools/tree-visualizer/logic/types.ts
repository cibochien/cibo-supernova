export interface TreeNode {
  readonly id: string;
  readonly value: string;
  left: TreeNode | null;
  right: TreeNode | null;
}

export type LevelOrderToken = string | null;

export interface ParseResult {
  readonly tokens: readonly LevelOrderToken[];
  readonly nonNullCount: number;
}

export interface BuildTreeResult {
  readonly root: TreeNode | null;
  readonly nodeCount: number;
  readonly height: number;
}

export interface PositionedNode {
  readonly id: string;
  readonly value: string;
  readonly x: number;
  readonly y: number;
  readonly depth: number;
  readonly isRoot: boolean;
}

export interface LayoutEdge {
  readonly id: string;
  readonly fromId: string;
  readonly toId: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly side: 'left' | 'right';
}

export interface LayoutOptions {
  readonly horizontalGap?: number;
  readonly verticalGap?: number;
  readonly paddingX?: number;
  readonly paddingY?: number;
}

export interface TreeLayoutResult {
  readonly nodes: readonly PositionedNode[];
  readonly edges: readonly LayoutEdge[];
  readonly width: number;
  readonly height: number;
  readonly nodeCount: number;
  readonly treeHeight: number;
}

export type RandomTreeShape = 'random' | 'balanced' | 'left-skewed' | 'right-skewed';

export interface RandomTreeOptions {
  readonly nodeCount: number;
  readonly shape: RandomTreeShape;
  readonly seed?: number;
  /** 為 true 時以 Fisher-Yates 洗牌產生不重複隨機整數；未指定時維持 1..N 確定性數值 */
  readonly randomizeValues?: boolean;
}

export type TraversalOrder = 'preorder' | 'inorder' | 'postorder' | 'levelorder';
export type TraversalRole = 'N' | 'L' | 'R';

export interface NodeClassifyColor {
  readonly stroke: string;
  readonly fill: string;
  readonly badge: string;
}

export type NestedTraversalToken =
  | { readonly kind: 'open'; readonly key: string; readonly depth: number; readonly role: TraversalRole }
  | { readonly kind: 'close'; readonly key: string; readonly depth: number; readonly role: TraversalRole }
  | {
      readonly kind: 'node';
      readonly key: string;
      readonly nodeId: string;
      readonly value: string;
      readonly stepIndex: number;
      readonly role: TraversalRole;
    };

export interface TraversalStep {
  readonly nodeId: string;
  readonly value: string;
  readonly stepIndex: number;
  readonly role?: TraversalRole;
  readonly depth?: number;
}

export type TreePropertyKey =
  | 'complete'
  | 'full'
  | 'perfect'
  | 'balanced'
  | 'leftSkewed'
  | 'rightSkewed';

export interface TreePropertyReport {
  readonly key: TreePropertyKey;
  readonly label: string;
  readonly matched: boolean;
  readonly reason: string;
}

export interface TreeClassificationResult {
  readonly nodeCount: number;
  readonly height: number;
  readonly properties: readonly TreePropertyReport[];
}

export interface NodeInspectorInfo {
  readonly nodeId: string;
  readonly value: string;
  readonly depth: number;
  readonly level: number;
  readonly degree: 0 | 1 | 2;
  readonly isRoot: boolean;
  readonly isLeaf: boolean;
  readonly parentId: string | null;
  readonly parentValue: string | null;
  readonly leftChildValue: string | null;
  readonly rightChildValue: string | null;
  readonly siblingValue: string | null;
}

export interface NodePathResult {
  readonly nodeIds: readonly string[];
  readonly values: readonly string[];
  readonly nodeIdSet: ReadonlySet<string>;
}

export interface GlossaryTerm {
  readonly key: string;
  readonly title: string;
  readonly summary: string;
}

export interface CanvasDisplayOptions {
  readonly showRootBadge: boolean;
  readonly showDegree: boolean;
  readonly showDepth: boolean;
  readonly showPathHighlight: boolean;
  readonly showHoverDefinitions: boolean;
}

export type SearchMode = 'bfs' | 'dfs' | 'bst';

export interface SearchStep {
  readonly nodeId: string;
  readonly value: string;
  readonly stepIndex: number;
  readonly matched: boolean;
  readonly note: string;
}

export interface SearchResult {
  readonly target: string;
  readonly mode: SearchMode;
  readonly found: boolean;
  readonly foundNodeId: string | null;
  readonly steps: readonly SearchStep[];
}

export interface BinaryPointerNode {
  readonly nodeId: string;
  readonly address: string;
  readonly value: string;
  readonly isRoot: boolean;
  readonly leftAddress: string | null;
  readonly leftValue: string | null;
  readonly rightAddress: string | null;
  readonly rightValue: string | null;
}

export interface FlattenedListNode {
  readonly nodeId: string;
  readonly address: string;
  readonly value: string;
  readonly index: number;
  readonly nextAddress: string | null;
  readonly nextValue: string | null;
}

export type HeapKind = 'max' | 'min';

export interface HeapArrayItem {
  readonly index: number;
  readonly nodeId: string;
  readonly value: string;
  readonly parentIndex: number | null;
  readonly leftChildIndex: number | null;
  readonly rightChildIndex: number | null;
}

export interface HeapAnalysisResult {
  readonly isComplete: boolean;
  readonly isMaxHeap: boolean;
  readonly isMinHeap: boolean;
  readonly maxHeapReason: string;
  readonly minHeapReason: string;
  readonly arrayItems: readonly HeapArrayItem[];
}

export type MutationTone = 'step' | 'found' | 'not-found' | 'swap' | 'delete';

export interface TreeMutationFrame {
  readonly stepIndex: number;
  readonly tokens: readonly LevelOrderToken[];
  readonly activeNodeId: string | null;
  readonly activeValue: string;
  readonly note: string;
  readonly tone: MutationTone;
}

export interface TreeMutationResult {
  readonly operation: 'insert' | 'delete';
  readonly targetValue: string;
  readonly changed: boolean;
  readonly finalTokens: readonly LevelOrderToken[];
  readonly frames: readonly TreeMutationFrame[];
}
