import { AppErrorBoundary } from './shell/AppErrorBoundary';
import { PreferencesProvider } from './shell/preferences';
import { ToolboxShell } from './shell/ToolboxShell';
import { toolRegistry } from './tools/registry';

export function App() {
  return (
    <AppErrorBoundary>
      <PreferencesProvider>
        <ToolboxShell tools={toolRegistry} />
      </PreferencesProvider>
    </AppErrorBoundary>
  );
}
