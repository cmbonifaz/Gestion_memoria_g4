"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  Minimize2,
  Plus,
  RotateCcw,
  Trash2,
  XCircle,
} from "lucide-react";
import { getProcessColor } from "@/models/colors";
import { CONTIGUOUS_PRESETS } from "@/models/presets";
import {
  AllocationAlgorithm,
  ContiguousAddressCheck,
  ContiguousMode,
  ContiguousRequest,
  ContiguousSimulationResult,
  MemoryBlock,
} from "@/models/types";
import { formatMB, formatNumber } from "./format";

interface ContiguousViewProps {
  presetId: string;
  mode: ContiguousMode;
  algorithm: AllocationAlgorithm;
  blocks: MemoryBlock[];
  requests: ContiguousRequest[];
  validationError: string | null;
  simulation: ContiguousSimulationResult;
  addressCheck: ContiguousAddressCheck;
  queryBlockId: string;
  queryOffset: number;
  onSelectPreset: (id: string) => void;
  onChangeMode: (mode: ContiguousMode) => void;
  onSelectAlgorithm: (algo: AllocationAlgorithm) => void;
  onAddBlock: (type: "free" | "process") => void;
  onUpdateBlock: (index: number, patch: Partial<MemoryBlock>) => void;
  onRemoveBlock: (index: number) => void;
  onAddRequest: () => void;
  onUpdateRequest: (index: number, patch: Partial<ContiguousRequest>) => void;
  onRemoveRequest: (index: number) => void;
  onCompact: () => void;
  onQueryBlockChange: (id: string) => void;
  onQueryOffsetChange: (offset: number) => void;
}

const ALGO_OPTIONS: { id: AllocationAlgorithm; label: string }[] = [
  { id: "first-fit", label: "First Fit" },
  { id: "best-fit", label: "Best Fit" },
  { id: "worst-fit", label: "Worst Fit" },
];

export function ContiguousView({
  presetId,
  mode,
  algorithm,
  blocks,
  requests,
  validationError,
  simulation,
  addressCheck,
  queryBlockId,
  queryOffset,
  onSelectPreset,
  onChangeMode,
  onSelectAlgorithm,
  onAddBlock,
  onUpdateBlock,
  onRemoveBlock,
  onAddRequest,
  onUpdateRequest,
  onRemoveRequest,
  onCompact,
  onQueryBlockChange,
  onQueryOffsetChange,
}: ContiguousViewProps) {
  const { selected, orderedComparison } = simulation;
  const { metrics } = selected;
  const occupiedBlocks = selected.blocks.filter(
    (b) => b.type === "process" || b.type === "os"
  );
  const selectedQueryId =
    occupiedBlocks.find((b) => b.id === queryBlockId)?.id ??
    occupiedBlocks[0]?.id ??
    "";

  return (
    <section className="overflow-hidden rounded-lg border border-[var(--border-rule)] bg-[var(--surface-panel)]">
      {/* Barra superior de escenarios */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] bg-[var(--surface-subtle)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-[var(--ink-secondary)]">
            Escenarios:
          </span>
          {CONTIGUOUS_PRESETS.map((preset) => {
            const active = preset.id === presetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? "border-[var(--accent-signal)] bg-[var(--accent-signal)] text-white dark:text-slate-950"
                    : "border-[var(--border-rule)] bg-[var(--surface-panel)] text-[var(--ink-primary)] hover:border-[var(--accent-signal)]"
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() =>
            onSelectPreset(
              presetId === "custom-os" ? CONTIGUOUS_PRESETS[0].id : presetId
            )
          }
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-canvas)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Restaurar</span>
        </button>
      </div>

      {/* Banco de trabajo dividido en dos columnas */}
      <div className="grid divide-y divide-[var(--border-rule)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Columna izquierda: Configuración */}
        <div className="min-w-0 space-y-5 p-5 lg:col-span-5">
          <div>
            <h2 className="text-lg font-bold text-[var(--ink-primary)]">
              Memoria contigua
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Asigna cada proceso en un único bloque ininterrumpido de memoria física.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-2.5">
              <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                Particiones
              </span>
              <div className="inline-flex rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] p-0.5">
                <button
                  type="button"
                  onClick={() => onChangeMode("variable")}
                  className={`cursor-pointer rounded px-2.5 py-1 text-xs font-semibold transition ${
                    mode === "variable"
                      ? "bg-[var(--surface-panel)] text-[var(--ink-primary)] shadow-xs"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  Variables
                </button>
                <button
                  type="button"
                  onClick={() => onChangeMode("fixed")}
                  className={`cursor-pointer rounded px-2.5 py-1 text-xs font-semibold transition ${
                    mode === "fixed"
                      ? "bg-[var(--surface-panel)] text-[var(--ink-primary)] shadow-xs"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  Fijas
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                Estrategia de ajuste
              </span>
              <div className="inline-flex rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] p-0.5">
                {ALGO_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSelectAlgorithm(opt.id)}
                    className={`cursor-pointer rounded px-2.5 py-1 text-xs font-semibold transition ${
                      algorithm === opt.id
                        ? "bg-[var(--accent-signal)] text-white dark:text-slate-950"
                        : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mapa inicial de bloques */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
                Bloques iniciales (MB)
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onAddBlock("free")}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] px-2 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-signal)]"
                >
                  <Plus className="h-3 w-3" />
                  Hueco
                </button>
                <button
                  type="button"
                  onClick={() => onAddBlock("process")}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] px-2 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-signal)]"
                >
                  <Plus className="h-3 w-3" />
                  Ocupado
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-md border border-[var(--border-rule)]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-rule)] bg-[var(--surface-subtle)] font-semibold text-[var(--ink-secondary)]">
                    <th className="px-2.5 py-2">Etiqueta</th>
                    <th className="px-2 py-2">Estado</th>
                    <th className="px-2 py-2">Tamaño</th>
                    <th className="w-8 px-1.5 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-rule)]">
                  {blocks.map((block, index) => (
                    <tr key={block.id}>
                      <td className="px-2.5 py-1.5">
                        <input
                          type="text"
                          value={block.label}
                          onChange={(e) =>
                            onUpdateBlock(index, { label: e.target.value })
                          }
                          aria-label={`Etiqueta bloque ${index + 1}`}
                          className="w-full rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2 py-1 text-xs font-medium text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
                        />
                      </td>
                      <td className="px-2 py-1.5">
                        <select
                          value={block.type}
                          onChange={(e) => {
                            const nextType = e.target.value as MemoryBlock["type"];
                            onUpdateBlock(index, {
                              type: nextType,
                              colorIndex:
                                nextType === "process" ? index % 7 : null,
                            });
                          }}
                          aria-label={`Tipo bloque ${index + 1}`}
                          className="rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-1.5 py-1 text-xs text-[var(--ink-primary)] outline-none"
                        >
                          <option value="os">SO</option>
                          <option value="process">Ocupado</option>
                          <option value="free">Libre</option>
                        </select>
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          type="number"
                          min={1}
                          value={Number.isNaN(block.sizeMB) ? "" : block.sizeMB}
                          onChange={(e) =>
                            onUpdateBlock(index, {
                              sizeMB:
                                e.target.value.trim() === ""
                                  ? Number.NaN
                                  : Number(e.target.value),
                            })
                          }
                          aria-label={`Tamaño bloque ${block.label}`}
                          className="font-mono-code w-20 rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2 py-1 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
                        />
                      </td>
                      <td className="px-1.5 py-1.5 text-center">
                        <button
                          type="button"
                          disabled={blocks.length <= 1}
                          onClick={() => onRemoveBlock(index)}
                          className="cursor-pointer rounded p-1 text-[var(--ink-secondary)] hover:text-rose-600 disabled:opacity-30"
                          title="Eliminar bloque"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Solicitudes entrantes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
                Solicitudes entrantes
              </h3>
              <button
                type="button"
                onClick={onAddRequest}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[var(--ink-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--surface-panel)] transition hover:opacity-90"
              >
                <Plus className="h-3 w-3" />
                Agregar solicitud
              </button>
            </div>

            <div className="space-y-1.5">
              {requests.map((req, index) => {
                const color = getProcessColor(req.colorIndex);
                return (
                  <div
                    key={req.id}
                    className="flex items-center gap-2 rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] px-2.5 py-1.5"
                  >
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${color.dotClass}`} />
                    <input
                      type="text"
                      value={req.name}
                      onChange={(e) =>
                        onUpdateRequest(index, { name: e.target.value })
                      }
                      aria-label={`Nombre solicitud ${index + 1}`}
                      className="min-w-0 flex-1 rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2 py-1 text-xs font-semibold text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
                    />
                    <input
                      type="number"
                      min={1}
                      value={Number.isNaN(req.sizeMB) ? "" : req.sizeMB}
                      onChange={(e) =>
                        onUpdateRequest(index, {
                          sizeMB:
                            e.target.value.trim() === ""
                              ? Number.NaN
                              : Number(e.target.value),
                        })
                      }
                      aria-label={`Tamaño solicitud ${req.name}`}
                      className="font-mono-code w-20 rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2 py-1 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
                    />
                    <span className="text-[11px] text-[var(--ink-secondary)]">MB</span>
                    <button
                      type="button"
                      onClick={() => onRemoveRequest(index)}
                      className="cursor-pointer rounded p-1 text-[var(--ink-secondary)] hover:text-rose-600"
                      title="Eliminar solicitud"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {mode === "variable" && (
            <button
              type="button"
              onClick={onCompact}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-[var(--accent-signal)] bg-transparent px-3.5 py-2 text-xs font-semibold text-[var(--accent-signal)] transition hover:bg-[var(--surface-subtle)]"
            >
              <Minimize2 className="h-4 w-4" />
              <span>Compactar espacios libres</span>
            </button>
          )}

          {validationError && (
            <div className="flex items-start gap-2 rounded-md border border-amber-400/70 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{validationError}</span>
            </div>
          )}
        </div>

        {/* Columna derecha: Mapa físico + Comparación + Traducción */}
        <div className="min-w-0 space-y-6 p-5 lg:col-span-7">
          {/* Cinta de lectura rápida */}
          <div className="grid grid-cols-2 divide-y divide-[var(--border-rule)] rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-3">
              <div className="text-[11px] text-[var(--ink-secondary)]">RAM ocupada</div>
              <div className="font-mono-code mt-0.5 text-sm font-bold text-[var(--ink-primary)]">
                {formatNumber(metrics.usedMB)} / {formatMB(metrics.totalRamMB)}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] text-[var(--ink-secondary)]">
                Libre ({metrics.freeHoleCount} {metrics.freeHoleCount === 1 ? "hueco" : "huecos"})
              </div>
              <div className="font-mono-code mt-0.5 text-sm font-bold text-[var(--accent-ok)]">
                {formatMB(metrics.freeMB)}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] text-[var(--ink-secondary)]">
                Frag. interna
              </div>
              <div className="font-mono-code mt-0.5 text-sm font-bold text-[var(--accent-alert)]">
                {formatMB(metrics.internalFragmentationMB)}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] text-[var(--ink-secondary)]">
                Frag. externa
              </div>
              <div className="font-mono-code mt-0.5 text-sm font-bold text-rose-600 dark:text-rose-400">
                {formatMB(metrics.externalFragmentationMB)}
              </div>
            </div>
          </div>

          {/* Mapa físico proporcional */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Distribución física en RAM: {selected.algorithmName}
              </h3>
              <span className="font-mono-code text-xs text-[var(--ink-secondary)]">
                Aprovechamiento: <strong className="text-[var(--ink-primary)]">{formatNumber(metrics.utilizationPct)}%</strong>
              </span>
            </div>

            <div className="flex min-h-24 w-full overflow-x-auto rounded-md border border-[var(--border-rule)] bg-[var(--surface-canvas)] p-1">
              {selected.blocks.map((block) => {
                const widthPct =
                  metrics.totalRamMB > 0
                    ? (block.sizeMB / metrics.totalRamMB) * 100
                    : 0;
                const color = getProcessColor(block.colorIndex);
                const wastePct =
                  block.internalWasteMB && block.sizeMB > 0
                    ? (block.internalWasteMB / block.sizeMB) * 100
                    : 0;

                return (
                  <motion.div
                    layout
                    key={block.id}
                    style={{ width: `${Math.max(widthPct, 4)}%` }}
                    title={`${block.label}: ${block.sizeMB} MB [${block.startAddr} - ${block.startAddr + block.sizeMB}]`}
                    className={`relative flex flex-col justify-between overflow-hidden rounded border px-2 py-2 text-[11px] ${
                      block.type === "free"
                        ? "free-stripes border-dashed border-slate-400/70 text-[var(--ink-secondary)] dark:border-slate-600"
                        : block.type === "os"
                        ? "border-slate-900 bg-slate-900 text-white dark:border-slate-700 dark:bg-slate-800"
                        : color.blockClass
                    }`}
                  >
                    <span className="truncate font-bold">{block.label}</span>
                    <span className="font-mono-code text-[10px] opacity-90">
                      {block.sizeMB} MB
                    </span>
                    {wastePct > 0 && (
                      <div
                        style={{ width: `${wastePct}%` }}
                        title={`Desperdicio interno: ${block.internalWasteMB} MB`}
                        className="waste-stripes absolute inset-y-0 right-0 border-l border-amber-500/80"
                      />
                    )}
                  </motion.div>
                );
              })}
            </div>

            <div className="grid gap-1.5 sm:grid-cols-2">
              {selected.blocks.map((block) => (
                <div
                  key={`addr-${block.id}`}
                  className="flex items-center justify-between rounded border border-[var(--border-rule)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs"
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="font-mono-code text-[11px] text-[var(--ink-secondary)]">
                      [{String(block.startAddr).padStart(4, "0")}–
                      {String(block.startAddr + block.sizeMB - 1).padStart(4, "0")}]
                    </span>
                    <span className="truncate font-semibold text-[var(--ink-primary)]">
                      {block.label}
                    </span>
                  </div>
                  <span className="font-mono-code shrink-0 text-[11px] font-semibold text-[var(--ink-secondary)]">
                    {block.sizeMB} MB
                    {block.internalWasteMB ? ` (${block.internalWasteMB} desp.)` : ""}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Tabla comparativa de estrategias */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-[var(--ink-primary)]">
              Comparativa entre estrategias de ajuste
            </h3>

            <div className="overflow-x-auto rounded-md border border-[var(--border-rule)]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-rule)] bg-[var(--surface-subtle)] font-semibold text-[var(--ink-secondary)]">
                    <th className="px-3 py-2.5">Algoritmo</th>
                    <th className="px-3 py-2.5">Bloque elegido</th>
                    <th className="px-3 py-2.5 text-right">Restante</th>
                    <th className="px-3 py-2.5 text-right">Asignados</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-rule)]">
                  {orderedComparison.map((res) => {
                    const first = res.decisions[0];
                    const isCurrent = res.algorithm === algorithm;
                    return (
                      <tr
                        key={res.algorithm}
                        onClick={() => onSelectAlgorithm(res.algorithm)}
                        className={`cursor-pointer transition-colors ${
                          isCurrent
                            ? "bg-blue-50/70 dark:bg-blue-950/30"
                            : "hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        <td className="px-3 py-2.5 font-semibold text-[var(--ink-primary)]">
                          {res.algorithmName}
                        </td>
                        <td className="px-3 py-2.5 text-[var(--ink-secondary)]">
                          {first
                            ? first.allocated
                              ? `${first.chosenBlockSizeMB} MB (${first.chosenBlockLabel})`
                              : "No cabe en ningún hueco"
                            : "Sin solicitudes"}
                        </td>
                        <td className="font-mono-code px-3 py-2.5 text-right font-semibold text-[var(--accent-signal)]">
                          {first && first.remainingMB !== null
                            ? `${first.remainingMB} MB`
                            : "-"}
                        </td>
                        <td className="font-mono-code px-3 py-2.5 text-right">
                          {res.metrics.allocatedCount}/{res.decisions.length}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {selected.decisions.length > 0 && (
              <div className="space-y-1.5">
                {selected.decisions.map((d) => (
                  <div
                    key={d.requestId}
                    className={`flex items-start gap-2 rounded-md border px-3 py-2 text-xs ${
                      d.allocated
                        ? "border-teal-300/70 bg-teal-50/60 text-teal-950 dark:border-teal-800/70 dark:bg-teal-950/30 dark:text-teal-200"
                        : "border-rose-300/70 bg-rose-50/70 text-rose-950 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200"
                    }`}
                  >
                    {d.allocated ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-ok)]" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    )}
                    <div>
                      <span className="font-bold">
                        {d.requestName} ({d.requestedMB} MB):
                      </span>{" "}
                      {d.reason}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Traducción y analogía */}
          <div className="grid gap-4 border-t border-[var(--border-rule)] pt-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--ink-primary)]">
                Traducción física (Base + desplazamiento)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedQueryId}
                  onChange={(e) => onQueryBlockChange(e.target.value)}
                  className="min-w-0 flex-1 rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2 py-1.5 text-xs text-[var(--ink-primary)]"
                >
                  {occupiedBlocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label} (Base {b.startAddr})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  value={Number.isNaN(queryOffset) ? "" : queryOffset}
                  onChange={(e) =>
                    onQueryOffsetChange(
                      e.target.value.trim() === ""
                        ? 0
                        : Number(e.target.value)
                    )
                  }
                  aria-label="Desplazamiento contiguo"
                  className="font-mono-code w-20 rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2 py-1.5 text-xs text-[var(--ink-primary)]"
                />
              </div>
              <p
                className={`font-mono-code text-xs font-semibold ${
                  addressCheck.valid
                    ? "text-[var(--accent-ok)]"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {addressCheck.message}
              </p>
            </div>

            <div className="rounded-md bg-[var(--surface-readout)] p-3.5 text-slate-100">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                <Car className="h-4 w-4" />
                <span>Analogía del estacionamiento</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                Un vehículo largo requiere plazas contiguas: aunque existan suficientes espacios libres dispersos, no puede estacionar si no están juntos.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
