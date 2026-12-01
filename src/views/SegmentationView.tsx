"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { getProcessColor } from "@/models/colors";
import { SEGMENTATION_PRESETS } from "@/models/presets";
import {
  SegmentPermission,
  SegmentationConfig,
  SegmentationTranslationResult,
} from "@/models/types";
import { formatNumber } from "./format";

interface SegmentationViewProps {
  presetId: string;
  config: SegmentationConfig;
  validationError: string | null;
  result: SegmentationTranslationResult;
  onSelectPreset: (id: string) => void;
  onQueryChange: (field: "querySegmentId" | "queryOffset", value: number) => void;
  onAddSegment: () => void;
  onUpdateSegment: (
    index: number,
    patch: Partial<{
      name: string;
      base: number;
      limit: number;
      permission: SegmentPermission;
    }>
  ) => void;
  onRemoveSegment: (index: number) => void;
}

export function SegmentationView({
  presetId,
  config,
  validationError,
  result,
  onSelectPreset,
  onQueryChange,
  onAddSegment,
  onUpdateSegment,
  onRemoveSegment,
}: SegmentationViewProps) {
  return (
    <section className="overflow-hidden rounded-lg border border-[var(--border-rule)] bg-[var(--surface-panel)]">
      {/* Barra superior de escenarios */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] bg-[var(--surface-subtle)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-[var(--ink-secondary)]">
            Escenarios:
          </span>
          {SEGMENTATION_PRESETS.map((preset) => {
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
          onClick={() => onSelectPreset(presetId)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-canvas)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Restaurar</span>
        </button>
      </div>

      {/* Banco de trabajo */}
      <div className="grid divide-y divide-[var(--border-rule)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Columna izquierda */}
        <div className="min-w-0 space-y-5 p-5 lg:col-span-5">
          <div>
            <h2 className="text-lg font-bold text-[var(--ink-primary)]">
              Segmentación
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Organiza el programa en segmentos lógicos de tamaño variable con verificación estricta de base y límite.
            </p>
          </div>

          <div className="space-y-2 rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] p-3.5">
            <div className="text-xs font-bold text-[var(--ink-primary)]">
              Dirección lógica (s, d)
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-semibold text-[var(--ink-secondary)]">
                <span>Segmento (s)</span>
                <select
                  value={config.querySegmentId}
                  onChange={(e) =>
                    onQueryChange("querySegmentId", Number(e.target.value))
                  }
                  className="w-full rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2.5 py-2 text-xs font-bold text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
                >
                  {config.segments.map((seg) => (
                    <option key={seg.id} value={seg.id}>
                      Seg {seg.id} ({seg.name})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-semibold text-[var(--accent-signal)]">
                <span>Desplazamiento (d)</span>
                <input
                  type="number"
                  min={0}
                  value={
                    Number.isNaN(config.queryOffset) ? "" : config.queryOffset
                  }
                  onChange={(e) =>
                    onQueryChange(
                      "queryOffset",
                      e.target.value.trim() === ""
                        ? Number.NaN
                        : Number(e.target.value)
                    )
                  }
                  className="font-mono-code w-full rounded border border-[var(--accent-signal)] bg-[var(--surface-panel)] px-3 py-2 text-sm font-bold text-[var(--ink-primary)] outline-none"
                />
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
                Tabla de segmentos
              </h3>
              <button
                type="button"
                onClick={onAddSegment}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[var(--ink-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--surface-panel)] hover:opacity-90"
              >
                <Plus className="h-3 w-3" />
                Agregar segmento
              </button>
            </div>

            <div className="overflow-x-auto rounded-md border border-[var(--border-rule)]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-rule)] bg-[var(--surface-subtle)] font-semibold text-[var(--ink-secondary)]">
                    <th className="px-2 py-2">Seg</th>
                    <th className="px-2 py-2">Función</th>
                    <th className="px-2 py-2">Base</th>
                    <th className="px-2 py-2">Límite</th>
                    <th className="px-2 py-2">Perm.</th>
                    <th className="w-8 px-1 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-rule)]">
                  {config.segments.map((seg, index) => {
                    const color = getProcessColor(seg.colorIndex);
                    const isSelected = seg.id === config.querySegmentId;
                    return (
                      <tr
                        key={seg.id}
                        className={
                          isSelected ? "bg-blue-50/70 dark:bg-blue-950/30" : ""
                        }
                      >
                        <td className="px-2 py-1.5">
                          <span
                            className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-bold ${color.badgeClass}`}
                          >
                            {seg.id}
                          </span>
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            value={seg.name}
                            onChange={(e) =>
                              onUpdateSegment(index, { name: e.target.value })
                            }
                            aria-label={`Nombre segmento ${seg.id}`}
                            className="w-24 rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2 py-1 text-xs font-medium text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="number"
                            min={0}
                            value={Number.isNaN(seg.base) ? "" : seg.base}
                            onChange={(e) =>
                              onUpdateSegment(index, {
                                base:
                                  e.target.value.trim() === ""
                                    ? Number.NaN
                                    : Number(e.target.value),
                              })
                            }
                            aria-label={`Base segmento ${seg.id}`}
                            className="font-mono-code w-16 rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-1.5 py-1 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="number"
                            min={1}
                            value={Number.isNaN(seg.limit) ? "" : seg.limit}
                            onChange={(e) =>
                              onUpdateSegment(index, {
                                limit:
                                  e.target.value.trim() === ""
                                    ? Number.NaN
                                    : Number(e.target.value),
                              })
                            }
                            aria-label={`Límite segmento ${seg.id}`}
                            className="font-mono-code w-16 rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-1.5 py-1 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <select
                            value={seg.permission}
                            onChange={(e) =>
                              onUpdateSegment(index, {
                                permission: e.target.value as SegmentPermission,
                              })
                            }
                            className="font-mono-code rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-1 py-1 text-[11px] text-[var(--ink-primary)]"
                          >
                            <option value="R-X">R-X</option>
                            <option value="RW-">RW-</option>
                            <option value="R--">R--</option>
                            <option value="RWX">RWX</option>
                          </select>
                        </td>
                        <td className="px-1 py-1.5 text-center">
                          <button
                            type="button"
                            disabled={config.segments.length <= 1}
                            onClick={() => onRemoveSegment(index)}
                            className="cursor-pointer rounded p-1 text-[var(--ink-secondary)] hover:text-rose-600 disabled:opacity-30"
                            title={`Eliminar segmento ${seg.id}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {validationError && (
            <div className="flex items-start gap-2 rounded-md border border-amber-400/70 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{validationError}</span>
            </div>
          )}
        </div>

        {/* Columna derecha */}
        <div className="min-w-0 space-y-6 p-5 lg:col-span-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <div
              className={`rounded-md border p-4 ${
                result.status === "valid"
                  ? "border-teal-300/80 bg-teal-50/70 dark:border-teal-800/70 dark:bg-teal-950/30"
                  : "border-rose-300/80 bg-rose-50/70 dark:border-rose-900/70 dark:bg-rose-950/30"
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold">
                {result.status === "valid" ? (
                  <>
                    <ShieldCheck className="h-4 w-4 text-[var(--accent-ok)]" />
                    <span className="text-[var(--accent-ok)]">
                      Acceso dentro del límite
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                    <span className="text-rose-700 dark:text-rose-300">
                      Fallo de protección
                    </span>
                  </>
                )}
              </div>
              <p className="font-mono-code mt-2 text-xs font-semibold text-[var(--ink-primary)]">
                Desplazamiento &lt; Límite_Segmento
              </p>
              <p className="font-mono-code mt-1 text-xs text-[var(--ink-secondary)]">
                {result.segment
                  ? `${result.offset} < ${result.segment.limit} (${
                      result.status === "valid" ? "válido" : "inválido"
                    })`
                  : "Segmento inexistente"}
              </p>
            </div>

            <div className="rounded-md bg-[var(--surface-readout)] p-4 text-slate-100">
              <div className="text-xs font-bold text-sky-300">
                Cálculo de dirección física
              </div>
              <div className="font-mono-code mt-2 space-y-1 text-xs text-slate-200">
                {result.steps.map((s, idx) => (
                  <div key={idx}>{s}</div>
                ))}
              </div>
              <div className="mt-2.5 border-t border-slate-800 pt-2">
                {result.status === "valid" ? (
                  <div className="font-mono-code flex items-center gap-1.5 text-base font-bold text-orange-400">
                    <CheckCircle2 className="h-4 w-4 text-teal-400" />
                    <span>DF = {result.physicalAddress}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-400">
                    <XCircle className="h-4 w-4 shrink-0" />
                    <span>{result.errorMessage}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {result.hasOverlaps && (
            <div className="flex items-center gap-2 rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                Dos o más segmentos se solapan en el espacio físico de RAM.
              </span>
            </div>
          )}

          {/* Mapa físico */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Ubicación en memoria física y huecos externos
              </h3>
              <span className="font-mono-code text-xs text-[var(--ink-secondary)]">
                Huecos libres: <strong className="text-[var(--ink-primary)]">{result.gapCount}</strong> (
                {formatNumber(result.externalFreeGapsBytes)} unidades)
              </span>
            </div>

            <div className="space-y-1.5">
              {result.intervals.map((item, idx) => {
                const color = getProcessColor(item.colorIndex);
                const isActiveSeg =
                  item.kind === "segment" &&
                  item.segmentId === config.querySegmentId;

                return (
                  <div
                    key={`${item.label}-${idx}`}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-2 text-xs transition ${
                      item.kind === "free"
                        ? "free-stripes border-dashed border-[var(--border-rule)] text-[var(--ink-secondary)]"
                        : isActiveSeg
                        ? `${color.blockClass} ring-2 ${color.ringClass}`
                        : "border-[var(--border-rule)] bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-code rounded bg-black/10 px-1.5 py-0.5 text-[11px] font-bold dark:bg-white/10">
                        [{item.start}–{item.end - 1}]
                      </span>
                      <span className="font-bold">{item.label}</span>
                      {item.overlap && (
                        <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Solapado
                        </span>
                      )}
                    </div>
                    <div className="font-mono-code flex items-center gap-3 text-[11px]">
                      <span>Límite: {item.size}</span>
                      {isActiveSeg && result.status === "valid" && (
                        <span className="rounded bg-white px-2 py-0.5 font-bold text-slate-900">
                          DF = {result.physicalAddress}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
