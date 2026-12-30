import type { CSSProperties } from 'react';
import { FloatingPlayPausePill } from '../../../shell/FloatingPlayPausePill';
import { PlaybackBar } from '../../../shell/PlaybackBar';
import { PlayStateOverlay } from '../../../shell/PlayStateOverlay';
import { RuleViolationBanner } from '../../../shell/RuleViolationBanner';
import { playUiClick } from '../../../shell/sound';
import { PaneToolbarSlot } from '../../../shell/workspacePane';
import { GraphCanvas } from './GraphCanvas';
import { GraphEditPanel } from './GraphEditPanel';
import { GraphSimulatePanel } from './GraphSimulatePanel';
import { GraphStructurePanel } from './GraphStructurePanel';
import { GraphToolbarHeader } from './GraphToolbarHeader';
import { useGraphController } from './useGraphController';

export function GraphVisualizerTool() {
  const ctrl = useGraphController();

  return (
    <div
      className="flex h-full flex-col overflow-hidden"
      style={{ '--anim-duration': `${ctrl.animDurationMs}ms` } as CSSProperties}
    >
      <PaneToolbarSlot>
        <GraphToolbarHeader
          isEn={ctrl.isEn}
          dict={ctrl.dict}
          activeTab={ctrl.activeTab}
          panelCollapsed={ctrl.panelCollapsed}
          nodeCount={ctrl.topology.nodes.length}
          edgeCount={ctrl.topology.edges.length}
          isPlaying={ctrl.isPlaying}
          onSelectSimulateTab={() => {
            if (ctrl.activeTab === 'simulate' && !ctrl.panelCollapsed) {
              ctrl.setPanelCollapsed(true);
            } else {
              ctrl.setActiveTab('simulate');
              ctrl.setPanelCollapsed(false);
              ctrl.setEditMode('drag');
              ctrl.setEdgeSourceNodeId(null);
            }
          }}
          onSelectEditTab={() => {
            if (ctrl.activeTab === 'edit' && !ctrl.panelCollapsed) {
              ctrl.setPanelCollapsed(true);
            } else {
              ctrl.setActiveTab('edit');
              ctrl.setPanelCollapsed(false);
              if (ctrl.isPlaying) {
                ctrl.triggerPlayOverlay('pause');
              }
              ctrl.playback.pause();
            }
          }}
          onToggleCollapse={() => ctrl.setPanelCollapsed((prev) => !prev)}
          onClearGraph={ctrl.handleClearGraph}
          onPausePlayback={() => {
            ctrl.triggerPlayOverlay('pause');
            ctrl.playback.pause();
          }}
        />

        {!ctrl.hideChrome && ctrl.activeTab === 'simulate' ? (
          <GraphSimulatePanel
            isEn={ctrl.isEn}
            dict={ctrl.dict}
            presetId={ctrl.presetId}
            algorithm={ctrl.algorithm}
            requiresStartNode={ctrl.requiresStartNode}
            effectiveStartId={ctrl.effectiveStartId}
            nodes={ctrl.topology.nodes}
            directed={ctrl.topology.directed}
            weighted={ctrl.topology.weighted}
            showGlossary={ctrl.showGlossary}
            glossaryEntry={ctrl.glossaryEntry}
            statusMessage={ctrl.statusMessage}
            notationInput={ctrl.notationInput}
            onPresetChange={ctrl.handlePresetChange}
            onAlgorithmChange={(nextAlgo) => {
              ctrl.setAlgorithm(nextAlgo);
              ctrl.stopAndResetPlayback();
            }}
            onStartNodeChange={(nextStart) => {
              ctrl.setStartNodeId(nextStart);
              ctrl.stopAndResetPlayback();
            }}
            onDirectedChange={(checked) => {
              ctrl.setTopology((prev) => ({ ...prev, directed: checked }));
              ctrl.stopAndResetPlayback();
            }}
            onWeightedChange={(checked) => {
              ctrl.setTopology((prev) => ({ ...prev, weighted: checked }));
              ctrl.stopAndResetPlayback();
            }}
            onToggleGlossary={() => ctrl.setShowGlossary((prev) => !prev)}
            onNotationChange={ctrl.setNotationInput}
            onNotationSubmit={ctrl.handleBuildFromNotation}
          />
        ) : !ctrl.hideChrome ? (
          <GraphEditPanel
            isEn={ctrl.isEn}
            dict={ctrl.dict}
            editMode={ctrl.editMode}
            newEdgeWeight={ctrl.newEdgeWeight}
            selectedNodeId={ctrl.selectedNodeId}
            statusMessage={ctrl.statusMessage}
            notationInput={ctrl.notationInput}
            onEditModeChange={(mode) => {
              ctrl.setEditMode(mode);
              ctrl.setEdgeSourceNodeId(null);
            }}
            onEdgeWeightChange={ctrl.setNewEdgeWeight}
            onDeleteSelectedNode={ctrl.handleDeleteSelectedNode}
            onNotationChange={ctrl.setNotationInput}
            onNotationSubmit={ctrl.handleBuildFromNotation}
          />
        ) : null}

        {!ctrl.hideChrome && ctrl.activeTab === 'simulate' ? (
          <PlaybackBar
            contextLabel={ctrl.glossaryEntry.title}
            isPlaying={ctrl.isPlaying}
            currentIndex={ctrl.algoResult.ok ? ctrl.clampedStepIndex : -1}
            totalSteps={ctrl.steps.length}
            canStepPrev={ctrl.algoResult.ok && ctrl.clampedStepIndex > 0}
            canStepNext={ctrl.algoResult.ok && ctrl.clampedStepIndex < ctrl.steps.length - 1}
            canReset={ctrl.algoResult.ok && (ctrl.clampedStepIndex > 0 || ctrl.isPlaying)}
            speedMs={ctrl.speedMs}
            onSpeedChange={ctrl.setSpeedMs}
            soundEnabled={ctrl.soundEnabled}
            onToggleSound={() => ctrl.setSoundEnabled((prev) => !prev)}
            soundVolume={ctrl.soundVolume}
            onSoundVolumeChange={ctrl.setSoundVolume}
            onTogglePlay={() => {
              if (ctrl.soundEnabled) playUiClick(ctrl.soundVolume);
              ctrl.handleTogglePlayWithOverlay();
            }}
            onStepPrev={() => {
              if (ctrl.soundEnabled) playUiClick(ctrl.soundVolume);
              ctrl.playback.prev();
            }}
            onStepNext={() => {
              if (ctrl.soundEnabled) playUiClick(ctrl.soundVolume);
              ctrl.playback.next();
            }}
            onReset={() => {
              if (ctrl.soundEnabled) playUiClick(ctrl.soundVolume);
              ctrl.stopAndResetPlayback();
            }}
            onSkipToEnd={() => {
              if (ctrl.soundEnabled) playUiClick(ctrl.soundVolume);
              ctrl.playback.seek(ctrl.steps.length - 1);
            }}
            extraAction={{
              label: ctrl.isEn ? 'Reset Graph' : '重設圖形',
              onClick: () => ctrl.handlePresetChange(ctrl.presetId),
            }}
          />
        ) : null}
      </PaneToolbarSlot>

      {ctrl.errorMessage ? <RuleViolationBanner message={ctrl.errorMessage} tone="error" /> : null}
      {ctrl.cycleWarningMessage ? <RuleViolationBanner message={ctrl.cycleWarningMessage} /> : null}
      {ctrl.statusMessage &&
      /(無法|不支援|已存在|cannot|already exists|self|cycle)/i.test(ctrl.statusMessage) ? (
        <RuleViolationBanner
          message={ctrl.statusMessage}
          onDismiss={() => ctrl.setStatusMessage(null)}
        />
      ) : null}
      {ctrl.activeTab === 'edit' && ctrl.edgeSourceNodeId && (
        <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-medium text-emerald-800">
          {ctrl.dict.selectEdgeTargetHint} ({ctrl.edgeSourceNodeId})
        </div>
      )}

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          <PlayStateOverlay overlay={ctrl.playOverlay} />
          <FloatingPlayPausePill
            visible={
              ctrl.steps.length > 0 &&
              (ctrl.isPlaying || ctrl.playback.stepIndex >= 0) &&
              (ctrl.hideChrome || ctrl.activeTab !== 'simulate')
            }
            cleanPreview={ctrl.cleanPreview}
            isPlaying={ctrl.isPlaying}
            currentIndex={ctrl.playback.stepIndex}
            totalSteps={ctrl.steps.length}
            soundEnabled={ctrl.soundEnabled}
            soundVolume={ctrl.soundVolume}
            onTogglePlay={() => {
              if (!ctrl.algoResult.ok || ctrl.steps.length === 0) return;
              if (ctrl.isPlaying) {
                ctrl.triggerPlayOverlay('pause');
                ctrl.playback.pause();
              } else {
                ctrl.triggerPlayOverlay('play');
                ctrl.playback.play();
              }
            }}
            onReturnToPlaybackTab={() => {
              ctrl.setActiveTab('simulate');
              ctrl.setPanelCollapsed(false);
            }}
          />
          <GraphCanvas
            graph={ctrl.renderedGraph}
            dict={ctrl.dict}
            step={ctrl.currentStep}
            startNodeId={ctrl.effectiveStartId}
            editMode={ctrl.activeTab === 'edit' ? ctrl.editMode : 'drag'}
            selectedNodeId={ctrl.selectedNodeId}
            edgeSourceNodeId={ctrl.edgeSourceNodeId}
            fitTrigger={ctrl.fitTrigger}
            onMoveNode={ctrl.handleMoveNode}
            onSelectNode={ctrl.handleSelectNode}
            onCanvasAddNode={ctrl.handleCanvasAddNode}
            onStatusMessage={ctrl.setStatusMessage}
            showZoomBar={ctrl.effectiveShowZoomBar}
            onQuickAddNeighbor={ctrl.handleQuickAddNeighbor}
            onQuickRenameNode={ctrl.handleQuickRenameNode}
            onQuickDeleteNode={ctrl.handleQuickDeleteNode}
            onConnectNodes={ctrl.handleConnectNodes}
          />
        </div>

        {!ctrl.cleanPreview ? (
          <GraphStructurePanel
            open={ctrl.drawerOpen}
            onToggleOpen={() => ctrl.setDrawerOpen((prev) => !prev)}
            nodes={ctrl.topology.nodes}
            edges={ctrl.topology.edges}
            directed={ctrl.topology.directed}
            weighted={ctrl.topology.weighted}
            steps={ctrl.steps}
            currentStepIndex={ctrl.clampedStepIndex}
            step={ctrl.currentStep}
            dict={ctrl.dict}
          />
        ) : null}
      </div>
    </div>
  );
}
