export interface CodeRunResult {
  readonly ok: boolean;
  readonly logs: readonly string[];
  readonly error: string | null;
  readonly timedOut: boolean;
  readonly durationMs: number;
}

const WORKER_SCRIPT = `
self.onmessage = function(e) {
  const code = String(e.data || '');
  const logs = [];
  const MAX_LOGS = 200;
  const formatVal = (v) => {
    if (typeof v === 'string') return v;
    if (v === undefined) return 'undefined';
    if (v === null) return 'null';
    try { return JSON.stringify(v); } catch { return String(v); }
  };
  const pushLog = (prefix, args) => {
    if (logs.length >= MAX_LOGS) return;
    logs.push(prefix + args.map(formatVal).join(' '));
  };
  const console = {
    log: (...args) => pushLog('', args),
    info: (...args) => pushLog('[info] ', args),
    warn: (...args) => pushLog('[warn] ', args),
    error: (...args) => pushLog('[err] ', args),
  };
  const start = performance.now();
  try {
    const fn = new Function('console', '"use strict";\\n' + code);
    fn(console);
    self.postMessage({
      ok: true,
      logs,
      error: null,
      timedOut: false,
      durationMs: Math.round(performance.now() - start),
    });
  } catch (err) {
    self.postMessage({
      ok: false,
      logs,
      error: err instanceof Error ? (err.name + ': ' + err.message) : String(err),
      timedOut: false,
      durationMs: Math.round(performance.now() - start),
    });
  }
};
`;

/**
 * 於隔離 Web Worker 中執行新手 JavaScript 程式碼，附逾時熔斷防無窮迴圈。
 */
export function runJsInSandbox(code: string, timeoutMs = 1500): Promise<CodeRunResult> {
  if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return Promise.resolve({
      ok: false,
      logs: [],
      error: 'Sandbox Worker is unavailable in this environment.',
      timedOut: false,
      durationMs: 0,
    });
  }

  return new Promise<CodeRunResult>((resolve) => {
    const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);
    const worker = new Worker(workerUrl);
    let settled = false;

    const cleanup = () => {
      URL.revokeObjectURL(workerUrl);
    };

    const timerId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      worker.terminate();
      cleanup();
      resolve({
        ok: false,
        logs: [],
        error: `Execution timed out after ${timeoutMs}ms (possible infinite loop).`,
        timedOut: true,
        durationMs: timeoutMs,
      });
    }, timeoutMs);

    worker.onmessage = (event: MessageEvent<CodeRunResult>) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timerId);
      worker.terminate();
      cleanup();
      resolve(event.data);
    };

    worker.onerror = (event: ErrorEvent) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timerId);
      worker.terminate();
      cleanup();
      resolve({
        ok: false,
        logs: [],
        error: event.message || 'Runtime error inside sandbox.',
        timedOut: false,
        durationMs: 0,
      });
    };

    worker.postMessage(code);
  });
}
