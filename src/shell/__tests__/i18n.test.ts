import { describe, expect, it } from 'vitest';
import { getPlatformDownloads } from '../downloads';
import { SHELL_MESSAGES, TOOL_NAME_EN } from '../i18n';

describe('Shell i18n 字典完整性', () => {
  it('zh-TW 與 en 具備完全一致且非空的翻譯鍵', () => {
    const zhKeys = Object.keys(SHELL_MESSAGES['zh-TW']).sort();
    const enKeys = Object.keys(SHELL_MESSAGES.en).sort();
    expect(enKeys).toEqual(zhKeys);

    for (const key of zhKeys) {
      const k = key as keyof (typeof SHELL_MESSAGES)['zh-TW'];
      expect(SHELL_MESSAGES['zh-TW'][k].trim().length).toBeGreaterThan(0);
      expect(SHELL_MESSAGES.en[k].trim().length).toBeGreaterThan(0);
    }
  });

  it('下載清單在 zh-TW 與 en 具備相同 5 大平台 ID（含 Android APK 與 Linux）且下載網址一致', () => {
    const zhList = getPlatformDownloads('zh-TW');
    const enList = getPlatformDownloads('en');
    expect(zhList.map((i) => i.id)).toEqual(['pwa', 'macos', 'windows', 'android', 'linux']);
    expect(enList.map((i) => i.id)).toEqual(zhList.map((i) => i.id));
    expect(enList.map((i) => i.downloadUrl)).toEqual(zhList.map((i) => i.downloadUrl));
    for (const item of enList) {
      expect(item.name.trim().length).toBeGreaterThan(0);
      expect(item.actionLabel.trim().length).toBeGreaterThan(0);
    }
  });

  it('TOOL_NAME_EN 涵蓋所有核心工具且中英翻譯非空', () => {
    for (const toolId of ['tree-visualizer', 'graph-visualizer']) {
      const entry = TOOL_NAME_EN[toolId];
      expect(entry).toBeDefined();
      expect(entry?.name.trim().length).toBeGreaterThan(0);
      expect(entry?.description.trim().length).toBeGreaterThan(0);
    }
  });
});
