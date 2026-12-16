import { lazy } from 'react';
import { APP_VERSION } from '../../shell/downloads';
import type { ToolDefinition } from '../../shell/types';

const loadFreeTreeTool = () => import('./ui/FreeTreeTool');
const FreeTreeTool = lazy(() =>
  loadFreeTreeTool().then((m) => ({ default: m.FreeTreeTool }))
);

export const freeTreeTool: ToolDefinition = {
  id: 'free-tree',
  name: '自由一般樹',
  shortDescription: '自由拖曳節點、不限分枝數的一般樹互動畫布，支援一鍵自動整理排版',
  category: 'trees-and-graphs',
  badge: `v${APP_VERSION}`,
  component: FreeTreeTool,
  preload: () => {
    void loadFreeTreeTool();
  },
};
