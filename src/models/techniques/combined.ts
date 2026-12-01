import {
  CombinedConfig,
  CombinedFrameOwner,
  CombinedTranslationResult,
} from "@/models/types";

export function translateCombined(
  config: CombinedConfig
): CombinedTranslationResult {
  const {
    pageSize,
    segments,
    querySegmentId,
    queryPageNumber,
    queryOffset,
  } = config;

  const frameOwners: CombinedFrameOwner[] = [];
  const frameCounts = new Map<number, number>();
  let totalInternalFragBytes = 0;

  for (const seg of segments) {
    const allocated = seg.pages.length * pageSize;
    totalInternalFragBytes += Math.max(0, allocated - seg.sizeBytes);

    for (const page of seg.pages) {
      if (page.present && page.frameNumber !== null) {
        frameOwners.push({
          frameNumber: page.frameNumber,
          segmentId: seg.id,
          segmentName: seg.name,
          pageNumber: page.pageNumber,
          colorIndex: seg.colorIndex,
        });
        frameCounts.set(
          page.frameNumber,
          (frameCounts.get(page.frameNumber) ?? 0) + 1
        );
      }
    }
  }

  const duplicateFrames = Array.from(frameCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([frame]) => frame);
  const usedFramesCount = frameCounts.size;

  const segment = segments.find((s) => s.id === querySegmentId) ?? null;

  if (!segment) {
    return {
      status: "invalid-segment",
      segmentId: querySegmentId,
      pageNumber: queryPageNumber,
      offset: queryOffset,
      segment: null,
      pageEntry: null,
      frameNumber: null,
      physicalAddress: null,
      steps: [
        `Paso 1: Consultar Segmento ${querySegmentId} en la tabla maestra → No encontrado.`,
      ],
      errorMessage: `Segmento inválido: el segmento ${querySegmentId} no existe.`,
      frameOwners,
      duplicateFrames,
      totalInternalFragBytes,
      usedFramesCount,
    };
  }

  const pageEntry =
    segment.pages.find((p) => p.pageNumber === queryPageNumber) ?? null;

  if (!pageEntry) {
    return {
      status: "invalid-page",
      segmentId: querySegmentId,
      pageNumber: queryPageNumber,
      offset: queryOffset,
      segment,
      pageEntry: null,
      frameNumber: null,
      physicalAddress: null,
      steps: [
        `Paso 1: Segmento ${segment.id} (${segment.name}) válido.`,
        `Paso 2: Extraer Página ${queryPageNumber} → No existe en la tabla de páginas del segmento ${segment.id}.`,
      ],
      errorMessage: `Página inválida: el segmento ${segment.id} solo tiene páginas 0 a ${Math.max(0, segment.pages.length - 1)}.`,
      frameOwners,
      duplicateFrames,
      totalInternalFragBytes,
      usedFramesCount,
    };
  }

  if (
    queryOffset < 0 || queryOffset >= pageSize ||
    queryPageNumber * pageSize + queryOffset >= segment.sizeBytes
  ) {
    return {
      status: "invalid-offset",
      segmentId: querySegmentId,
      pageNumber: queryPageNumber,
      offset: queryOffset,
      segment,
      pageEntry,
      frameNumber: pageEntry.frameNumber,
      physicalAddress: null,
      steps: [
        `Paso 1: Segmento ${segment.id} (${segment.name}) válido.`,
        `Paso 2: Extraer Página ${queryPageNumber}.`,
        `Error: El desplazamiento debe estar dentro de la página (${pageSize} B) y del segmento (${segment.sizeBytes} B).`,
      ],
      errorMessage: `Dirección inválida: el acceso excede los límites de la página o del segmento.`,
      frameOwners,
      duplicateFrames,
      totalInternalFragBytes,
      usedFramesCount,
    };
  }

  if (!pageEntry.present || pageEntry.frameNumber === null) {
    return {
      status: "page-fault",
      segmentId: querySegmentId,
      pageNumber: queryPageNumber,
      offset: queryOffset,
      segment,
      pageEntry,
      frameNumber: null,
      physicalAddress: null,
      steps: [
        `Paso 1: Segmento ${segment.id} (${segment.name}) válido.`,
        `Paso 2: Extraer Página ${queryPageNumber}.`,
        `Paso 3: Página ${queryPageNumber} del segmento ${segment.id} no está en RAM → Fallo de Página.`,
      ],
      errorMessage: `Fallo de Página: la página ${queryPageNumber} del segmento ${segment.id} reside en disco.`,
      frameOwners,
      duplicateFrames,
      totalInternalFragBytes,
      usedFramesCount,
    };
  }

  const physicalAddress = pageEntry.frameNumber * pageSize + queryOffset;

  return {
    status: "valid",
    segmentId: querySegmentId,
    pageNumber: queryPageNumber,
    offset: queryOffset,
    segment,
    pageEntry,
    frameNumber: pageEntry.frameNumber,
    physicalAddress,
    steps: [
      `Paso 1: Segmento ${segment.id} válido.`,
      `Paso 2: Extraer Página ${queryPageNumber}.`,
      `Paso 3: Traducir Página ${queryPageNumber} → Marco ${pageEntry.frameNumber}.`,
      `Paso 4: DF = (${pageEntry.frameNumber} × ${pageSize}) + ${queryOffset} = ${physicalAddress}`,
    ],
    errorMessage: null,
    frameOwners,
    duplicateFrames,
    totalInternalFragBytes,
    usedFramesCount,
  };
}
