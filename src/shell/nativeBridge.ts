export interface NativeRuntimeInfo {
  readonly os: string;
  readonly arch: string;
  readonly appVersion: string;
  readonly engine: string;
}

interface TauriInternals {
  invoke?: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

function getTauriInvoke(): TauriInternals['invoke'] | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as { __TAURI_INTERNALS__?: TauriInternals };
  return typeof win.__TAURI_INTERNALS__?.invoke === 'function'
    ? win.__TAURI_INTERNALS__.invoke
    : null;
}

/**
 * 偵測目前是否執行於 Tauri 原生桌面環境（純瀏覽器／PWA／Node 測試皆安全回傳 false）。
 */
export function isNativeTauriRuntime(): boolean {
  return getTauriInvoke() !== null;
}

/**
 * 查詢原生 Rust 桌面執行環境；於純網頁／PWA 環境安全回傳 null，不拋錯。
 */
export async function fetchNativeRuntimeInfo(): Promise<NativeRuntimeInfo | null> {
  const invoke = getTauriInvoke();
  if (!invoke) {
    return null;
  }
  try {
    return await invoke<NativeRuntimeInfo>('get_runtime_info');
  } catch {
    return null;
  }
}

/**
 * 嘗試呼叫 Rust 原生解析器；純網頁／PWA 環境回傳 null，由呼叫端回退前端解析器。
 */
export async function tryParseTreeTokensNative(
  rawText: string,
): Promise<{ readonly tokens: readonly (string | null)[]; readonly nonNullCount: number } | null> {
  const invoke = getTauriInvoke();
  if (!invoke) {
    return null;
  }
  try {
    return await invoke<{
      readonly tokens: readonly (string | null)[];
      readonly nonNullCount: number;
    }>('parse_tree_tokens_rust', { rawText });
  } catch {
    return null;
  }
}
