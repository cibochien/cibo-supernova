import { lazy } from 'react';
import { APP_VERSION } from '../../shell/downloads';
import type { ToolDefinition } from '../../shell/types';

const loadGraphVisualizerTool = () => import('./ui/GraphVisualizerTool');
const GraphVisualizerTool = lazy(() =>
  loadGraphVisualizerTool().then((m) => ({ default: m.GraphVisualizerTool }))
);

export const graphVisualizerTool: ToolDefinition = {
  id: 'graph-visualizer',
  name: '圖論模擬器',
  shortDescription: 'BFS、DFS、Dijkstra 與 MST，同步呈現佇列、堆疊、堆積與並查集',
  category: 'trees-and-graphs',
  badge: `v${APP_VERSION}`,
  component: GraphVisualizerTool,
  preload: () => {
    void loadGraphVisualizerTool();
  },
};
