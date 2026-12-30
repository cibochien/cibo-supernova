import type { GraphDictionary } from '../logic/i18n';
import type { GraphEditMode } from './GraphCanvas';
import { GraphNotationForm } from './GraphNotationForm';

interface GraphEditPanelProps {
  readonly isEn: boolean;
  readonly dict: GraphDictionary;
  readonly editMode: GraphEditMode;
  readonly newEdgeWeight: number;
  readonly selectedNodeId: string | null;
  readonly statusMessage: string | null;
  readonly notationInput: string;
  readonly onEditModeChange: (mode: GraphEditMode) => void;
  readonly onEdgeWeightChange: (weight: number) => void;
  readonly onDeleteSelectedNode: () => void;
  readonly onNotationChange: (value: string) => void;
  readonly onNotationSubmit: () => void;
}

export function GraphEditPanel({
  isEn,
  dict,
  editMode,
  newEdgeWeight,
  selectedNodeId,
  statusMessage,
  notationInput,
  onEditModeChange,
  onEdgeWeightChange,
  onDeleteSelectedNode,
  onNotationChange,
  onNotationSubmit,
}: GraphEditPanelProps) {
  return (
    <div className="border-b border-slate-200 bg-white px-3 py-2 text-xs sm:px-4 sm:py-2.5 lg:px-5 lg:py-3 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2.5 lg:gap-4">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 lg:gap-2.5">
          {(
            [
              ['drag', dict.modeSelectDrag],
              ['add-node', dict.modeAddNode],
              ['add-edge', dict.modeAddEdge],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              data-demo-id={`graph-mode-${mode}`}
              onClick={() => onEditModeChange(mode)}
              className={`rounded-lg px-2.5 py-1.5 font-semibold transition lg:px-3 ${
                editMode === mode
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {label}
            </button>
          ))}

          {editMode === 'add-edge' && (
            <label className="ml-1 flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
              <span>{dict.edgeWeightLabel}</span>
              <input
                type="number"
                value={newEdgeWeight}
                onChange={(e) => onEdgeWeightChange(Number(e.target.value))}
                className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </label>
          )}

          <span className="ml-1 hidden text-slate-500 md:inline dark:text-slate-400">
            {dict.editModeHint}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!selectedNodeId}
            onClick={onDeleteSelectedNode}
            className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {dict.deleteSelectedNode}
          </button>
        </div>
      </div>

      {statusMessage ? (
        <p className="mt-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
          {statusMessage}
        </p>
      ) : null}

      <GraphNotationForm
        isEn={isEn}
        value={notationInput}
        onChange={onNotationChange}
        onSubmit={onNotationSubmit}
      />
    </div>
  );
}
