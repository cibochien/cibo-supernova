/// <reference types="vite/client" />

declare module 'virtual:dev-inspector-meta' {
  import type { DevInspectorVirtualMeta } from './logic/dev-inspector/types';
  export const DEV_INSPECTOR_META: DevInspectorVirtualMeta;
  export default DEV_INSPECTOR_META;
}
