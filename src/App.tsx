import { PreferencesProvider } from './shell/preferences';
import { ToolboxShell } from './shell/ToolboxShell';
import { toolRegistry } from './tools/registry';

export function App() {
  return (
    <PreferencesProvider>
      <ToolboxShell tools={toolRegistry} />
    </PreferencesProvider>
  );
}
