"use client";

import { useState } from "react";
import { useMemoryController } from "@/controllers/memoryController";
import { CombinedView } from "@/views/CombinedView";
import { ComparisonView } from "@/views/ComparisonView";
import { ContiguousView } from "@/views/ContiguousView";
import { Header } from "@/views/Header";
import { PagingView } from "@/views/PagingView";
import { SegmentationView } from "@/views/SegmentationView";
import { SwappingView } from "@/views/SwappingView";
import { SystemMemoryModal } from "@/views/SystemMemoryModal";
import { TechniqueTabs } from "@/views/TechniqueTabs";

export default function HomePage() {
  const [isSystemModalOpen, setIsSystemModalOpen] = useState(false);
  const controller = useMemoryController();

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <Header onOpenSystemModal={() => setIsSystemModalOpen(true)} />

      <TechniqueTabs
        activeTab={controller.activeTab}
        onSelectTab={controller.setActiveTab}
      />

      <div>
        {controller.activeTab === "contiguous" && (
          <ContiguousView
            presetId={controller.contiguousPresetId}
            mode={controller.contiguousMode}
            algorithm={controller.contiguousAlgo}
            blocks={controller.contiguousBlocks}
            requests={controller.contiguousRequests}
            validationError={controller.contiguousValidationError}
            simulation={controller.contiguousSimulation}
            addressCheck={controller.contiguousAddressCheck}
            queryBlockId={controller.contiguousQueryBlockId}
            queryOffset={controller.contiguousQueryOffset}
            onSelectPreset={controller.loadContiguousPreset}
            onChangeMode={controller.changeContiguousMode}
            onSelectAlgorithm={controller.setContiguousAlgo}
            onAddBlock={controller.addContiguousBlock}
            onUpdateBlock={controller.updateContiguousBlock}
            onRemoveBlock={controller.removeContiguousBlock}
            onAddRequest={controller.addContiguousRequest}
            onUpdateRequest={controller.updateContiguousRequest}
            onRemoveRequest={controller.removeContiguousRequest}
            onCompact={controller.compactContiguousMemory}
            onQueryBlockChange={controller.setContiguousQueryBlockId}
            onQueryOffsetChange={controller.setContiguousQueryOffset}
          />
        )}

        {controller.activeTab === "swapping" && (
          <SwappingView
            presetId={controller.swappingPresetId}
            state={controller.swappingState}
            metrics={controller.swappingMetrics}
            pendingName={controller.pendingSwapName}
            pendingSizeGB={controller.pendingSwapSizeGB}
            onSelectPreset={controller.loadSwappingPreset}
            onTotalRamChange={controller.setSwappingTotalRam}
            onPolicyChange={controller.setSwappingPolicy}
            onPendingNameChange={controller.setPendingSwapName}
            onPendingSizeChange={controller.setPendingSwapSizeGB}
            onEnterProcess={controller.enterPendingSwapProcess}
            onSwapOut={controller.swapOutProcess}
            onSwapIn={controller.swapInProcess}
            onToggleActive={controller.toggleSwapActive}
            onRemoveProcess={controller.removeSwapProcess}
          />
        )}

        {controller.activeTab === "paging" && (
          <PagingView
            presetId={controller.pagingPresetId}
            config={controller.pagingConfig}
            validationError={controller.pagingValidationError}
            result={controller.pagingResult}
            onSelectPreset={controller.loadPagingPreset}
            onFieldChange={controller.setPagingField}
            onUpdateEntry={controller.updatePagingEntry}
            onResolvePageFault={controller.handleResolvePageFault}
          />
        )}

        {controller.activeTab === "segmentation" && (
          <SegmentationView
            presetId={controller.segmentationPresetId}
            config={controller.segmentationConfig}
            validationError={controller.segmentationValidationError}
            result={controller.segmentationResult}
            onSelectPreset={controller.loadSegmentationPreset}
            onQueryChange={controller.setSegmentationQuery}
            onAddSegment={controller.addSegment}
            onUpdateSegment={controller.updateSegment}
            onRemoveSegment={controller.removeSegment}
          />
        )}

        {controller.activeTab === "combined" && (
          <CombinedView
            presetId={controller.combinedPresetId}
            config={controller.combinedConfig}
            validationError={controller.combinedValidationError}
            result={controller.combinedResult}
            onSelectPreset={controller.loadCombinedPreset}
            onFieldChange={controller.setCombinedField}
            onUpdatePage={controller.updateCombinedPage}
            onAddPage={controller.addCombinedPageToSegment}
          />
        )}
      </div>

      <div className="mt-10">
        <ComparisonView
          comparison={controller.comparisonSummary}
          onSelectTechnique={controller.setActiveTab}
        />
      </div>

      <SystemMemoryModal
        isOpen={isSystemModalOpen}
        onClose={() => setIsSystemModalOpen(false)}
        onImportContiguous={controller.importToContiguous}
        onImportSwapping={controller.importToSwapping}
      />
    </main>
  );
}
