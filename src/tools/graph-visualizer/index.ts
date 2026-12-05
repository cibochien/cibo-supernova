import { APP_VERSION } from '../../shell/downloads';
import type { ToolDefinition } from '../../shell/types';
import { GraphVisualizerTool } from './ui/GraphVisualizerTool';

export const graphVisualizerTool: ToolDefinition = {
  id: 'graph-visualizer',
  name: '圖論模擬器',
  shortDescription: 'BFS、DFS、Dijkstra 與 MST，同步呈現佇列、堆疊、堆積與並查集',
  category: 'trees-and-graphs',
  badge: `v${APP_VERSION}`,
  component: GraphVisualizerTool,
};
