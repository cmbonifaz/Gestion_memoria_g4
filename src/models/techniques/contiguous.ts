import {
  AllocationAlgorithm,
  AllocationDecision,
  ContiguousAddressCheck,
  ContiguousAlgorithmResult,
  ContiguousMetrics,
  ContiguousMode,
  ContiguousRequest,
  ContiguousSimulationResult,
  MemoryBlock,
} from "@/models/types";

const ALGORITHM_NAMES: Record<AllocationAlgorithm, string> = {
  "first-fit": "First Fit (Primer Ajuste)",
  "best-fit": "Best Fit (Mejor Ajuste)",
  "worst-fit": "Worst Fit (Peor Ajuste)",
};

export function recalculateStartAddresses(blocks: MemoryBlock[]): MemoryBlock[] {
  let cursor = 0;
  return blocks.map((block) => {
    const next: MemoryBlock = {
      ...block,
      startAddr: cursor,
    };
    cursor += block.sizeMB;
    return next;
  });
}

function selectCandidateIndex(
  blocks: MemoryBlock[],
  requiredMB: number,
  algorithm: AllocationAlgorithm
): number {
  const candidates: { index: number; sizeMB: number }[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type === "free" && b.sizeMB >= requiredMB) {
      candidates.push({ index: i, sizeMB: b.sizeMB });
    }
  }

  if (candidates.length === 0) return -1;

  if (algorithm === "first-fit") {
    return candidates[0].index;
  }

  if (algorithm === "best-fit") {
    let best = candidates[0];
    for (const c of candidates) {
      if (c.sizeMB < best.sizeMB) {
        best = c;
      }
    }
    return best.index;
  }

  // worst-fit
  let worst = candidates[0];
  for (const c of candidates) {
    if (c.sizeMB > worst.sizeMB) {
      worst = c;
    }
  }
  return worst.index;
}

function computeContiguousMetrics(
  blocks: MemoryBlock[],
  decisions: AllocationDecision[],
  mode: ContiguousMode
): ContiguousMetrics {
  const totalRamMB = blocks.reduce((acc, b) => acc + b.sizeMB, 0);
  const osMB = blocks
    .filter((b) => b.type === "os")
    .reduce((acc, b) => acc + b.sizeMB, 0);
  const internalFragmentationMB = blocks.reduce(
    (acc, b) => acc + (b.internalWasteMB ?? 0),
    0
  );
  const processBlocks = blocks.filter((b) => b.type === "process");
  const processEffectiveMB = processBlocks.reduce(
    (acc, b) => acc + (b.sizeMB - (b.internalWasteMB ?? 0)),
    0
  );
  const freeBlocks = blocks.filter((b) => b.type === "free");
  const freeMB = freeBlocks.reduce((acc, b) => acc + b.sizeMB, 0);
  const usedMB = osMB + processEffectiveMB;
  const freeHoleCount = freeBlocks.length;
  const largestFreeBlockMB =
    freeBlocks.length > 0 ? Math.max(...freeBlocks.map((b) => b.sizeMB)) : 0;

  const failedWithEnoughTotalFree = decisions.some(
    (d) => !d.allocated && freeMB >= d.requestedMB
  );

  // En asignación contigua variable hay fragmentación externa cuando existen
  // múltiples huecos separados o cuando una solicitud falla pese a tener freeMB suficiente.
  const externalFragmentationMB =
    mode === "variable" && (freeHoleCount > 1 || failedWithEnoughTotalFree)
      ? freeMB
      : 0;

  const allocatedCount = decisions.filter((d) => d.allocated).length;
  const failedCount = decisions.length - allocatedCount;

  return {
    totalRamMB,
    usedMB,
    osMB,
    processUsedMB: processEffectiveMB,
    freeMB,
    internalFragmentationMB,
    externalFragmentationMB,
    freeHoleCount,
    largestFreeBlockMB,
    utilizationPct: totalRamMB > 0 ? (usedMB / totalRamMB) * 100 : 0,
    allocatedCount,
    failedCount,
  };
}

export function runContiguousAlgorithm(
  initialBlocks: MemoryBlock[],
  requests: ContiguousRequest[],
  mode: ContiguousMode,
  algorithm: AllocationAlgorithm
): ContiguousAlgorithmResult {
  let workingBlocks: MemoryBlock[] = initialBlocks.map((b) => ({
    ...b,
    partitionSizeMB:
      mode === "fixed" ? (b.partitionSizeMB ?? b.sizeMB) : undefined,
    internalWasteMB: b.internalWasteMB ?? 0,
  }));

  const decisions: AllocationDecision[] = [];

  for (const req of requests) {
    const candidateIdx = selectCandidateIndex(
      workingBlocks,
      req.sizeMB,
      algorithm
    );

    if (candidateIdx === -1) {
      const totalFreeNow = workingBlocks
        .filter((b) => b.type === "free")
        .reduce((sum, b) => sum + b.sizeMB, 0);

      decisions.push({
        requestId: req.id,
        requestName: req.name,
        requestedMB: req.sizeMB,
        allocated: false,
        chosenBlockId: null,
        chosenBlockLabel: null,
        chosenBlockSizeMB: null,
        remainingMB: null,
        internalWasteMB: 0,
        startAddr: null,
        reason:
          totalFreeNow >= req.sizeMB
            ? `Fragmentación externa: hay ${totalFreeNow} MB libres totales pero dispersos (ningún hueco continuo >= ${req.sizeMB} MB).`
            : `Memoria insuficiente: solo hay ${totalFreeNow} MB libres disponibles.`,
      });
      continue;
    }

    const target = workingBlocks[candidateIdx];

    if (mode === "fixed") {
      const partSize = target.partitionSizeMB ?? target.sizeMB;
      const waste = partSize - req.sizeMB;
      const updatedBlock: MemoryBlock = {
        ...target,
        id: `${target.id}-${req.id}`,
        label: req.name,
        type: "process",
        sizeMB: partSize,
        partitionSizeMB: partSize,
        internalWasteMB: waste,
        colorIndex: req.colorIndex,
      };

      workingBlocks = [
        ...workingBlocks.slice(0, candidateIdx),
        updatedBlock,
        ...workingBlocks.slice(candidateIdx + 1),
      ];

      decisions.push({
        requestId: req.id,
        requestName: req.name,
        requestedMB: req.sizeMB,
        allocated: true,
        chosenBlockId: target.id,
        chosenBlockLabel: target.label,
        chosenBlockSizeMB: partSize,
        remainingMB: 0,
        internalWasteMB: waste,
        startAddr: target.startAddr,
        reason: `Asignado en partición fija de ${partSize} MB (desperdicio interno: ${waste} MB).`,
      });
    } else {
      const remaining = target.sizeMB - req.sizeMB;
      const newProcessBlock: MemoryBlock = {
        id: `alloc-${req.id}`,
        label: req.name,
        type: "process",
        sizeMB: req.sizeMB,
        internalWasteMB: 0,
        startAddr: target.startAddr,
        colorIndex: req.colorIndex,
      };

      const replacement: MemoryBlock[] = [newProcessBlock];
      if (remaining > 0) {
        replacement.push({
          id: `${target.id}-rem-${req.id}`,
          label: "Espacio libre",
          type: "free",
          sizeMB: remaining,
          internalWasteMB: 0,
          startAddr: target.startAddr + req.sizeMB,
          colorIndex: null,
        });
      }

      workingBlocks = [
        ...workingBlocks.slice(0, candidateIdx),
        ...replacement,
        ...workingBlocks.slice(candidateIdx + 1),
      ];

      decisions.push({
        requestId: req.id,
        requestName: req.name,
        requestedMB: req.sizeMB,
        allocated: true,
        chosenBlockId: target.id,
        chosenBlockLabel: target.label,
        chosenBlockSizeMB: target.sizeMB,
        remainingMB: remaining,
        internalWasteMB: 0,
        startAddr: target.startAddr,
        reason: `Bloque elegido de ${target.sizeMB} MB → restante libre de ${remaining} MB.`,
      });
    }

    workingBlocks = recalculateStartAddresses(workingBlocks);
  }

  workingBlocks = recalculateStartAddresses(workingBlocks);

  return {
    algorithm,
    algorithmName: ALGORITHM_NAMES[algorithm],
    mode,
    blocks: workingBlocks,
    decisions,
    metrics: computeContiguousMetrics(workingBlocks, decisions, mode),
  };
}

export function runAllContiguousAlgorithms(
  initialBlocks: MemoryBlock[],
  requests: ContiguousRequest[],
  mode: ContiguousMode,
  selectedAlgorithm: AllocationAlgorithm
): ContiguousSimulationResult {
  const firstFit = runContiguousAlgorithm(
    initialBlocks,
    requests,
    mode,
    "first-fit"
  );
  const bestFit = runContiguousAlgorithm(
    initialBlocks,
    requests,
    mode,
    "best-fit"
  );
  const worstFit = runContiguousAlgorithm(
    initialBlocks,
    requests,
    mode,
    "worst-fit"
  );

  const comparison: Record<AllocationAlgorithm, ContiguousAlgorithmResult> = {
    "first-fit": firstFit,
    "best-fit": bestFit,
    "worst-fit": worstFit,
  };

  return {
    selected: comparison[selectedAlgorithm],
    comparison,
    orderedComparison: [firstFit, bestFit, worstFit],
  };
}

export function compactContiguousBlocks(blocks: MemoryBlock[]): MemoryBlock[] {
  const occupied = blocks.filter((b) => b.type !== "free");
  const totalFreeMB = blocks
    .filter((b) => b.type === "free")
    .reduce((acc, b) => acc + b.sizeMB, 0);

  const compacted: MemoryBlock[] = [...occupied];
  if (totalFreeMB > 0) {
    compacted.push({
      id: `free-compacted-${Date.now()}`,
      label: "Espacio libre compactado",
      type: "free",
      sizeMB: totalFreeMB,
      internalWasteMB: 0,
      startAddr: 0,
      colorIndex: null,
    });
  }

  return recalculateStartAddresses(compacted);
}

export function translateContiguousAddress(
  blocks: MemoryBlock[],
  blockId: string,
  offsetMB: number
): ContiguousAddressCheck {
  const block = blocks.find((b) => b.id === blockId);
  if (!block) {
    return {
      valid: false,
      blockLabel: null,
      baseMB: null,
      offsetMB,
      limitMB: null,
      physicalAddressMB: null,
      message: "Selecciona un bloque asignado para traducir su dirección.",
    };
  }

  const effectiveLimit = block.sizeMB - (block.internalWasteMB ?? 0);
  if (!Number.isFinite(offsetMB) || offsetMB < 0) {
    return {
      valid: false,
      blockLabel: block.label,
      baseMB: block.startAddr,
      offsetMB,
      limitMB: effectiveLimit,
      physicalAddressMB: null,
      message: "El desplazamiento debe ser mayor o igual a 0 MB.",
    };
  }

  if (offsetMB >= effectiveLimit) {
    return {
      valid: false,
      blockLabel: block.label,
      baseMB: block.startAddr,
      offsetMB,
      limitMB: effectiveLimit,
      physicalAddressMB: null,
      message: `Fallo de protección: desplazamiento (${offsetMB} MB) >= límite del bloque (${effectiveLimit} MB).`,
    };
  }

  const physical = block.startAddr + offsetMB;
  return {
    valid: true,
    blockLabel: block.label,
    baseMB: block.startAddr,
    offsetMB,
    limitMB: effectiveLimit,
    physicalAddressMB: physical,
    message: `DF = Base (${block.startAddr}) + Desplazamiento (${offsetMB}) = ${physical} MB`,
  };
}
