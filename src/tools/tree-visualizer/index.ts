import { APP_VERSION } from '../../shell/downloads';
import type { ToolDefinition } from '../../shell/types';
import { TreeVisualizerTool } from './ui/TreeVisualizerTool';

export const treeVisualizerTool: ToolDefinition = {
  id: 'tree-visualizer',
  name: '樹狀模擬器',
  shortDescription: '二元樹建樹、走訪搜尋、堆積與結構轉換視覺化',
  badge: `v${APP_VERSION}`,
  component: TreeVisualizerTool,
};
