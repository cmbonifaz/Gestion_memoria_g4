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

  if (!entry || virtualAddress < 0 || virtualAddress >= config.processSizeBytes) {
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
        `Paso 3: La dirección debe estar entre 0 y ${config.processSizeBytes - 1} y tener una página válida.`,
      ],
      errorMessage: `Dirección virtual fuera de rango: ${virtualAddress} no pertenece al espacio válido del proceso.`,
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
  const requested = config.pageTable.find((entry) => entry.pageNumber === pageNumber);
  if (!requested || (requested.present && requested.frameNumber !== null) ||
      !Number.isInteger(config.totalFrames) || config.totalFrames < 1 ||
      pageNumber < 0 || pageNumber * config.pageSize >= config.processSizeBytes) {
    return config;
  }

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

  // Si no hay marcos libres, se reemplaza el marco 0 (política simple, no FIFO).
  const targetFrame = freeFrame ?? 0;

  return {
    ...config,
    pageTable: config.pageTable.map((entry) =>
      entry.pageNumber === pageNumber
        ? { ...entry, present: true, frameNumber: targetFrame }
        : entry.present && entry.frameNumber === targetFrame
          ? { ...entry, present: false, frameNumber: null }
          : entry
    ),
  };
}
