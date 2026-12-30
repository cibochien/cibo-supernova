import { C_ARCHITECTURE_GUIDES } from '../logic/cArchitectureGuides';
import type { TutorialLessonId } from '../logic/lessons';

interface CArchitectureCardProps {
  readonly lessonId: TutorialLessonId;
  readonly isEn: boolean;
}

export function CArchitectureCard({ lessonId, isEn }: CArchitectureCardProps) {
  const guide = C_ARCHITECTURE_GUIDES[lessonId];
  return (
    <div className="border-b border-slate-800 bg-slate-900/95 px-3.5 py-2.5 text-[11px] text-slate-200">
      <div className="font-bold text-sky-300">
        🏛 {isEn ? guide.headlineEn : guide.headlineZh}
      </div>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {guide.steps.map((step) => (
          <div
            key={step.badge}
            className="rounded-lg border border-slate-700/80 bg-slate-950/80 p-2 leading-relaxed"
          >
            <div className="flex items-center gap-1.5 font-bold text-amber-300">
              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px]">
                {step.badge}
              </span>
              <span className="truncate text-slate-100">
                {isEn ? step.titleEn : step.titleZh}
              </span>
            </div>
            <p className="mt-1 text-[10.5px] text-slate-300">
              {isEn ? step.descEn : step.descZh}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
