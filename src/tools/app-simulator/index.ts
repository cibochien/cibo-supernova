import { lazy } from 'react';
import { APP_VERSION } from '../../shell/downloads';
import type { ToolDefinition } from '../../shell/types';

const loadAppSimulatorTool = () => import('./ui/AppSimulatorTool');
const AppSimulatorTool = lazy(() =>
  loadAppSimulatorTool().then((m) => ({ default: m.AppSimulatorTool }))
);

export const appSimulatorTool: ToolDefinition = {
  id: 'app-simulator',
  name: '應用層面模擬',
  shortDescription: '無損文字壓縮（Huffman）與即時搜尋補全（Trie），直觀體驗樹結構在真實產品中的應用',
  category: 'trees-and-graphs',
  badge: `v${APP_VERSION}`,
  component: AppSimulatorTool,
  preload: () => {
    void loadAppSimulatorTool();
  },
};
