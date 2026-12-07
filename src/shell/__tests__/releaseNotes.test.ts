import { describe, expect, it } from 'vitest';
import pkg from '../../../package.json';
import { RELEASE_NOTES } from '../releaseNotes';

describe('releaseNotes single source of truth', () => {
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
});
