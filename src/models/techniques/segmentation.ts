import {
  SegmentEntry,
  SegmentRamInterval,
  SegmentationConfig,
  SegmentationTranslationResult,
} from "@/models/types";

function buildPhysicalIntervals(segments: SegmentEntry[]): {
  intervals: SegmentRamInterval[];
  externalFreeGapsBytes: number;
  gapCount: number;
  hasOverlaps: boolean;
  maxAddress: number;
} {
  if (segments.length === 0) {
    return {
      intervals: [],
      externalFreeGapsBytes: 0,
      gapCount: 0,
      hasOverlaps: false,
      maxAddress: 0,
    };
  }

  const sorted = [...segments].sort((a, b) => a.base - b.base);
  const intervals: SegmentRamInterval[] = [];
  let cursor = 0;
  let externalFreeGapsBytes = 0;
  let gapCount = 0;
  let hasOverlaps = false;

  for (const seg of sorted) {
    const segStart = seg.base;
    const segEnd = seg.base + seg.limit;

    if (segStart > cursor) {
      const gapSize = segStart - cursor;
      intervals.push({
        kind: "free",
        label: "Espacio libre",
        start: cursor,
        end: segStart,
        size: gapSize,
        colorIndex: null,
      });
      externalFreeGapsBytes += gapSize;
      gapCount += 1;
    }

    const overlap = segStart < cursor;
    if (overlap) {
      hasOverlaps = true;
    }

    intervals.push({
      kind: "segment",
      segmentId: seg.id,
      label: `Seg ${seg.id} · ${seg.name}`,
      start: segStart,
      end: segEnd,
      size: seg.limit,
      colorIndex: seg.colorIndex,
      overlap,
    });

    cursor = Math.max(cursor, segEnd);
  }

  return {
    intervals,
    externalFreeGapsBytes,
    gapCount,
    hasOverlaps,
    maxAddress: cursor,
  };
}

export function translateSegmentation(
  config: SegmentationConfig
): SegmentationTranslationResult {
  const { segments, querySegmentId, queryOffset } = config;
  const physicalMap = buildPhysicalIntervals(segments);
  const totalLimitBytes = segments.reduce((sum, s) => sum + s.limit, 0);

  const segment = segments.find((s) => s.id === querySegmentId) ?? null;

  if (!segment) {
    return {
      status: "invalid-segment",
      segmentId: querySegmentId,
      offset: queryOffset,
      segment: null,
      physicalAddress: null,
      steps: [
        `Paso 1: Buscar segmento ${querySegmentId} en la tabla de segmentos.`,
        `Error: El segmento ${querySegmentId} no existe.`,
      ],
      errorMessage: `Segmento inválido: el segmento ${querySegmentId} no está definido en la tabla.`,
      totalLimitBytes,
      ...physicalMap,
    };
  }

  if (queryOffset < 0 || queryOffset >= segment.limit) {
    return {
      status: "protection-fault",
      segmentId: querySegmentId,
      offset: queryOffset,
      segment,
      physicalAddress: null,
      steps: [
        `Paso 1: ${queryOffset} < ${segment.limit} ✗ (Inválido)`,
        `Condición estricta fallida: Desplazamiento (${queryOffset}) debe ser < Límite_Segmento (${segment.limit}).`,
      ],
      errorMessage: `Fallo de protección: desplazamiento ${queryOffset} fuera del límite (${segment.limit}) del segmento ${segment.id}.`,
      totalLimitBytes,
      ...physicalMap,
    };
  }

  const physicalAddress = segment.base + queryOffset;

  return {
    status: "valid",
    segmentId: querySegmentId,
    offset: queryOffset,
    segment,
    physicalAddress,
    steps: [
      `Paso 1: ${queryOffset} < ${segment.limit} ✓ (Válido)`,
      `Paso 2: DF = ${segment.base} + ${queryOffset} = ${physicalAddress}`,
    ],
    errorMessage: null,
    totalLimitBytes,
    ...physicalMap,
  };
}
