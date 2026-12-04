import { ToolboxShell } from './shell/ToolboxShell';
import { toolRegistry } from './tools/registry';

export function App() {
  return <ToolboxShell tools={toolRegistry} />;
}
