export type TechniqueId =
  | "contiguous"
  | "swapping"
  | "paging"
  | "segmentation"
  | "combined";

/* =========================================================
 * 1. MEMORIA CONTIGUA
 * ========================================================= */

export type ContiguousMode = "variable" | "fixed";
export type AllocationAlgorithm = "first-fit" | "best-fit" | "worst-fit";
export type MemoryBlockType = "os" | "process" | "free";

export interface MemoryBlock {
  id: string;
  label: string;
  type: MemoryBlockType;
  sizeMB: number;
  /** En modo de particiones fijas, tamaño total de la partición. */
  partitionSizeMB?: number;
  /** Desperdicio dentro del bloque asignado (fragmentación interna). */
  internalWasteMB?: number;
  startAddr: number;
  colorIndex: number | null;
}

export interface ContiguousRequest {
  id: string;
  name: string;
  sizeMB: number;
  colorIndex: number;
}

export interface AllocationDecision {
  requestId: string;
  requestName: string;
  requestedMB: number;
  allocated: boolean;
  chosenBlockId: string | null;
  chosenBlockLabel: string | null;
  chosenBlockSizeMB: number | null;
  remainingMB: number | null;
  internalWasteMB: number;
  startAddr: number | null;
  reason: string;
}

export interface ContiguousMetrics {
  totalRamMB: number;
  usedMB: number;
  osMB: number;
  processUsedMB: number;
  freeMB: number;
  internalFragmentationMB: number;
  externalFragmentationMB: number;
  freeHoleCount: number;
  largestFreeBlockMB: number;
  utilizationPct: number;
  allocatedCount: number;
  failedCount: number;
}

export interface ContiguousAlgorithmResult {
  algorithm: AllocationAlgorithm;
  algorithmName: string;
  mode: ContiguousMode;
  blocks: MemoryBlock[];
  decisions: AllocationDecision[];
  metrics: ContiguousMetrics;
}

export interface ContiguousSimulationResult {
  selected: ContiguousAlgorithmResult;
  comparison: Record<AllocationAlgorithm, ContiguousAlgorithmResult>;
  orderedComparison: ContiguousAlgorithmResult[];
}

export interface ContiguousAddressCheck {
  valid: boolean;
  blockLabel: string | null;
  baseMB: number | null;
  offsetMB: number;
  limitMB: number | null;
  physicalAddressMB: number | null;
  message: string;
}

/* =========================================================
 * 2. INTERCAMBIO (SWAPPING)
 * ========================================================= */

export type SwapPolicy = "inactive-lru" | "fifo" | "largest";
export type SwapLocation = "ram" | "disk";

export interface SwapProcess {
  id: string;
  name: string;
  sizeGB: number;
  location: SwapLocation;
  active: boolean;
  loadedOrder: number;
  colorIndex: number;
}

export interface SwapEvent {
  id: string;
  step: number;
  type: "load" | "swap-out" | "swap-in" | "error";
  processName: string;
  sizeGB: number;
  beforeRamSummary: string;
  afterRamSummary: string;
  usedRamBeforeGB: number;
  usedRamAfterGB: number;
  message: string;
}

export interface SwappingState {
  totalRamGB: number;
  policy: SwapPolicy;
  processes: SwapProcess[];
  events: SwapEvent[];
  nextOrder: number;
  swapOutCount: number;
  swapInCount: number;
  totalTransferredGB: number;
}

export interface SwappingMetrics {
  totalRamGB: number;
  usedRamGB: number;
  freeRamGB: number;
  diskUsedGB: number;
  totalRequiredGB: number;
  ramUsagePct: number;
  ramProcessCount: number;
  diskProcessCount: number;
  swapOutCount: number;
  swapInCount: number;
  totalTransferredGB: number;
  estimatedPenaltyMs: number;
  underPressure: boolean;
}

/* =========================================================
 * 3. PAGINACIÓN
 * ========================================================= */

export interface PageTableEntry {
  pageNumber: number;
  frameNumber: number | null;
  present: boolean;
}

export interface PagingConfig {
  pageSize: number;
  totalFrames: number;
  processSizeBytes: number;
  virtualAddress: number;
  pageTable: PageTableEntry[];
}

export type PagingStatus = "valid" | "page-fault" | "out-of-bounds";

export interface PagingMetrics {
  numPages: number;
  allocatedBytes: number;
  processSizeBytes: number;
  internalFragmentationBytes: number;
  presentPagesCount: number;
  duplicateFrames: number[];
  ramUtilizationPct: number;
}

export interface PagingTranslationResult {
  status: PagingStatus;
  virtualAddress: number;
  pageSize: number;
  pageNumber: number;
  offset: number;
  frameNumber: number | null;
  physicalAddress: number | null;
  steps: string[];
  errorMessage: string | null;
  metrics: PagingMetrics;
}

/* =========================================================
 * 4. SEGMENTACIÓN
 * ========================================================= */

export type SegmentPermission = "R-X" | "RW-" | "R--" | "RWX";

export interface SegmentEntry {
  id: number;
  name: string;
  base: number;
  limit: number;
  permission: SegmentPermission;
  colorIndex: number;
}

export interface SegmentationConfig {
  segments: SegmentEntry[];
  querySegmentId: number;
  queryOffset: number;
}

export type SegmentationStatus = "valid" | "protection-fault" | "invalid-segment";

export interface SegmentRamInterval {
  kind: "segment" | "free";
  segmentId?: number;
  label: string;
  start: number;
  end: number;
  size: number;
  colorIndex: number | null;
  overlap?: boolean;
}

export interface SegmentationTranslationResult {
  status: SegmentationStatus;
  segmentId: number;
  offset: number;
  segment: SegmentEntry | null;
  physicalAddress: number | null;
  steps: string[];
  errorMessage: string | null;
  intervals: SegmentRamInterval[];
  totalLimitBytes: number;
  externalFreeGapsBytes: number;
  gapCount: number;
  hasOverlaps: boolean;
  maxAddress: number;
}

/* =========================================================
 * 5. PAGINACIÓN CON SEGMENTACIÓN COMBINADA
 * ========================================================= */

export interface CombinedPageEntry {
  pageNumber: number;
  frameNumber: number | null;
  present: boolean;
}

export interface CombinedSegment {
  id: number;
  name: string;
  sizeBytes: number;
  colorIndex: number;
  pages: CombinedPageEntry[];
}

export interface CombinedConfig {
  pageSize: number;
  totalFrames: number;
  segments: CombinedSegment[];
  querySegmentId: number;
  queryPageNumber: number;
  queryOffset: number;
}

export type CombinedStatus =
  | "valid"
  | "invalid-segment"
  | "invalid-page"
  | "page-fault"
  | "invalid-offset";

export interface CombinedFrameOwner {
  frameNumber: number;
  segmentId: number;
  segmentName: string;
  pageNumber: number;
  colorIndex: number;
}

export interface CombinedTranslationResult {
  status: CombinedStatus;
  segmentId: number;
  pageNumber: number;
  offset: number;
  segment: CombinedSegment | null;
  pageEntry: CombinedPageEntry | null;
  frameNumber: number | null;
  physicalAddress: number | null;
  steps: string[];
  errorMessage: string | null;
  frameOwners: CombinedFrameOwner[];
  duplicateFrames: number[];
  totalInternalFragBytes: number;
  usedFramesCount: number;
}

/* =========================================================
 * PROCESOS REALES DEL SISTEMA OPERATIVO
 * ========================================================= */

export interface SystemMemoryProcess {
  pid: number;
  name: string;
  memoryBytes: number;
  memoryMB: number;
  platform: "win32" | "posix";
}

export interface SystemMemorySnapshot {
  totalSystemRamMB: number;
  freeSystemRamMB: number;
  usedSystemRamMB: number;
  processes: SystemMemoryProcess[];
  platform: string;
  capturedAt: string;
}

/* =========================================================
 * COMPARACIÓN GLOBAL DE TÉCNICAS
 * ========================================================= */

export interface TechniqueComparisonRow {
  id: TechniqueId;
  name: string;
  shortName: string;
  organization: string;
  externalFrag: string;
  internalFrag: string;
  purpose: string;
  efficiencyScore: number;
  liveSummary: string;
}

export interface FormulaRow {
  technique: string;
  logicalAddress: string;
  physicalTranslation: string;
}

export interface MemoryComparisonSummary {
  rows: TechniqueComparisonRow[];
  formulas: FormulaRow[];
  conclusion: string;
}
