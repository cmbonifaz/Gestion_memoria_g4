import {
  PagingConfig,
  PagingMetrics,
  PagingTranslationResult,
} from "@/models/types";

function computePagingMetrics(config: PagingConfig): PagingMetrics {
  const numPages = config.pageTable.length;
  const allocatedBytes = numPages * config.pageSize;
  const internalFragmentationBytes = Math.max(
    0,
    allocatedBytes - config.processSizeBytes
  );

  const presentFrames = config.pageTable
    .filter((p) => p.present && p.frameNumber !== null)
    .map((p) => p.frameNumber as number);

  const frameCounts = new Map<number, number>();
  for (const frame of presentFrames) {
    frameCounts.set(frame, (frameCounts.get(frame) ?? 0) + 1);
  }
  const duplicateFrames = Array.from(frameCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([frame]) => frame);

  const uniqueFramesUsed = new Set(presentFrames).size;

  return {
    numPages,
    allocatedBytes,
    processSizeBytes: config.processSizeBytes,
    internalFragmentationBytes,
    presentPagesCount: presentFrames.length,
    duplicateFrames,
    ramUtilizationPct:
      config.totalFrames > 0
        ? (uniqueFramesUsed / config.totalFrames) * 100
        : 0,
  };
}

export function translatePaging(config: PagingConfig): PagingTranslationResult {
  const { pageSize, virtualAddress, pageTable } = config;
  const metrics = computePagingMetrics(config);

  const pageNumber = Math.floor(virtualAddress / pageSize);
  const offset = virtualAddress - pageNumber * pageSize;

  const entry = pageTable.find((p) => p.pageNumber === pageNumber);

  if (!entry) {
    return {
      status: "out-of-bounds",
      virtualAddress,
      pageSize,
      pageNumber,
      offset,
      frameNumber: null,
      physicalAddress: null,
      steps: [
        `Paso 1: Página = ⌊${virtualAddress} / ${pageSize}⌋ = ${pageNumber}`,
        `Paso 2: Offset = ${virtualAddress} - (${pageNumber} × ${pageSize}) = ${offset}`,
        `Paso 3: La página ${pageNumber} excede las ${pageTable.length} páginas del proceso (0 a ${Math.max(0, pageTable.length - 1)}).`,
      ],
      errorMessage: `Dirección virtual fuera de rango: la página ${pageNumber} no existe en la tabla de páginas.`,
      metrics,
    };
  }

  if (!entry.present || entry.frameNumber === null) {
    return {
      status: "page-fault",
      virtualAddress,
      pageSize,
      pageNumber,
      offset,
      frameNumber: null,
      physicalAddress: null,
      steps: [
        `Paso 1: Página = ⌊${virtualAddress} / ${pageSize}⌋ = ${pageNumber}`,
        `Paso 2: Offset = ${virtualAddress} - (${pageNumber} × ${pageSize}) = ${offset}`,
        `Paso 3: Página ${pageNumber} NO está presente en RAM (reside en disco secundario) → Fallo de Página.`,
      ],
      errorMessage: `Fallo de Página (Page Fault): la página ${pageNumber} no está cargada en ningún marco físico.`,
      metrics,
    };
  }

  const physicalAddress = entry.frameNumber * pageSize + offset;

  return {
    status: "valid",
    virtualAddress,
    pageSize,
    pageNumber,
    offset,
    frameNumber: entry.frameNumber,
    physicalAddress,
    steps: [
      `Paso 1: Página = ⌊${virtualAddress} / ${pageSize}⌋ = ${pageNumber}`,
      `Paso 2: Offset = ${virtualAddress} - (${pageNumber} × ${pageSize}) = ${offset}`,
      `Paso 3: Página ${pageNumber} → Marco ${entry.frameNumber}`,
      `Paso 4: DF = (${entry.frameNumber} × ${pageSize}) + ${offset} = ${physicalAddress}`,
    ],
    errorMessage: null,
    metrics,
  };
}

export function resolvePageFault(
  config: PagingConfig,
  pageNumber: number
): PagingConfig {
  const occupied = new Set(
    config.pageTable
      .filter((e) => e.present && e.frameNumber !== null)
      .map((e) => e.frameNumber as number)
  );

  let freeFrame: number | null = null;
  for (let f = 0; f < config.totalFrames; f++) {
    if (!occupied.has(f)) {
      freeFrame = f;
      break;
    }
  }

  // Si todos los marcos están ocupados, reutiliza el marco 0 como reemplazo FIFO simple
  const targetFrame = freeFrame ?? 0;

  return {
    ...config,
    pageTable: config.pageTable.map((entry) =>
      entry.pageNumber === pageNumber
        ? { ...entry, present: true, frameNumber: targetFrame }
        : entry
    ),
  };
}
