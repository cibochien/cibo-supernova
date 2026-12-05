import { describe, expect, it } from 'vitest';
import { getPlatformDownloads } from '../downloads';
import { SHELL_MESSAGES } from '../i18n';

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

  it('下載清單在 zh-TW 與 en 具備相同平台 ID 且下載網址一致', () => {
    const zhList = getPlatformDownloads('zh-TW');
    const enList = getPlatformDownloads('en');
    expect(enList.map((i) => i.id)).toEqual(zhList.map((i) => i.id));
    expect(enList.map((i) => i.downloadUrl)).toEqual(zhList.map((i) => i.downloadUrl));
    for (const item of enList) {
      expect(item.name.trim().length).toBeGreaterThan(0);
      expect(item.actionLabel.trim().length).toBeGreaterThan(0);
    }
  });
});
