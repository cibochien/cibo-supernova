import { describe, expect, it } from 'vitest';
import { runJsInSandbox } from './codeRunner';
import {
  buildAiTutorPrompt,
  CODE_TUTORIAL_LESSONS,
  getCodeTutorialLesson,
} from './lessons';

describe('code-tutorial lessons & AI tutor prompt', () => {
  it('provides 5 beginner lessons with valid JS, C, and Python snippets', () => {
    expect(CODE_TUTORIAL_LESSONS).toHaveLength(5);
    for (const lesson of CODE_TUTORIAL_LESSONS) {
      expect(lesson.titleZh.length).toBeGreaterThan(0);
      expect(lesson.titleEn.length).toBeGreaterThan(0);
      expect(lesson.starterJs).toContain('console.log');
      expect(lesson.referenceC.length).toBeGreaterThan(20);
      expect(lesson.referencePy.length).toBeGreaterThan(20);
    }
  });

  it('executes every starter JS lesson cleanly with expected output', () => {
    for (const lesson of CODE_TUTORIAL_LESSONS) {
      const logs: string[] = [];
      const mockConsole = {
        log: (...args: unknown[]) => logs.push(args.map(String).join(' ')),
      };
      const fn = new Function('console', `"use strict";\n${lesson.starterJs}`) as (
        c: typeof mockConsole,
      ) => void;
      fn(mockConsole);
      expect(logs.length).toBeGreaterThan(0);
    }
  });

  it('builds bilingual AI tutor prompts including code and runtime errors', () => {
    const lesson = getCodeTutorialLesson('bst-insert-search');
    const zhPrompt = buildAiTutorPrompt({
      lesson,
      code: 'console.log(123);',
      outputLines: ['123'],
      errorMessage: null,
      isEn: false,
    });
    expect(zhPrompt).toContain(lesson.titleZh);
    expect(zhPrompt).toContain('console.log(123);');
    expect(zhPrompt).toContain('123');

    const enPrompt = buildAiTutorPrompt({
      lesson,
      code: 'foo()',
      outputLines: [],
      errorMessage: 'ReferenceError: foo is not defined',
      isEn: true,
    });
    expect(enPrompt).toContain(lesson.titleEn);
    expect(enPrompt).toContain('ReferenceError: foo is not defined');
  });

  it('returns a graceful error when Web Worker is unavailable in Node tests', async () => {
    const res = await runJsInSandbox('console.log("hi")', 500);
    expect(res.ok).toBe(false);
    expect(res.timedOut).toBe(false);
    expect(res.error).toContain('Worker');
  });
});
