"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { PROCESS_COLORS } from "@/models/colors";
import {
  COMBINED_PRESETS,
  CONTIGUOUS_PRESETS,
  KEY_FORMULAS,
  PAGING_PRESETS,
  SEGMENTATION_PRESETS,
  SWAPPING_PRESETS,
} from "@/models/presets";
import {
  compactContiguousBlocks,
  recalculateStartAddresses,
  runAllContiguousAlgorithms,
  translateContiguousAddress,
} from "@/models/techniques/contiguous";
import { translateCombined } from "@/models/techniques/combined";
import {
  resolvePageFault,
  translatePaging,
} from "@/models/techniques/paging";
import { translateSegmentation } from "@/models/techniques/segmentation";
import {
  computeSwappingMetrics,
  loadOrSwapInProcess,
  manualSwapOut,
  toggleProcessActive,
} from "@/models/techniques/swapping";
import {
  AllocationAlgorithm,
  CombinedConfig,
  CombinedTranslationResult,
  ContiguousMode,
  ContiguousRequest,
  ContiguousSimulationResult,
  MemoryBlock,
  MemoryComparisonSummary,
  PagingConfig,
  PagingTranslationResult,
  SegmentEntry,
  SegmentPermission,
  SegmentationConfig,
  SegmentationTranslationResult,
  SwapPolicy,
  SwapProcess,
  SwappingState,
  TechniqueId,
} from "@/models/types";

function cloneContiguousPreset(presetId: string) {
  const found =
    CONTIGUOUS_PRESETS.find((p) => p.id === presetId) ?? CONTIGUOUS_PRESETS[0];
  return {
    id: found.id,
    mode: found.mode,
    algorithm: found.algorithm,
    blocks: found.blocks.map((b) => ({ ...b })),
    requests: found.requests.map((r) => ({ ...r })),
  };
}

function buildSwappingStateFromPreset(presetId: string): {
  state: SwappingState;
  incomingName: string;
  incomingSizeGB: number;
  presetId: string;
} {
  const found =
    SWAPPING_PRESETS.find((p) => p.id === presetId) ?? SWAPPING_PRESETS[0];
  return {
    presetId: found.id,
    incomingName: found.suggestedIncomingName,
    incomingSizeGB: found.suggestedIncomingSizeGB,
    state: {
      totalRamGB: found.totalRamGB,
      policy: found.policy,
      processes: found.processes.map((p) => ({ ...p })),
      events: [],
      nextOrder: found.processes.length + 1,
      swapOutCount: 0,
      swapInCount: 0,
      totalTransferredGB: 0,
    },
  };
}

function clonePagingPreset(presetId: string): {
  id: string;
  config: PagingConfig;
} {
  const found =
    PAGING_PRESETS.find((p) => p.id === presetId) ?? PAGING_PRESETS[0];
  return {
    id: found.id,
    config: {
      ...found.config,
      pageTable: found.config.pageTable.map((e) => ({ ...e })),
    },
  };
}

function cloneSegmentationPreset(presetId: string): {
  id: string;
  config: SegmentationConfig;
} {
  const found =
    SEGMENTATION_PRESETS.find((p) => p.id === presetId) ??
    SEGMENTATION_PRESETS[0];
  return {
    id: found.id,
    config: {
      ...found.config,
      segments: found.config.segments.map((s) => ({ ...s })),
    },
  };
}

function cloneCombinedPreset(presetId: string): {
  id: string;
  config: CombinedConfig;
} {
  const found =
    COMBINED_PRESETS.find((p) => p.id === presetId) ?? COMBINED_PRESETS[0];
  return {
    id: found.id,
    config: {
      ...found.config,
      segments: found.config.segments.map((seg) => ({
        ...seg,
        pages: seg.pages.map((p) => ({ ...p })),
      })),
    },
  };
}

function validateContiguousInputs(
  blocks: MemoryBlock[],
  requests: ContiguousRequest[]
): string | null {
  if (blocks.length === 0) {
    return "Agrega al menos un bloque o partición de memoria.";
  }
  for (const b of blocks) {
    if (!Number.isInteger(b.sizeMB) || b.sizeMB < 1) {
      return `El tamaño de "${b.label || b.id}" debe ser un entero mayor o igual a 1 MB.`;
    }
  }
  for (const r of requests) {
    if (!Number.isInteger(r.sizeMB) || r.sizeMB < 1) {
      return `El tamaño solicitado por "${r.name || r.id}" debe ser un entero mayor o igual a 1 MB.`;
    }
  }
  return null;
}

function validatePagingInputs(config: PagingConfig): string | null {
  if (!Number.isInteger(config.pageSize) || config.pageSize < 1) {
    return "El tamaño de página debe ser un entero mayor o igual a 1 byte.";
  }
  if (!Number.isInteger(config.totalFrames) || config.totalFrames < 1) {
    return "La cantidad de marcos físicos debe ser un entero mayor o igual a 1.";
  }
  if (
    !Number.isInteger(config.processSizeBytes) ||
    config.processSizeBytes < 1
  ) {
    return "El tamaño del proceso debe ser un entero mayor o igual a 1 byte.";
  }
  if (!Number.isInteger(config.virtualAddress) || config.virtualAddress < 0) {
    return "La dirección virtual debe ser un entero mayor o igual a 0.";
  }
  for (const entry of config.pageTable) {
    if (entry.present) {
      if (
        entry.frameNumber === null ||
        !Number.isInteger(entry.frameNumber) ||
        entry.frameNumber < 0 ||
        entry.frameNumber >= config.totalFrames
      ) {
        return `El marco asignado a la página ${entry.pageNumber} debe estar entre 0 y ${config.totalFrames - 1}.`;
      }
    }
  }
  return null;
}

function validateSegmentationInputs(config: SegmentationConfig): string | null {
  if (config.segments.length === 0) {
    return "Debe haber al menos un segmento en la tabla.";
  }
  const seen = new Set<number>();
  for (const seg of config.segments) {
    if (seen.has(seg.id)) {
      return `El identificador de segmento ${seg.id} está duplicado.`;
    }
    seen.add(seg.id);
    if (!Number.isInteger(seg.base) || seg.base < 0) {
      return `La base del segmento ${seg.id} debe ser un entero mayor o igual a 0.`;
    }
    if (!Number.isInteger(seg.limit) || seg.limit < 1) {
      return `El límite del segmento ${seg.id} debe ser un entero mayor o igual a 1.`;
    }
  }
  if (!Number.isInteger(config.queryOffset) || config.queryOffset < 0) {
    return "El desplazamiento debe ser un entero mayor o igual a 0.";
  }
  return null;
}

function validateCombinedInputs(config: CombinedConfig): string | null {
  if (!Number.isInteger(config.pageSize) || config.pageSize < 1) {
    return "El tamaño de página debe ser un entero mayor o igual a 1 byte.";
  }
  if (!Number.isInteger(config.totalFrames) || config.totalFrames < 1) {
    return "La cantidad de marcos debe ser un entero mayor o igual a 1.";
  }
  if (config.segments.length === 0) {
    return "Debe existir al menos un segmento.";
  }
  for (const seg of config.segments) {
    for (const p of seg.pages) {
      if (p.present) {
        if (
          p.frameNumber === null ||
          !Number.isInteger(p.frameNumber) ||
          p.frameNumber < 0 ||
          p.frameNumber >= config.totalFrames
        ) {
          return `Segmento ${seg.id}, página ${p.pageNumber}: el marco debe estar entre 0 y ${config.totalFrames - 1}.`;
        }
      }
    }
  }
  if (!Number.isInteger(config.queryOffset) || config.queryOffset < 0) {
    return "El desplazamiento (d) debe ser un entero mayor o igual a 0.";
  }
  return null;
}

export function useMemoryController() {
  const [activeTab, setActiveTab] = useState<TechniqueId>("contiguous");

  /* ---------------------------------------------------------
   * CONTIGUA
   * --------------------------------------------------------- */
  const initialContiguous = cloneContiguousPreset(CONTIGUOUS_PRESETS[0].id);
  const [contiguousPresetId, setContiguousPresetId] = useState(
    initialContiguous.id
  );
  const [contiguousMode, setContiguousMode] = useState<ContiguousMode>(
    initialContiguous.mode
  );
  const [contiguousAlgo, setContiguousAlgo] = useState<AllocationAlgorithm>(
    initialContiguous.algorithm
  );
  const [contiguousBlocks, setContiguousBlocks] = useState<MemoryBlock[]>(
    initialContiguous.blocks
  );
  const [contiguousRequests, setContiguousRequests] = useState<
    ContiguousRequest[]
  >(initialContiguous.requests);
  const [contiguousQueryBlockId, setContiguousQueryBlockId] =
    useState<string>("");
  const [contiguousQueryOffset, setContiguousQueryOffset] = useState<number>(10);

  const lastValidContiguousRef = useRef<ContiguousSimulationResult>(
    runAllContiguousAlgorithms(
      initialContiguous.blocks,
      initialContiguous.requests,
      initialContiguous.mode,
      initialContiguous.algorithm
    )
  );

  const contiguousValidationError = useMemo(
    () => validateContiguousInputs(contiguousBlocks, contiguousRequests),
    [contiguousBlocks, contiguousRequests]
  );

  const contiguousSimulation = useMemo(() => {
    if (contiguousValidationError) {
      return lastValidContiguousRef.current;
    }
    const next = runAllContiguousAlgorithms(
      contiguousBlocks,
      contiguousRequests,
      contiguousMode,
      contiguousAlgo
    );
    lastValidContiguousRef.current = next;
    return next;
  }, [
    contiguousBlocks,
    contiguousRequests,
    contiguousMode,
    contiguousAlgo,
    contiguousValidationError,
  ]);

  const contiguousAddressCheck = useMemo(() => {
    const occupied = contiguousSimulation.selected.blocks.filter(
      (b) => b.type === "process" || b.type === "os"
    );
    const chosenId =
      occupied.find((b) => b.id === contiguousQueryBlockId)?.id ??
      occupied[0]?.id ??
      "";
    return translateContiguousAddress(
      contiguousSimulation.selected.blocks,
      chosenId,
      contiguousQueryOffset
    );
  }, [
    contiguousSimulation.selected.blocks,
    contiguousQueryBlockId,
    contiguousQueryOffset,
  ]);

  const loadContiguousPreset = useCallback((presetId: string) => {
    const next = cloneContiguousPreset(presetId);
    setContiguousPresetId(next.id);
    setContiguousMode(next.mode);
    setContiguousAlgo(next.algorithm);
    setContiguousBlocks(next.blocks);
    setContiguousRequests(next.requests);
    setContiguousQueryBlockId("");
  }, []);

  const changeContiguousMode = useCallback((mode: ContiguousMode) => {
    setContiguousMode(mode);
    setContiguousBlocks((prev) =>
      recalculateStartAddresses(
        prev.map((b) => ({
          ...b,
          partitionSizeMB:
            mode === "fixed" ? (b.partitionSizeMB ?? b.sizeMB) : undefined,
          internalWasteMB: mode === "fixed" ? (b.internalWasteMB ?? 0) : 0,
        }))
      )
    );
  }, []);

  const addContiguousBlock = useCallback((type: "free" | "process") => {
    setContiguousBlocks((prev) => {
      const nextIndex = prev.length + 1;
      const newBlock: MemoryBlock = {
        id: `blk-${Date.now()}-${nextIndex}`,
        label: type === "free" ? `Hueco ${nextIndex}` : `Proc-${nextIndex}`,
        type,
        sizeMB: 50,
        partitionSizeMB: 50,
        internalWasteMB: 0,
        startAddr: 0,
        colorIndex: type === "free" ? null : nextIndex % PROCESS_COLORS.length,
      };
      return recalculateStartAddresses([...prev, newBlock]);
    });
  }, []);

  const updateContiguousBlock = useCallback(
    (index: number, patch: Partial<MemoryBlock>) => {
      setContiguousBlocks((prev) =>
        recalculateStartAddresses(
          prev.map((b, idx) =>
            idx === index
              ? {
                  ...b,
                  ...patch,
                  partitionSizeMB:
                    patch.sizeMB !== undefined ? patch.sizeMB : b.partitionSizeMB,
                }
              : b
          )
        )
      );
    },
    []
  );

  const removeContiguousBlock = useCallback((index: number) => {
    setContiguousBlocks((prev) => {
      if (prev.length <= 1) return prev;
      return recalculateStartAddresses(prev.filter((_, idx) => idx !== index));
    });
  }, []);

  const addContiguousRequest = useCallback(() => {
    setContiguousRequests((prev) => {
      const n = prev.length + 1;
      return [
        ...prev,
        {
          id: `req-${Date.now()}-${n}`,
          name: `Proceso ${String.fromCharCode(64 + ((n % 26) || 1))}${n > 26 ? n : ""}`,
          sizeMB: 40,
          colorIndex: (n - 1) % PROCESS_COLORS.length,
        },
      ];
    });
  }, []);

  const updateContiguousRequest = useCallback(
    (index: number, patch: Partial<ContiguousRequest>) => {
      setContiguousRequests((prev) =>
        prev.map((r, idx) => (idx === index ? { ...r, ...patch } : r))
      );
    },
    []
  );

  const removeContiguousRequest = useCallback((index: number) => {
    setContiguousRequests((prev) => prev.filter((_, idx) => idx !== index));
  }, []);

  const compactContiguousMemory = useCallback(() => {
    setContiguousBlocks((prev) => compactContiguousBlocks(prev));
  }, []);

  const importToContiguous = useCallback((reqs: ContiguousRequest[]) => {
    if (reqs.length === 0) return;
    setContiguousPresetId("custom-os");
    setContiguousMode("variable");
    setContiguousBlocks(
      recalculateStartAddresses([
        { id: "os-base", label: "SO", type: "os", sizeMB: 64, startAddr: 0, colorIndex: null },
        { id: "free-1", label: "Hueco 1", type: "free", sizeMB: 256, startAddr: 64, colorIndex: null },
        { id: "occ-sys", label: "Servicio SO", type: "process", sizeMB: 48, startAddr: 320, colorIndex: 4 },
        { id: "free-2", label: "Hueco 2", type: "free", sizeMB: 512, startAddr: 368, colorIndex: null },
      ])
    );
    setContiguousRequests(reqs);
    setActiveTab("contiguous");
  }, []);

  /* ---------------------------------------------------------
   * SWAPPING
   * --------------------------------------------------------- */
  const initialSwapping = buildSwappingStateFromPreset(SWAPPING_PRESETS[0].id);
  const [swappingPresetId, setSwappingPresetId] = useState(
    initialSwapping.presetId
  );
  const [swappingState, setSwappingState] = useState<SwappingState>(
    initialSwapping.state
  );
  const [pendingSwapName, setPendingSwapName] = useState(
    initialSwapping.incomingName
  );
  const [pendingSwapSizeGB, setPendingSwapSizeGB] = useState(
    initialSwapping.incomingSizeGB
  );

  const swappingMetrics = useMemo(
    () => computeSwappingMetrics(swappingState),
    [swappingState]
  );

  const loadSwappingPreset = useCallback((presetId: string) => {
    const next = buildSwappingStateFromPreset(presetId);
    setSwappingPresetId(next.presetId);
    setSwappingState(next.state);
    setPendingSwapName(next.incomingName);
    setPendingSwapSizeGB(next.incomingSizeGB);
  }, []);

  const setSwappingTotalRam = useCallback((ramGB: number) => {
    if (!Number.isFinite(ramGB) || ramGB < 1) return;
    setSwappingState((prev) => ({ ...prev, totalRamGB: ramGB }));
  }, []);

  const setSwappingPolicy = useCallback((policy: SwapPolicy) => {
    setSwappingState((prev) => ({ ...prev, policy }));
  }, []);

  const enterPendingSwapProcess = useCallback(() => {
    const cleanName =
      pendingSwapName.trim() || `Proceso ${swappingState.nextOrder}`;
    const size =
      Number.isFinite(pendingSwapSizeGB) && pendingSwapSizeGB > 0
        ? pendingSwapSizeGB
        : 1;

    setSwappingState((prev) =>
      loadOrSwapInProcess(prev, {
        name: cleanName,
        sizeGB: size,
        colorIndex: (prev.processes.length + 1) % PROCESS_COLORS.length,
      })
    );
    setPendingSwapName(
      `Proceso ${String.fromCharCode(68 + swappingState.processes.length)}`
    );
  }, [
    pendingSwapName,
    pendingSwapSizeGB,
    swappingState.nextOrder,
    swappingState.processes.length,
  ]);

  const swapInProcess = useCallback((processId: string) => {
    setSwappingState((prev) => {
      const target = prev.processes.find((p) => p.id === processId);
      if (!target) return prev;
      return loadOrSwapInProcess(prev, {
        existingId: target.id,
        name: target.name,
        sizeGB: target.sizeGB,
        colorIndex: target.colorIndex,
      });
    });
  }, []);

  const swapOutProcess = useCallback((processId: string) => {
    setSwappingState((prev) => manualSwapOut(prev, processId));
  }, []);

  const toggleSwapActive = useCallback((processId: string) => {
    setSwappingState((prev) => toggleProcessActive(prev, processId));
  }, []);

  const removeSwapProcess = useCallback((processId: string) => {
    setSwappingState((prev) => ({
      ...prev,
      processes: prev.processes.filter((p) => p.id !== processId),
    }));
  }, []);

  const importToSwapping = useCallback((procs: SwapProcess[]) => {
    if (procs.length === 0) return;
    setSwappingPresetId("custom-os");
    let state: SwappingState = {
      totalRamGB: 8,
      policy: "inactive-lru",
      processes: [],
      events: [],
      nextOrder: 1,
      swapOutCount: 0,
      swapInCount: 0,
      totalTransferredGB: 0,
    };

    for (const p of procs) {
      state = loadOrSwapInProcess(state, {
        name: p.name,
        sizeGB: p.sizeGB,
        colorIndex: p.colorIndex,
      });
    }
    setSwappingState(state);
    setActiveTab("swapping");
  }, []);

  /* ---------------------------------------------------------
   * PAGINACIÓN
   * --------------------------------------------------------- */
  const initialPaging = clonePagingPreset(PAGING_PRESETS[0].id);
  const [pagingPresetId, setPagingPresetId] = useState(initialPaging.id);
  const [pagingConfig, setPagingConfig] = useState<PagingConfig>(
    initialPaging.config
  );
  const lastValidPagingRef = useRef<PagingTranslationResult>(
    translatePaging(initialPaging.config)
  );

  const pagingValidationError = useMemo(
    () => validatePagingInputs(pagingConfig),
    [pagingConfig]
  );

  const pagingResult = useMemo(() => {
    if (pagingValidationError) {
      return lastValidPagingRef.current;
    }
    const next = translatePaging(pagingConfig);
    lastValidPagingRef.current = next;
    return next;
  }, [pagingConfig, pagingValidationError]);

  const loadPagingPreset = useCallback((presetId: string) => {
    const next = clonePagingPreset(presetId);
    setPagingPresetId(next.id);
    setPagingConfig(next.config);
  }, []);

  const setPagingField = useCallback(
    (
      field: "pageSize" | "totalFrames" | "processSizeBytes" | "virtualAddress",
      value: number
    ) => {
      setPagingConfig((prev) => {
        if (
          field === "processSizeBytes" &&
          Number.isInteger(value) &&
          value >= 1
        ) {
          const safePageSize =
            Number.isInteger(prev.pageSize) && prev.pageSize > 0
              ? prev.pageSize
              : 1024;
          const neededPages = Math.min(
            12,
            Math.max(1, Math.ceil(value / safePageSize))
          );
          const nextTable = Array.from({ length: neededPages }, (_, idx) => {
            const existing = prev.pageTable[idx];
            if (existing) return existing;
            return {
              pageNumber: idx,
              frameNumber: idx % Math.max(1, prev.totalFrames),
              present: true,
            };
          });
          return { ...prev, processSizeBytes: value, pageTable: nextTable };
        }
        return { ...prev, [field]: value };
      });
    },
    []
  );

  const updatePagingEntry = useCallback(
    (
      pageNumber: number,
      patch: { frameNumber?: number | null; present?: boolean }
    ) => {
      setPagingConfig((prev) => ({
        ...prev,
        pageTable: prev.pageTable.map((entry) =>
          entry.pageNumber === pageNumber ? { ...entry, ...patch } : entry
        ),
      }));
    },
    []
  );

  const handleResolvePageFault = useCallback((pageNumber: number) => {
    setPagingConfig((prev) => resolvePageFault(prev, pageNumber));
  }, []);

  /* ---------------------------------------------------------
   * SEGMENTACIÓN
   * --------------------------------------------------------- */
  const initialSeg = cloneSegmentationPreset(SEGMENTATION_PRESETS[0].id);
  const [segmentationPresetId, setSegmentationPresetId] = useState(
    initialSeg.id
  );
  const [segmentationConfig, setSegmentationConfig] =
    useState<SegmentationConfig>(initialSeg.config);
  const lastValidSegRef = useRef<SegmentationTranslationResult>(
    translateSegmentation(initialSeg.config)
  );

  const segmentationValidationError = useMemo(
    () => validateSegmentationInputs(segmentationConfig),
    [segmentationConfig]
  );

  const segmentationResult = useMemo(() => {
    if (segmentationValidationError) {
      return lastValidSegRef.current;
    }
    const next = translateSegmentation(segmentationConfig);
    lastValidSegRef.current = next;
    return next;
  }, [segmentationConfig, segmentationValidationError]);

  const loadSegmentationPreset = useCallback((presetId: string) => {
    const next = cloneSegmentationPreset(presetId);
    setSegmentationPresetId(next.id);
    setSegmentationConfig(next.config);
  }, []);

  const setSegmentationQuery = useCallback(
    (field: "querySegmentId" | "queryOffset", value: number) => {
      setSegmentationConfig((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const addSegment = useCallback(() => {
    setSegmentationConfig((prev) => {
      const maxId = prev.segments.reduce((m, s) => Math.max(m, s.id), -1);
      const maxEnd = prev.segments.reduce(
        (m, s) => Math.max(m, s.base + s.limit),
        0
      );
      const nextId = maxId + 1;
      const newSeg: SegmentEntry = {
        id: nextId,
        name: `Segmento ${nextId}`,
        base: maxEnd + 200,
        limit: 250,
        permission: "RW-",
        colorIndex: nextId % PROCESS_COLORS.length,
      };
      return {
        ...prev,
        segments: [...prev.segments, newSeg],
      };
    });
  }, []);

  const updateSegment = useCallback(
    (
      index: number,
      patch: Partial<{
        name: string;
        base: number;
        limit: number;
        permission: SegmentPermission;
      }>
    ) => {
      setSegmentationConfig((prev) => ({
        ...prev,
        segments: prev.segments.map((s, idx) =>
          idx === index ? { ...s, ...patch } : s
        ),
      }));
    },
    []
  );

  const removeSegment = useCallback((index: number) => {
    setSegmentationConfig((prev) => {
      if (prev.segments.length <= 1) return prev;
      const nextSegs = prev.segments.filter((_, idx) => idx !== index);
      const stillExists = nextSegs.some((s) => s.id === prev.querySegmentId);
      return {
        ...prev,
        segments: nextSegs,
        querySegmentId: stillExists ? prev.querySegmentId : nextSegs[0].id,
      };
    });
  }, []);

  /* ---------------------------------------------------------
   * PAGINACIÓN CON SEGMENTACIÓN COMBINADA
   * --------------------------------------------------------- */
  const initialComb = cloneCombinedPreset(COMBINED_PRESETS[0].id);
  const [combinedPresetId, setCombinedPresetId] = useState(initialComb.id);
  const [combinedConfig, setCombinedConfig] = useState<CombinedConfig>(
    initialComb.config
  );
  const lastValidCombRef = useRef<CombinedTranslationResult>(
    translateCombined(initialComb.config)
  );

  const combinedValidationError = useMemo(
    () => validateCombinedInputs(combinedConfig),
    [combinedConfig]
  );

  const combinedResult = useMemo(() => {
    if (combinedValidationError) {
      return lastValidCombRef.current;
    }
    const next = translateCombined(combinedConfig);
    lastValidCombRef.current = next;
    return next;
  }, [combinedConfig, combinedValidationError]);

  const loadCombinedPreset = useCallback((presetId: string) => {
    const next = cloneCombinedPreset(presetId);
    setCombinedPresetId(next.id);
    setCombinedConfig(next.config);
  }, []);

  const setCombinedField = useCallback(
    (
      field:
        | "pageSize"
        | "totalFrames"
        | "querySegmentId"
        | "queryPageNumber"
        | "queryOffset",
      value: number
    ) => {
      setCombinedConfig((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const updateCombinedPage = useCallback(
    (
      segmentId: number,
      pageNumber: number,
      patch: { frameNumber?: number | null; present?: boolean }
    ) => {
      setCombinedConfig((prev) => ({
        ...prev,
        segments: prev.segments.map((seg) =>
          seg.id !== segmentId
            ? seg
            : {
                ...seg,
                pages: seg.pages.map((p) =>
                  p.pageNumber === pageNumber ? { ...p, ...patch } : p
                ),
              }
        ),
      }));
    },
    []
  );

  const addCombinedPageToSegment = useCallback((segmentId: number) => {
    setCombinedConfig((prev) => {
      const usedFrames = new Set<number>();
      for (const s of prev.segments) {
        for (const p of s.pages) {
          if (p.present && p.frameNumber !== null) usedFrames.add(p.frameNumber);
        }
      }
      let nextFrame = 0;
      while (usedFrames.has(nextFrame) && nextFrame < prev.totalFrames - 1) {
        nextFrame++;
      }

      return {
        ...prev,
        segments: prev.segments.map((seg) => {
          if (seg.id !== segmentId || seg.pages.length >= 8) return seg;
          const nextPageNum = seg.pages.length;
          return {
            ...seg,
            sizeBytes: seg.sizeBytes + Math.round(prev.pageSize * 0.75),
            pages: [
              ...seg.pages,
              { pageNumber: nextPageNum, frameNumber: nextFrame, present: true },
            ],
          };
        }),
      };
    });
  }, []);

  /* ---------------------------------------------------------
   * RESUMEN COMPARATIVO GLOBAL
   * --------------------------------------------------------- */
  const comparisonSummary = useMemo<MemoryComparisonSummary>(() => {
    const cMetrics = contiguousSimulation.selected.metrics;
    const pMetrics = pagingResult.metrics;

    const contiguousScore = Math.round(cMetrics.utilizationPct);
    const swappingScore = Math.round(
      Math.max(
        15,
        Math.min(100, swappingMetrics.ramUsagePct - swappingMetrics.swapOutCount * 5)
      )
    );
    const pagingScore = Math.round(
      Math.max(
        0,
        Math.min(
          100,
          100 -
            (pMetrics.allocatedBytes > 0
              ? (pMetrics.internalFragmentationBytes / pMetrics.allocatedBytes) * 100
              : 0)
        )
      )
    );
    const segDenom =
      segmentationResult.totalLimitBytes +
      segmentationResult.externalFreeGapsBytes;
    const segScore = Math.round(
      segDenom > 0
        ? (segmentationResult.totalLimitBytes / segDenom) * 100
        : 100
    );
    const combTotalAlloc = combinedConfig.segments.reduce(
      (acc, s) => acc + s.pages.length * combinedConfig.pageSize,
      0
    );
    const combScore = Math.round(
      combTotalAlloc > 0
        ? Math.max(
            0,
            100 - (combinedResult.totalInternalFragBytes / combTotalAlloc) * 100
          )
        : 100
    );

    const rows = [
      {
        id: "contiguous" as TechniqueId,
        name: "Memoria Contigua",
        shortName: "Contigua",
        organization: "Bloques continuos",
        externalFrag: "Sí",
        internalFrag: "Puede existir",
        purpose: "Simplicidad en bloques continuos.",
        efficiencyScore: contiguousScore,
        liveSummary: `${contiguousScore}% RAM útil, ${cMetrics.freeHoleCount} hueco(s)`,
      },
      {
        id: "swapping" as TechniqueId,
        name: "Intercambio (Swapping)",
        shortName: "Swapping",
        organization: "Procesos enteros",
        externalFrag: "Depende",
        internalFrag: "Depende",
        purpose: "Aliviar RAM vía intercambio.",
        efficiencyScore: swappingScore,
        liveSummary: `${swappingMetrics.usedRamGB}/${swappingMetrics.totalRamGB} GB RAM, ${swappingMetrics.swapOutCount} swap-out`,
      },
      {
        id: "paging" as TechniqueId,
        name: "Paginación",
        shortName: "Paginación",
        organization: "Páginas fijas",
        externalFrag: "No",
        internalFrag: "Sí",
        purpose: "Evitar fragmentación externa (bloques fijos).",
        efficiencyScore: pagingScore,
        liveSummary: `${pMetrics.internalFragmentationBytes} B internos, ${pMetrics.presentPagesCount}/${pMetrics.numPages} págs`,
      },
      {
        id: "segmentation" as TechniqueId,
        name: "Segmentación",
        shortName: "Segmentación",
        organization: "Segmentos variables",
        externalFrag: "Sí",
        internalFrag: "No",
        purpose: "Proteger unidades lógicas variables.",
        efficiencyScore: segScore,
        liveSummary: `${segmentationConfig.segments.length} segmentos, ${segmentationResult.gapCount} hueco(s) ext.`,
      },
      {
        id: "combined" as TechniqueId,
        name: "Paginación con Segmentación Combinada",
        shortName: "Combinada",
        organization: "Seg + Páginas",
        externalFrag: "No",
        internalFrag: "Sí",
        purpose: "Unir organización lógica y asignación física.",
        efficiencyScore: combScore,
        liveSummary: `${combinedConfig.segments.length} segmentos, ${combinedResult.usedFramesCount} marcos usados`,
      },
    ];

    const conclusion = `Con los parámetros activos: Contigua aprovecha el ${contiguousScore}% de la RAM con ${cMetrics.freeHoleCount} ${cMetrics.freeHoleCount === 1 ? "hueco" : "huecos"} (${cMetrics.externalFragmentationMB} MB de fragmentación externa); Swapping ocupa ${swappingMetrics.usedRamGB} de ${swappingMetrics.totalRamGB} GB (${swappingMetrics.swapOutCount} ${swappingMetrics.swapOutCount === 1 ? "salida" : "salidas"} a disco); Paginación elimina la fragmentación externa con ${pMetrics.internalFragmentationBytes} bytes de fragmentación interna; Segmentación protege ${segmentationConfig.segments.length} unidades lógicas mediante base y límite; y la Técnica Combinada alcanza ${combScore}% de aprovechamiento físico uniendo segmentos lógicos y páginas fijas.`;

    return {
      rows,
      formulas: KEY_FORMULAS,
      conclusion,
    };
  }, [
    contiguousSimulation.selected.metrics,
    pagingResult.metrics,
    swappingMetrics,
    segmentationResult,
    segmentationConfig.segments.length,
    combinedConfig,
    combinedResult,
  ]);

  return {
    activeTab,
    setActiveTab,
    // Contigua
    contiguousPresetId,
    contiguousMode,
    contiguousAlgo,
    contiguousBlocks,
    contiguousRequests,
    contiguousValidationError,
    contiguousSimulation,
    contiguousAddressCheck,
    contiguousQueryBlockId,
    contiguousQueryOffset,
    setContiguousAlgo,
    setContiguousQueryBlockId,
    setContiguousQueryOffset,
    loadContiguousPreset,
    changeContiguousMode,
    addContiguousBlock,
    updateContiguousBlock,
    removeContiguousBlock,
    addContiguousRequest,
    updateContiguousRequest,
    removeContiguousRequest,
    compactContiguousMemory,
    importToContiguous,
    // Swapping
    swappingPresetId,
    swappingState,
    swappingMetrics,
    pendingSwapName,
    pendingSwapSizeGB,
    setPendingSwapName,
    setPendingSwapSizeGB,
    loadSwappingPreset,
    setSwappingTotalRam,
    setSwappingPolicy,
    enterPendingSwapProcess,
    swapInProcess,
    swapOutProcess,
    toggleSwapActive,
    removeSwapProcess,
    importToSwapping,
    // Paginación
    pagingPresetId,
    pagingConfig,
    pagingValidationError,
    pagingResult,
    loadPagingPreset,
    setPagingField,
    updatePagingEntry,
    handleResolvePageFault,
    // Segmentación
    segmentationPresetId,
    segmentationConfig,
    segmentationValidationError,
    segmentationResult,
    loadSegmentationPreset,
    setSegmentationQuery,
    addSegment,
    updateSegment,
    removeSegment,
    // Combinada
    combinedPresetId,
    combinedConfig,
    combinedValidationError,
    combinedResult,
    loadCombinedPreset,
    setCombinedField,
    updateCombinedPage,
    addCombinedPageToSegment,
    // Comparación
    comparisonSummary,
  };
}
