import { useState } from 'react';
import { usePreferences } from '../../../shell/preferences';
import { TREE_GLOSSARY, TREE_GLOSSARY_EN } from '../logic/inspector';
import type { CanvasDisplayOptions } from '../logic/types';

interface DisplayOptionsBarProps {
  readonly options: CanvasDisplayOptions;
  readonly onChange: (next: CanvasDisplayOptions) => void;
}

export function DisplayOptionsBar({ options, onChange }: DisplayOptionsBarProps) {
  const { locale } = usePreferences();
  const isEn = locale === 'en';
  const [showGlossary, setShowGlossary] = useState(false);

  const toggle = (key: keyof CanvasDisplayOptions) => {
    onChange({
      ...options,
      [key]: !options[key],
    });
  };

  return (
    <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-1.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-700">
        <span className="font-semibold text-slate-500">
          {isEn ? 'Display:' : '顯示項目：'}
        </span>

        <label className="flex cursor-pointer items-center gap-1.5 select-none">
          <input
            type="checkbox"
            checked={options.showRootBadge}
            onChange={() => toggle('showRootBadge')}
            className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
          />
          <span>{isEn ? 'Root Badge' : '根節點標示'}</span>
        </label>

        <label className="flex cursor-pointer items-center gap-1.5 select-none">
          <input
            type="checkbox"
            checked={options.showDegree}
            onChange={() => toggle('showDegree')}
            className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
          />
          <span>{isEn ? 'Degree (Deg)' : '顯示階度 (Deg)'}</span>
        </label>

        <label className="flex cursor-pointer items-center gap-1.5 select-none">
          <input
            type="checkbox"
            checked={options.showDepth}
            onChange={() => toggle('showDepth')}
            className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
          />
          <span>{isEn ? 'Level' : '顯示層數 (Level)'}</span>
        </label>

        <label className="flex cursor-pointer items-center gap-1.5 select-none">
          <input
            type="checkbox"
            checked={options.showPathHighlight}
            onChange={() => toggle('showPathHighlight')}
            className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
          />
          <span>{isEn ? 'Hover Path' : '懸停高亮路徑'}</span>
        </label>

        <label className="flex cursor-pointer items-center gap-1.5 select-none">
          <input
            type="checkbox"
            checked={options.showHoverDefinitions}
            onChange={() => toggle('showHoverDefinitions')}
            className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
          />
          <span>{isEn ? 'Hover Definitions' : '懸停顯示名詞定義'}</span>
        </label>

        <button
          type="button"
          onClick={() => setShowGlossary((prev) => !prev)}
          className="ml-auto rounded-md border border-indigo-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
        >
          {showGlossary
            ? isEn
              ? 'Hide Glossary ▲'
              : '收合名詞字典 ▲'
            : isEn
              ? 'Glossary ▼'
              : '名詞定義速查 ▼'}
        </button>
      </div>

      {showGlossary ? (
        <div className="mt-2 grid grid-cols-1 gap-1.5 border-t border-slate-200 pt-2 sm:grid-cols-2 lg:grid-cols-4">
          {(isEn ? TREE_GLOSSARY_EN : TREE_GLOSSARY).map((term) => (
            <div
              key={term.key}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5"
            >
              <div className="text-[11px] font-bold text-indigo-700">{term.title}</div>
              <div className="mt-0.5 text-[11px] leading-snug text-slate-600">
                {term.summary}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
