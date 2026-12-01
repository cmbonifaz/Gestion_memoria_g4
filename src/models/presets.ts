import {
  AllocationAlgorithm,
  CombinedConfig,
  ContiguousMode,
  ContiguousRequest,
  FormulaRow,
  MemoryBlock,
  PagingConfig,
  SegmentationConfig,
  SwapPolicy,
  SwapProcess,
} from "@/models/types";

/* =========================================================
 * PRESETS: MEMORIA CONTIGUA
 * ========================================================= */

export interface ContiguousPreset {
  id: string;
  name: string;
  description: string;
  mode: ContiguousMode;
  algorithm: AllocationAlgorithm;
  blocks: MemoryBlock[];
  requests: ContiguousRequest[];
}

export const CONTIGUOUS_PRESETS: ContiguousPreset[] = [
  {
    id: "algoritmos-cuatro-huecos",
    name: "Comparativa de algoritmos",
    description:
      "Cuatro huecos libres (100, 500, 200, 300 MB) ante solicitudes de 180 y 400 MB.",
    mode: "variable",
    algorithm: "best-fit",
    blocks: [
      { id: "b-os", label: "SO", type: "os", sizeMB: 50, startAddr: 0, colorIndex: null },
      { id: "b-free-100", label: "Hueco A (100)", type: "free", sizeMB: 100, startAddr: 50, colorIndex: null },
      { id: "b-occ-1", label: "Sis-1", type: "process", sizeMB: 50, startAddr: 150, colorIndex: 4 },
      { id: "b-free-500", label: "Hueco B (500)", type: "free", sizeMB: 500, startAddr: 200, colorIndex: null },
      { id: "b-occ-2", label: "Sis-2", type: "process", sizeMB: 50, startAddr: 700, colorIndex: 5 },
      { id: "b-free-200", label: "Hueco C (200)", type: "free", sizeMB: 200, startAddr: 750, colorIndex: null },
      { id: "b-occ-3", label: "Sis-3", type: "process", sizeMB: 50, startAddr: 950, colorIndex: 6 },
      { id: "b-free-300", label: "Hueco D (300)", type: "free", sizeMB: 300, startAddr: 1000, colorIndex: null },
    ],
    requests: [
      { id: "req-1", name: "Solicitud 180 MB", sizeMB: 180, colorIndex: 0 },
      { id: "req-2", name: "Solicitud 400 MB", sizeMB: 400, colorIndex: 1 },
    ],
  },
  {
    id: "ram-100-mb",
    name: "RAM de 100 MB",
    description:
      "Sistema operativo (20 MB), tres procesos cargados y 20 MB disponibles.",
    mode: "variable",
    algorithm: "first-fit",
    blocks: [
      { id: "b15-os", label: "SO", type: "os", sizeMB: 20, startAddr: 0, colorIndex: null },
      { id: "b15-a", label: "Proceso A", type: "process", sizeMB: 20, startAddr: 20, colorIndex: 0 },
      { id: "b15-b", label: "Proceso B", type: "process", sizeMB: 30, startAddr: 40, colorIndex: 1 },
      { id: "b15-c", label: "Proceso C", type: "process", sizeMB: 10, startAddr: 70, colorIndex: 2 },
      { id: "b15-free", label: "Espacio libre", type: "free", sizeMB: 20, startAddr: 80, colorIndex: null },
    ],
    requests: [{ id: "req15-d", name: "Proceso D", sizeMB: 15, colorIndex: 3 }],
  },
  {
    id: "fragmentacion-externa",
    name: "Fragmentación externa",
    description:
      "30 MB libres divididos en dos huecos de 15 MB con solicitud de 20 MB.",
    mode: "variable",
    algorithm: "first-fit",
    blocks: [
      { id: "b17e-os", label: "SO", type: "os", sizeMB: 20, startAddr: 0, colorIndex: null },
      { id: "b17e-f1", label: "Hueco 1", type: "free", sizeMB: 15, startAddr: 20, colorIndex: null },
      { id: "b17e-a", label: "Proceso A", type: "process", sizeMB: 30, startAddr: 35, colorIndex: 0 },
      { id: "b17e-f2", label: "Hueco 2", type: "free", sizeMB: 15, startAddr: 65, colorIndex: null },
      { id: "b17e-b", label: "Proceso B", type: "process", sizeMB: 20, startAddr: 80, colorIndex: 1 },
    ],
    requests: [{ id: "req17e-c", name: "Proceso C (20 MB)", sizeMB: 20, colorIndex: 2 }],
  },
  {
    id: "particiones-fijas",
    name: "Particiones fijas",
    description:
      "Bloques inmutables de 20 MB para observar desperdicio interno.",
    mode: "fixed",
    algorithm: "first-fit",
    blocks: [
      { id: "b17i-os", label: "SO", type: "os", sizeMB: 20, partitionSizeMB: 20, startAddr: 0, colorIndex: null },
      { id: "b17i-p1", label: "Partición 1 (20)", type: "free", sizeMB: 20, partitionSizeMB: 20, startAddr: 20, colorIndex: null },
      { id: "b17i-p2", label: "Partición 2 (20)", type: "free", sizeMB: 20, partitionSizeMB: 20, startAddr: 40, colorIndex: null },
      { id: "b17i-p3", label: "Partición 3 (20)", type: "free", sizeMB: 20, partitionSizeMB: 20, startAddr: 60, colorIndex: null },
      { id: "b17i-p4", label: "Partición 4 (20)", type: "free", sizeMB: 20, partitionSizeMB: 20, startAddr: 80, colorIndex: null },
    ],
    requests: [
      { id: "req17i-a", name: "Proceso A (15 MB)", sizeMB: 15, colorIndex: 0 },
      { id: "req17i-b", name: "Proceso B (12 MB)", sizeMB: 12, colorIndex: 2 },
    ],
  },
];

/* =========================================================
 * PRESETS: INTERCAMBIO (SWAPPING)
 * ========================================================= */

export interface SwappingPreset {
  id: string;
  name: string;
  description: string;
  totalRamGB: number;
  policy: SwapPolicy;
  processes: SwapProcess[];
  suggestedIncomingName: string;
  suggestedIncomingSizeGB: number;
}

export const SWAPPING_PRESETS: SwappingPreset[] = [
  {
    id: "intercambio-8gb",
    name: "RAM de 8 GB",
    description:
      "Tres procesos en RAM (7 GB usados) con entrada de un cuarto proceso de 3 GB.",
    totalRamGB: 8,
    policy: "inactive-lru",
    processes: [
      { id: "sw-a", name: "Proceso A", sizeGB: 2, location: "ram", active: true, loadedOrder: 1, colorIndex: 0 },
      { id: "sw-b", name: "Proceso B", sizeGB: 3, location: "ram", active: true, loadedOrder: 2, colorIndex: 1 },
      { id: "sw-c", name: "Proceso C", sizeGB: 2, location: "ram", active: false, loadedOrder: 3, colorIndex: 4 },
    ],
    suggestedIncomingName: "Proceso D",
    suggestedIncomingSizeGB: 3,
  },
  {
    id: "presion-memoria",
    name: "Presión de memoria",
    description:
      "Procesos que suman 14 GB sobre 8 GB de RAM física.",
    totalRamGB: 8,
    policy: "inactive-lru",
    processes: [
      { id: "sw12-1", name: "Navegador", sizeGB: 3, location: "ram", active: true, loadedOrder: 1, colorIndex: 0 },
      { id: "sw12-2", name: "IDE Código", sizeGB: 3, location: "ram", active: false, loadedOrder: 2, colorIndex: 3 },
      { id: "sw12-3", name: "Base Datos", sizeGB: 2, location: "ram", active: false, loadedOrder: 3, colorIndex: 2 },
      { id: "sw12-4", name: "Compilador", sizeGB: 3, location: "disk", active: false, loadedOrder: 4, colorIndex: 4 },
      { id: "sw12-5", name: "Máq. Virtual", sizeGB: 3, location: "disk", active: false, loadedOrder: 5, colorIndex: 5 },
    ],
    suggestedIncomingName: "Render 3D",
    suggestedIncomingSizeGB: 4,
  },
];

/* =========================================================
 * PRESETS: PAGINACIÓN
 * ========================================================= */

export interface PagingPreset {
  id: string;
  name: string;
  description: string;
  config: PagingConfig;
}

export const PAGING_PRESETS: PagingPreset[] = [
  {
    id: "paginas-1kb",
    name: "Páginas de 1 KB",
    description:
      "1024 B, dirección virtual 2500, página 2 en marco 5.",
    config: {
      pageSize: 1024,
      totalFrames: 8,
      processSizeBytes: 3600,
      virtualAddress: 2500,
      pageTable: [
        { pageNumber: 0, frameNumber: 3, present: true },
        { pageNumber: 1, frameNumber: 0, present: true },
        { pageNumber: 2, frameNumber: 5, present: true },
        { pageNumber: 3, frameNumber: 1, present: true },
      ],
    },
  },
  {
    id: "paginas-2kb",
    name: "Páginas de 2 KB",
    description:
      "2048 B, dirección virtual 5500, página 2 en marco 7.",
    config: {
      pageSize: 2048,
      totalFrames: 10,
      processSizeBytes: 7500,
      virtualAddress: 5500,
      pageTable: [
        { pageNumber: 0, frameNumber: 1, present: true },
        { pageNumber: 1, frameNumber: 4, present: true },
        { pageNumber: 2, frameNumber: 7, present: true },
        { pageNumber: 3, frameNumber: 2, present: true },
      ],
    },
  },
  {
    id: "mapeo-no-contiguo",
    name: "Mapeo disperso",
    description:
      "Cuatro páginas distribuidas en marcos no contiguos.",
    config: {
      pageSize: 1024,
      totalFrames: 6,
      processSizeBytes: 4096,
      virtualAddress: 1500,
      pageTable: [
        { pageNumber: 0, frameNumber: 3, present: true },
        { pageNumber: 1, frameNumber: 0, present: true },
        { pageNumber: 2, frameNumber: 2, present: true },
        { pageNumber: 3, frameNumber: 1, present: true },
      ],
    },
  },
  {
    id: "fallo-pagina",
    name: "Fallo de página",
    description:
      "Página 2 residente en disco lista para cargarse bajo demanda.",
    config: {
      pageSize: 1024,
      totalFrames: 8,
      processSizeBytes: 3600,
      virtualAddress: 2500,
      pageTable: [
        { pageNumber: 0, frameNumber: 3, present: true },
        { pageNumber: 1, frameNumber: 0, present: true },
        { pageNumber: 2, frameNumber: null, present: false },
        { pageNumber: 3, frameNumber: 1, present: true },
      ],
    },
  },
];

/* =========================================================
 * PRESETS: SEGMENTACIÓN
 * ========================================================= */

export interface SegmentationPreset {
  id: string;
  name: string;
  description: string;
  config: SegmentationConfig;
}

export const SEGMENTATION_PRESETS: SegmentationPreset[] = [
  {
    id: "acceso-valido",
    name: "Acceso válido",
    description:
      "Cuatro segmentos (Código, Datos, Pila, Bibliotecas) con consulta (1, 150).",
    config: {
      querySegmentId: 1,
      queryOffset: 150,
      segments: [
        { id: 0, name: "Código", base: 1000, limit: 400, permission: "R-X", colorIndex: 0 },
        { id: 1, name: "Datos", base: 3000, limit: 200, permission: "RW-", colorIndex: 1 },
        { id: 2, name: "Pila", base: 5000, limit: 100, permission: "RW-", colorIndex: 2 },
        { id: 3, name: "Bibliotecas", base: 7000, limit: 300, permission: "R-X", colorIndex: 3 },
      ],
    },
  },
  {
    id: "fallo-proteccion",
    name: "Fallo de protección",
    description:
      "Desplazamiento 250 excediendo límite 200.",
    config: {
      querySegmentId: 1,
      queryOffset: 250,
      segments: [
        { id: 0, name: "Código", base: 1000, limit: 400, permission: "R-X", colorIndex: 0 },
        { id: 1, name: "Datos", base: 3000, limit: 200, permission: "RW-", colorIndex: 1 },
        { id: 2, name: "Pila", base: 5000, limit: 100, permission: "RW-", colorIndex: 2 },
        { id: 3, name: "Bibliotecas", base: 7000, limit: 300, permission: "R-X", colorIndex: 3 },
      ],
    },
  },
  {
    id: "tres-segmentos",
    name: "Tres segmentos",
    description:
      "Código, Datos y Pila con consulta (1, 250).",
    config: {
      querySegmentId: 1,
      queryOffset: 250,
      segments: [
        { id: 0, name: "Código", base: 1000, limit: 500, permission: "R-X", colorIndex: 0 },
        { id: 1, name: "Datos", base: 3000, limit: 300, permission: "RW-", colorIndex: 1 },
        { id: 2, name: "Pila", base: 5000, limit: 200, permission: "RW-", colorIndex: 2 },
      ],
    },
  },
];

/* =========================================================
 * PRESETS: PAGINACIÓN CON SEGMENTACIÓN COMBINADA
 * ========================================================= */

export interface CombinedPreset {
  id: string;
  name: string;
  description: string;
  config: CombinedConfig;
}

export const COMBINED_PRESETS: CombinedPreset[] = [
  {
    id: "dos-niveles",
    name: "Dos niveles (1 KB)",
    description:
      "Consulta (1, 2, 100) con Seg 1, Pág 2 en Marco 9.",
    config: {
      pageSize: 1024,
      totalFrames: 14,
      querySegmentId: 1,
      queryPageNumber: 2,
      queryOffset: 100,
      segments: [
        {
          id: 0,
          name: "Código",
          sizeBytes: 1800,
          colorIndex: 0,
          pages: [
            { pageNumber: 0, frameNumber: 2, present: true },
            { pageNumber: 1, frameNumber: 5, present: true },
          ],
        },
        {
          id: 1,
          name: "Datos",
          sizeBytes: 2700,
          colorIndex: 1,
          pages: [
            { pageNumber: 0, frameNumber: 1, present: true },
            { pageNumber: 1, frameNumber: 4, present: true },
            { pageNumber: 2, frameNumber: 9, present: true },
          ],
        },
        {
          id: 2,
          name: "Pila",
          sizeBytes: 1500,
          colorIndex: 2,
          pages: [
            { pageNumber: 0, frameNumber: 6, present: true },
            { pageNumber: 1, frameNumber: 11, present: true },
          ],
        },
      ],
    },
  },
  {
    id: "pagina-en-disco",
    name: "Página no residente",
    description:
      "Consulta sobre página en disco para validar control en dos niveles.",
    config: {
      pageSize: 1024,
      totalFrames: 14,
      querySegmentId: 1,
      queryPageNumber: 2,
      queryOffset: 100,
      segments: [
        {
          id: 0,
          name: "Código",
          sizeBytes: 1800,
          colorIndex: 0,
          pages: [
            { pageNumber: 0, frameNumber: 2, present: true },
            { pageNumber: 1, frameNumber: 5, present: true },
          ],
        },
        {
          id: 1,
          name: "Datos",
          sizeBytes: 2700,
          colorIndex: 1,
          pages: [
            { pageNumber: 0, frameNumber: 1, present: true },
            { pageNumber: 1, frameNumber: 4, present: true },
            { pageNumber: 2, frameNumber: null, present: false },
          ],
        },
      ],
    },
  },
];

/* =========================================================
 * FÓRMULAS DE TRADUCCIÓN
 * ========================================================= */

export const KEY_FORMULAS: FormulaRow[] = [
  {
    technique: "Contigua",
    logicalAddress: "Desplazamiento",
    physicalTranslation: "Base + desplazamiento",
  },
  {
    technique: "Paginación",
    logicalAddress: "(Página, desplazamiento)",
    physicalTranslation: "Marco × tamaño + d",
  },
  {
    technique: "Segmentación",
    logicalAddress: "(Segmento, desplazamiento)",
    physicalTranslation: "Base segmento + d",
  },
  {
    technique: "Combinada",
    logicalAddress: "(Segmento, página, desplazamiento)",
    physicalTranslation: "Marco × tamaño + d",
  },
];
