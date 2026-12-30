import type { ToolDefinition } from '../shell/types';
import { appSimulatorTool } from './app-simulator';
import { codeTutorialTool } from './code-tutorial';
import { freeTreeTool } from './free-tree';
import { graphVisualizerTool } from './graph-visualizer';
import { treeVisualizerTool } from './tree-visualizer';

/**
 * 統一工具掛載表：新增小工具只需在 src/tools/[tool-name]/ 實作並於此註冊。
 */
export const toolRegistry: readonly ToolDefinition[] = [
  treeVisualizerTool,
  graphVisualizerTool,
  freeTreeTool,
  codeTutorialTool,
  appSimulatorTool,
];
