import { lazy } from 'react';
import { APP_VERSION } from '../../shell/downloads';
import type { ToolDefinition } from '../../shell/types';

const loadCodeTutorialTool = () => import('./ui/CodeTutorialTool');
const CodeTutorialTool = lazy(() =>
  loadCodeTutorialTool().then((m) => ({ default: m.CodeTutorialTool })),
);

export const codeTutorialTool: ToolDefinition = {
  id: 'code-tutorial',
  name: '程式教學',
  shortDescription: '新手互動式資料結構寫碼練習、即時編譯結果顯示與一鍵請教 AI 導師提示詞',
  category: 'trees-and-graphs',
  badge: `v${APP_VERSION}`,
  component: CodeTutorialTool,
  preload: () => {
    void loadCodeTutorialTool();
  },
};
