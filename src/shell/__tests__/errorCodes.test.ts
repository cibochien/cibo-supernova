import { describe, expect, it } from 'vitest';
import pkg from '../../../package.json';
import {
  buildGithubIssueUrl,
  ERROR_CODE_CATALOG,
  sanitizeDiagnosticText,
  type AppErrorCode,
} from '../errorCodes';

describe('errorCodes & sanitized feedback builder', () => {
  it('defines bilingual title and troubleshooting hint for every error code', () => {
    const codes = Object.keys(ERROR_CODE_CATALOG) as AppErrorCode[];
    expect(codes).toContain('CS-BOOT-001');
    expect(codes).toContain('CS-CORE-001');
    expect(codes).toContain('CS-UI-001');

    for (const code of codes) {
      const entry = ERROR_CODE_CATALOG[code];
      expect(entry.code).toBe(code);
      expect(entry.titleZh.trim().length).toBeGreaterThan(0);
      expect(entry.titleEn.trim().length).toBeGreaterThan(0);
      expect(entry.hintZh.trim().length).toBeGreaterThan(0);
      expect(entry.hintEn.trim().length).toBeGreaterThan(0);
    }
  });

  it('sanitizes local user paths, emails, and query tokens', () => {
    const raw =
      'Crash at /Users/alice/dev/app.ts and /home/bob/main.ts and C:\\Users\\carol\\a.ts by dev@example.com?token=secret123';
    const clean = sanitizeDiagnosticText(raw);
    expect(clean).not.toContain('alice');
    expect(clean).not.toContain('bob');
    expect(clean).not.toContain('carol');
    expect(clean).not.toContain('dev@example.com');
    expect(clean).not.toContain('secret123');
    expect(clean).toContain('/Users/<user>/dev/app.ts');
    expect(clean).toContain('/home/<user>/main.ts');
    expect(clean).toContain('C:\\Users\\<user>\\a.ts');
    expect(clean).toContain('<email>');
    expect(clean).toContain('token=<redacted>');
  });

  it('builds a sanitized GitHub Issue URL anchored to current APP_VERSION', () => {
    const url = buildGithubIssueUrl({
      code: 'CS-UI-001',
      summary: 'TypeError at /Users/private_name/src/App.tsx',
      locale: 'zh-TW',
      platform: 'Web / PWA · macOS',
    });

    const parsed = new URL(url);
    expect(parsed.origin).toBe('https://github.com');
    expect(parsed.pathname).toBe('/cibochien/cibo-supernova/issues/new');
    expect(parsed.searchParams.get('labels')).toBe('bug');
    expect(parsed.searchParams.get('title')).toContain('[CS-UI-001]');
    expect(parsed.searchParams.get('title')).toContain(`v${pkg.version}`);

    const body = parsed.searchParams.get('body') ?? '';
    expect(body).toContain(`v${pkg.version}`);
    expect(body).toContain('CS-UI-001');
    expect(body).toContain('/Users/<user>/src/App.tsx');
    expect(body).not.toContain('private_name');
  });
});
