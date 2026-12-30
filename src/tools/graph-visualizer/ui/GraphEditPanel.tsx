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
    <div className="border-b border-slate-200 bg-white px-5 py-3 text-xs">
      <h2 className="mb-2 text-base font-bold text-slate-900">{dict.toolName}</h2>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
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
              onClick={() => onEditModeChange(mode)}
              className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
                editMode === mode
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}

          {editMode === 'add-edge' && (
            <label className="ml-1 flex items-center gap-1.5 text-slate-700">
              <span>{dict.edgeWeightLabel}</span>
              <input
                type="number"
                value={newEdgeWeight}
                onChange={(e) => onEdgeWeightChange(Number(e.target.value))}
                className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
              />
            </label>
          )}

          <span className="ml-1 text-slate-500">{dict.editModeHint}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!selectedNodeId}
            onClick={onDeleteSelectedNode}
            className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {dict.deleteSelectedNode}
          </button>
        </div>
      </div>

      {statusMessage ? <p className="mt-2 text-xs font-medium text-indigo-700">{statusMessage}</p> : null}

      <GraphNotationForm
        isEn={isEn}
        value={notationInput}
        onChange={onNotationChange}
        onSubmit={onNotationSubmit}
      />
    </div>
  );
}
