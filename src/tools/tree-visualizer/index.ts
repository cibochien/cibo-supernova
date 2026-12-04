import type { ToolDefinition } from '../../shell/types';
import { TreeVisualizerTool } from './ui/TreeVisualizerTool';

export const treeVisualizerTool: ToolDefinition = {
  id: 'tree-visualizer',
  name: '樹狀圖模擬器',
  shortDescription: '手動／隨機／.txt 建樹與 O(N) 視覺化排版',
  badge: 'Phase 1',
  component: TreeVisualizerTool,
};
