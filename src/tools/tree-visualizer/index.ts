import { APP_VERSION } from '../../shell/downloads';
import type { ToolDefinition } from '../../shell/types';
import { TreeVisualizerTool } from './ui/TreeVisualizerTool';

export const treeVisualizerTool: ToolDefinition = {
  id: 'tree-visualizer',
  name: '樹狀圖模擬器',
  shortDescription: '二元樹建樹、走訪搜尋、堆積、LCRS 與鏈結串列轉換',
  category: 'trees-and-graphs',
  badge: `v${APP_VERSION}`,
  component: TreeVisualizerTool,
};
