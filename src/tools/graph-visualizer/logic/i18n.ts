import type { Locale } from '../../../shell/i18n';

export interface GraphDictionary {
  readonly toolName: string;
  readonly toolShortDescription: string;
  readonly phase8aNotice: string;
  readonly tabSimulate: string;
  readonly tabEdit: string;
  readonly presetLabel: string;
  readonly algorithmLabel: string;
  readonly startNodeLabel: string;
  readonly directedLabel: string;
  readonly weightedLabel: string;
  readonly algoGroupTraversal: string;
  readonly algoGroupShortestPath: string;
  readonly algoGroupMst: string;
  readonly algoGroupDagAnalysis: string;
  readonly algoBfs: string;
  readonly algoDfs: string;
  readonly algoDijkstra: string;
  readonly algoPrim: string;
  readonly algoKruskal: string;
  readonly algoSollin: string;
  readonly algoAovTopo: string;
  readonly algoAoeCpm: string;
  readonly algoConnectivity: string;
  readonly startNodeGlobalHint: string;
  readonly structureQueue: string;
  readonly structureStack: string;
  readonly structureMinHeap: string;
  readonly structureUnionFind: string;
  readonly structureInDegree: string;
  readonly structureAoeEvents: string;
  readonly structureComponentGroups: string;
  readonly mstTotalWeightLabel: string;
  readonly presetGroupBasic: string;
  readonly presetGroupHorowitz: string;
  readonly presetUndirected: string;
  readonly presetDirectedWeighted: string;
  readonly presetDisconnected: string;
  readonly presetNegativeWeight: string;
  readonly presetHorowitzMst: string;
  readonly presetHorowitzDijkstra: string;
  readonly presetHorowitzAov: string;
  readonly presetHorowitzAoe: string;
  readonly errEmptyGraph: string;
  readonly errStartNodeNotFound: string;
  readonly errNegativeWeight: string;
  readonly errDirectedMst: string;
  readonly errUndirectedDag: string;
  readonly play: string;
  readonly pause: string;
  readonly prevStep: string;
  readonly nextStep: string;
  readonly reset: string;
  readonly speedLabel: string;
  readonly stepCounter: string;
  readonly soundOn: string;
  readonly soundMuted: string;
  readonly shortcutsHint: string;
  readonly structurePanelTitle: string;
  readonly structureEmpty: string;
  readonly visitedOrderLabel: string;
  readonly distanceTableTitle: string;
  readonly colNode: string;
  readonly colDist: string;
  readonly colPrev: string;
  readonly editModeHint: string;
  readonly modeSelectDrag: string;
  readonly modeAddNode: string;
  readonly modeAddEdge: string;
  readonly edgeWeightLabel: string;
  readonly deleteSelectedNode: string;
  readonly clearGraph: string;
  readonly selectEdgeTargetHint: string;
  readonly legendStart: string;
  readonly legendCurrent: string;
  readonly legendVisited: string;
  readonly legendTreeEdge: string;
  readonly stepInit: string;
  readonly stepPop: string;
  readonly stepSkipVisited: string;
  readonly stepDiscover: string;
  readonly stepRelax: string;
  readonly stepNoRelax: string;
  readonly stepMstPickEdge: string;
  readonly stepMstSkipCycle: string;
  readonly stepSollinRound: string;
  readonly stepAovPop: string;
  readonly stepAovCycle: string;
  readonly stepAoeForward: string;
  readonly stepAoeBackward: string;
  readonly stepAoeCritical: string;
  readonly stepComponentFound: string;
  readonly stepDone: string;
}

export const GRAPH_DICTIONARIES: Readonly<Record<Locale, GraphDictionary>> = {
  'zh-TW': {
    toolName: '圖論模擬器',
    toolShortDescription: 'BFS、DFS、Dijkstra 最短路徑與 Prim/Kruskal 最小生成樹，同步呈現佇列、堆疊、堆積與並查集',
    phase8aNotice: 'Phase 8A 核心演算法層已完成並掛載，Phase 8B 將接續實作互動式 SVG 圖畫布與資料結構同步動畫。',
    tabSimulate: '1. 演算法模擬',
    tabEdit: '2. 編輯圖形',
    presetLabel: '預設圖',
    algorithmLabel: '演算法',
    startNodeLabel: '起點',
    directedLabel: '有向圖',
    weightedLabel: '顯示權重',
    algoGroupTraversal: '圖形走訪（Traversal）',
    algoGroupShortestPath: '最短路徑（Shortest Path）',
    algoGroupMst: '最小生成樹（MST）',
    algoGroupDagAnalysis: 'DAG 與連通性分析',
    algoBfs: '廣度優先搜尋 (BFS)',
    algoDfs: '深度優先搜尋 (DFS)',
    algoDijkstra: 'Dijkstra 最短路徑',
    algoPrim: 'Prim 最小生成樹 (MST)',
    algoKruskal: 'Kruskal 最小生成樹 (MST)',
    algoSollin: 'Sollin (Borůvka) 最小生成樹',
    algoAovTopo: 'AOV 拓撲排序 (Topological Sort)',
    algoAoeCpm: 'AOE 關鍵路徑 (CPM)',
    algoConnectivity: '連通性與分支度 (CC / SCC)',
    startNodeGlobalHint: '全域（免起點）',
    structureQueue: '佇列 (Queue — 先進先出)',
    structureStack: '堆疊 (Stack — 後進先出)',
    structureMinHeap: '最小堆積優先佇列 (Min-Heap)',
    structureUnionFind: '並查集 (Union-Find — 節點∈集合代表)',
    structureInDegree: '零入度佇列 (in-degree = 0)',
    structureAoeEvents: 'AOE 事件時間 (ee / le)',
    structureComponentGroups: '連通元件／森林分組',
    mstTotalWeightLabel: '目前 MST 總權重',
    presetGroupBasic: '基礎練習圖',
    presetGroupHorowitz: 'Horowitz Ch.6 課本經典範例',
    presetUndirected: '無向加權連通圖',
    presetDirectedWeighted: '有向加權最短路徑圖',
    presetDisconnected: '不連通圖（含孤立群組）',
    presetNegativeWeight: '含負權重邊測試圖',
    presetHorowitzMst: 'Horowitz MST（7 點經典圖，總重 99）',
    presetHorowitzDijkstra: 'Horowitz Dijkstra（6 點有向加權圖）',
    presetHorowitzAov: 'Horowitz AOV 拓撲排序（6 點課程 DAG）',
    presetHorowitzAoe: 'Horowitz AOE 關鍵路徑（9 點最短工期 18）',
    errEmptyGraph: '圖中沒有任何節點，無法執行演算法。',
    errStartNodeNotFound: '找不到指定的起始節點。',
    errNegativeWeight: '此演算法不支援負權重邊，請改為非負權重或切換其他演算法。',
    errDirectedMst: 'Prim / Kruskal / Sollin 最小生成樹僅適用於無向圖，請取消勾選「有向圖」。',
    errUndirectedDag: 'AOV 拓撲排序與 AOE 關鍵路徑僅適用於有向圖，請勾選「有向圖」。',
    play: '播放',
    pause: '暫停',
    prevStep: '上一步',
    nextStep: '下一步',
    reset: '重置',
    speedLabel: '速度',
    stepCounter: '步驟',
    soundOn: '音效：開',
    soundMuted: '音效：靜音',
    shortcutsHint: '快捷鍵：空白鍵 播放/暫停 · ←/→ 單步 · R 重置',
    structurePanelTitle: '背後資料結構狀態',
    structureEmpty: '目前為空',
    visitedOrderLabel: '已造訪順序',
    distanceTableTitle: '距離表 dist[] 與前驅 prev[]',
    colNode: '節點',
    colDist: '距離',
    colPrev: '前驅',
    editModeHint: '可拖曳節點調整位置；切換模式可點擊畫布新增節點或連線。',
    modeSelectDrag: '拖曳／選取',
    modeAddNode: '點擊新增節點',
    modeAddEdge: '點擊兩點連線',
    edgeWeightLabel: '新邊權重',
    deleteSelectedNode: '刪除選取節點',
    clearGraph: '清空畫布',
    selectEdgeTargetHint: '已選起點，請點擊目標節點完成連線',
    legendStart: '起點',
    legendCurrent: '目前處理',
    legendVisited: '已造訪',
    legendTreeEdge: '搜尋／最短路徑邊',
    stepInit: '初始化起點並放入輔助資料結構',
    stepPop: '從資料結構取出節點並標記為已造訪',
    stepSkipVisited: '節點已造訪過，直接略過',
    stepDiscover: '發現未造訪鄰居並加入待處理結構',
    stepRelax: '找到更短路徑，更新距離並推入優先佇列',
    stepNoRelax: '經由目前邊未縮短距離，維持原狀',
    stepMstPickEdge: '選入最小生成樹（MST）安全邊',
    stepMstSkipCycle: '兩端已在同一連通集合，加入會成環故略過',
    stepSollinRound: 'Sollin 本回合同步選邊並合併子樹',
    stepAovPop: '移除入度為 0 的頂點並加入拓撲序',
    stepAovCycle: '偵測到有向迴路（Cycle），尚有頂點入度無法歸零',
    stepAoeForward: '前向推算事件最早發生時間 ee[]',
    stepAoeBackward: '後向推算事件最晚發生時間 le[]',
    stepAoeCritical: 'AOE 分析完成：已標示所有 Slack = 0 關鍵路徑',
    stepComponentFound: '識別出連通元件（CC / SCC）',
    stepDone: '演算法執行完畢',
  },
  en: {
    toolName: 'Graph Visualizer',
    toolShortDescription: 'Interactive BFS, DFS, Dijkstra, and Prim/Kruskal MST with live Queue, Stack, Min-Heap, and Union-Find views',
    phase8aNotice: 'Phase 8A core algorithm layer is wired up. Phase 8B will add the interactive SVG graph canvas and live data structure panels.',
    tabSimulate: '1. Simulate',
    tabEdit: '2. Edit Graph',
    presetLabel: 'Preset',
    algorithmLabel: 'Algorithm',
    startNodeLabel: 'Start',
    directedLabel: 'Directed',
    weightedLabel: 'Weighted',
    algoGroupTraversal: 'Traversal',
    algoGroupShortestPath: 'Shortest Path',
    algoGroupMst: 'Minimum Spanning Tree (MST)',
    algoGroupDagAnalysis: 'DAG & Connectivity Analysis',
    algoBfs: 'Breadth-First Search (BFS)',
    algoDfs: 'Depth-First Search (DFS)',
    algoDijkstra: 'Dijkstra Shortest Path',
    algoPrim: 'Prim Minimum Spanning Tree',
    algoKruskal: 'Kruskal Minimum Spanning Tree',
    algoSollin: 'Sollin (Borůvka) MST',
    algoAovTopo: 'AOV Topological Sort',
    algoAoeCpm: 'AOE Critical Path (CPM)',
    algoConnectivity: 'Connectivity & Degrees (CC / SCC)',
    startNodeGlobalHint: 'Global (No Start)',
    structureQueue: 'Queue (FIFO)',
    structureStack: 'Stack (LIFO)',
    structureMinHeap: 'Min-Heap Priority Queue',
    structureUnionFind: 'Union-Find (Node ∈ Root)',
    structureInDegree: 'Zero In-Degree Queue (in = 0)',
    structureAoeEvents: 'AOE Event Times (ee / le)',
    structureComponentGroups: 'Components / Forest Groups',
    mstTotalWeightLabel: 'MST Total Weight',
    presetGroupBasic: 'Basic Practice Graphs',
    presetGroupHorowitz: 'Horowitz Ch.6 Textbook Classics',
    presetUndirected: 'Undirected Weighted Graph',
    presetDirectedWeighted: 'Directed Weighted Graph',
    presetDisconnected: 'Disconnected Graph',
    presetNegativeWeight: 'Negative Weight Test Graph',
    presetHorowitzMst: 'Horowitz MST (7-Node Classic, Weight 99)',
    presetHorowitzDijkstra: 'Horowitz Dijkstra (6-Node Directed)',
    presetHorowitzAov: 'Horowitz AOV Topological Sort (6-Node DAG)',
    presetHorowitzAoe: 'Horowitz AOE Critical Path (9-Node, Min 18)',
    errEmptyGraph: 'The graph has no nodes to run the algorithm on.',
    errStartNodeNotFound: 'The selected start node does not exist.',
    errNegativeWeight: 'This algorithm does not support negative edge weights. Use non-negative weights or another algorithm.',
    errDirectedMst: 'Prim / Kruskal / Sollin MST requires an undirected graph. Uncheck "Directed" to continue.',
    errUndirectedDag: 'AOV Topological Sort and AOE Critical Path require a directed graph. Check "Directed" to continue.',
    play: 'Play',
    pause: 'Pause',
    prevStep: 'Prev',
    nextStep: 'Next',
    reset: 'Reset',
    speedLabel: 'Speed',
    stepCounter: 'Step',
    soundOn: 'Sound: On',
    soundMuted: 'Sound: Muted',
    shortcutsHint: 'Shortcuts: Space Play/Pause · ←/→ Step · R Reset',
    structurePanelTitle: 'Live Data Structure',
    structureEmpty: 'Empty',
    visitedOrderLabel: 'Visited Order',
    distanceTableTitle: 'Distance dist[] & Predecessor prev[]',
    colNode: 'Node',
    colDist: 'Dist',
    colPrev: 'Prev',
    editModeHint: 'Drag nodes to reposition, or switch modes to add nodes and weighted edges.',
    modeSelectDrag: 'Select / Drag',
    modeAddNode: 'Add Node',
    modeAddEdge: 'Add Edge',
    edgeWeightLabel: 'Edge Weight',
    deleteSelectedNode: 'Delete Node',
    clearGraph: 'Clear',
    selectEdgeTargetHint: 'Source selected — click a target node to connect',
    legendStart: 'Start',
    legendCurrent: 'Current',
    legendVisited: 'Visited',
    legendTreeEdge: 'Tree / Shortest Edge',
    stepInit: 'Initialize the start node in the data structure',
    stepPop: 'Pop the next node and mark it as visited',
    stepSkipVisited: 'Node already visited, skipping',
    stepDiscover: 'Discover unvisited neighbor and enqueue/push it',
    stepRelax: 'Found a shorter path; relax distance and push to Min-Heap',
    stepNoRelax: 'No shorter path through this edge',
    stepMstPickEdge: 'Selected safe edge for the Minimum Spanning Tree',
    stepMstSkipCycle: 'Both endpoints are in the same set (would form a cycle); skipped',
    stepSollinRound: 'Sollin round: merged forest subtrees via lightest outgoing edge',
    stepAovPop: 'Removed zero in-degree vertex into topological order',
    stepAovCycle: 'Cycle detected: remaining vertices cannot reach in-degree 0',
    stepAoeForward: 'Forward pass: updated earliest event time ee[]',
    stepAoeBackward: 'Backward pass: updated latest event time le[]',
    stepAoeCritical: 'AOE complete: highlighted all zero-slack critical path edges',
    stepComponentFound: 'Identified connected / strongly connected component',
    stepDone: 'Algorithm completed',
  },
};

export function getGraphDictionary(locale: Locale): GraphDictionary {
  return GRAPH_DICTIONARIES[locale];
}
