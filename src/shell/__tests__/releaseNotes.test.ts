import { describe, expect, it } from 'vitest';
import changelog from '../../../CHANGELOG.md?raw';
import pkg from '../../../package.json';
import swJs from '../../../public/sw.js?raw';
import cargoToml from '../../../src-tauri/Cargo.toml?raw';
import tauriConf from '../../../src-tauri/tauri.conf.json';
import { getPlatformDownloads } from '../downloads';
import { RELEASE_NOTES } from '../releaseNotes';

describe('releaseNotes & release sync single source of truth', () => {
  it('matches package.json version on the latest entry and covers v0.1.0 through current', () => {
    expect(RELEASE_NOTES.length).toBeGreaterThanOrEqual(8);
    expect(RELEASE_NOTES[0]?.version).toBe(pkg.version);
    expect(RELEASE_NOTES[RELEASE_NOTES.length - 1]?.version).toBe('0.1.0');
  });

  it('has non-empty bilingual highlights for every release', () => {
    for (const entry of RELEASE_NOTES) {
      expect(entry.titleZh.trim().length).toBeGreaterThan(0);
      expect(entry.titleEn.trim().length).toBeGreaterThan(0);
      expect(entry.highlightsZh.length).toBeGreaterThan(0);
      expect(entry.highlightsEn.length).toBeGreaterThan(0);
    }
  });

  it('keeps version synchronized across tauri.conf.json, Cargo.toml, sw.js, and CHANGELOG.md', () => {
    expect(tauriConf.version).toBe(pkg.version);

    const cargoVersionMatch = cargoToml.match(/^version\s*=\s*"([^"]+)"/m);
    expect(cargoVersionMatch?.[1]).toBe(pkg.version);

    expect(swJs).toContain(`'cibo-supernova-v${pkg.version}'`);
    expect(changelog).toContain(`## [${pkg.version}]`);
  });

  it('anchors all non-PWA download links to the current release tag', () => {
    const expectedPrefix = `/releases/download/v${pkg.version}/`;
    for (const locale of ['zh-TW', 'en'] as const) {
      const items = getPlatformDownloads(locale).filter((item) => item.id !== 'pwa');
      expect(items.length).toBeGreaterThanOrEqual(4);
      for (const item of items) {
        expect(item.downloadUrl).toContain(expectedPrefix);
      }
    }
  });
});
