"use client";

import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  GitBranch,
  Plus,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { getProcessColor } from "@/models/colors";
import { COMBINED_PRESETS } from "@/models/presets";
import { CombinedConfig, CombinedTranslationResult } from "@/models/types";
import { formatBytes } from "./format";

interface CombinedViewProps {
  presetId: string;
  config: CombinedConfig;
  validationError: string | null;
  result: CombinedTranslationResult;
  onSelectPreset: (id: string) => void;
  onFieldChange: (
    field:
      | "pageSize"
      | "totalFrames"
      | "querySegmentId"
      | "queryPageNumber"
      | "queryOffset",
    value: number
  ) => void;
  onUpdatePage: (
    segmentId: number,
    pageNumber: number,
    patch: { frameNumber?: number | null; present?: boolean }
  ) => void;
  onAddPage: (segmentId: number) => void;
}

export function CombinedView({
  presetId,
  config,
  validationError,
  result,
  onSelectPreset,
  onFieldChange,
  onUpdatePage,
  onAddPage,
}: CombinedViewProps) {
  const activeSegment =
    config.segments.find((s) => s.id === config.querySegmentId) ??
    config.segments[0];

  return (
    <section className="overflow-hidden rounded-lg border border-[var(--border-rule)] bg-[var(--surface-panel)]">
      {/* Barra superior de escenarios */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] bg-[var(--surface-subtle)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-[var(--ink-secondary)]">
            Escenarios:
          </span>
          {COMBINED_PRESETS.map((preset) => {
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
              Paginación con segmentación combinada
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Nivel lógico organizado en segmentos variables y nivel físico paginado por cada segmento.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-semibold text-[var(--ink-secondary)]">
              <span>Tamaño de página (B)</span>
              <input
                type="number"
                min={1}
                value={Number.isNaN(config.pageSize) ? "" : config.pageSize}
                onChange={(e) =>
                  onFieldChange(
                    "pageSize",
                    e.target.value.trim() === ""
                      ? Number.NaN
                      : Number(e.target.value)
                  )
                }
                className="font-mono-code w-full rounded-md border border-[var(--border-rule)] bg-[var(--surface-panel)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
              />
            </label>

            <label className="space-y-1 text-xs font-semibold text-[var(--ink-secondary)]">
              <span>Marcos totales en RAM</span>
              <input
                type="number"
                min={1}
                value={
                  Number.isNaN(config.totalFrames) ? "" : config.totalFrames
                }
                onChange={(e) =>
                  onFieldChange(
                    "totalFrames",
                    e.target.value.trim() === ""
                      ? Number.NaN
                      : Number(e.target.value)
                  )
                }
                className="font-mono-code w-full rounded-md border border-[var(--border-rule)] bg-[var(--surface-panel)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
              />
            </label>
          </div>

          {/* Consulta (s, p, d) */}
          <div className="space-y-2 rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] p-3.5">
            <div className="text-xs font-bold text-[var(--ink-primary)]">
              Dirección lógica (s, p, d)
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1 text-[11px] font-semibold text-[var(--ink-secondary)]">
                <span>Segmento (s)</span>
                <select
                  value={config.querySegmentId}
                  onChange={(e) =>
                    onFieldChange("querySegmentId", Number(e.target.value))
                  }
                  className="w-full rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2 py-1.5 text-xs font-bold text-[var(--ink-primary)]"
                >
                  {config.segments.map((seg) => (
                    <option key={seg.id} value={seg.id}>
                      {seg.id} ({seg.name})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[11px] font-semibold text-[var(--ink-secondary)]">
                <span>Página (p)</span>
                <input
                  type="number"
                  min={0}
                  value={
                    Number.isNaN(config.queryPageNumber)
                      ? ""
                      : config.queryPageNumber
                  }
                  onChange={(e) =>
                    onFieldChange(
                      "queryPageNumber",
                      e.target.value.trim() === ""
                        ? Number.NaN
                        : Number(e.target.value)
                    )
                  }
                  className="font-mono-code w-full rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink-primary)]"
                />
              </label>

              <label className="space-y-1 text-[11px] font-semibold text-[var(--accent-signal)]">
                <span>Offset (d)</span>
                <input
                  type="number"
                  min={0}
                  value={
                    Number.isNaN(config.queryOffset) ? "" : config.queryOffset
                  }
                  onChange={(e) =>
                    onFieldChange(
                      "queryOffset",
                      e.target.value.trim() === ""
                        ? Number.NaN
                        : Number(e.target.value)
                    )
                  }
                  className="font-mono-code w-full rounded border border-[var(--accent-signal)] bg-[var(--surface-panel)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink-primary)]"
                />
              </label>
            </div>
          </div>

          {/* Segmentos y tablas internas */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
              Tabla de páginas por segmento
            </h3>
            {config.segments.map((seg) => {
              const color = getProcessColor(seg.colorIndex);
              const isActiveSeg = seg.id === config.querySegmentId;
              return (
                <div
                  key={seg.id}
                  className={`rounded-md border p-3 transition ${
                    isActiveSeg
                      ? "border-[var(--accent-signal)] bg-blue-50/40 dark:bg-blue-950/20"
                      : "border-[var(--border-rule)] bg-[var(--surface-subtle)]"
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${color.dotClass}`} />
                      <span className="text-xs font-bold text-[var(--ink-primary)]">
                        Segmento {seg.id}: {seg.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddPage(seg.id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-signal)]"
                    >
                      <Plus className="h-3 w-3" />
                      Página
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {seg.pages.map((page) => {
                      const isTarget =
                        isActiveSeg && page.pageNumber === config.queryPageNumber;
                      return (
                        <div
                          key={`${seg.id}-${page.pageNumber}`}
                          className={`flex items-center justify-between gap-1 rounded border px-2 py-1 text-[11px] ${
                            isTarget
                              ? "border-[var(--accent-signal)] bg-blue-100/70 dark:bg-blue-950/60"
                              : "border-[var(--border-rule)] bg-[var(--surface-panel)]"
                          }`}
                        >
                          <span className="font-mono-code font-bold text-[var(--ink-primary)]">
                            P{page.pageNumber}
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={Math.max(0, config.totalFrames - 1)}
                            disabled={!page.present}
                            value={
                              page.present && page.frameNumber !== null
                                ? page.frameNumber
                                : ""
                            }
                            onChange={(e) =>
                              onUpdatePage(seg.id, page.pageNumber, {
                                frameNumber:
                                  e.target.value.trim() === ""
                                    ? null
                                    : Number(e.target.value),
                              })
                            }
                            aria-label={`Marco seg ${seg.id} pág ${page.pageNumber}`}
                            className="font-mono-code w-10 rounded border border-[var(--border-rule)] bg-[var(--surface-subtle)] px-1 py-0.5 text-center text-[11px] font-bold text-[var(--ink-primary)]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePage(seg.id, page.pageNumber, {
                                present: !page.present,
                                frameNumber: !page.present
                                  ? page.frameNumber ?? 0
                                  : null,
                              })
                            }
                            title={page.present ? "En RAM" : "En disco"}
                            className={`cursor-pointer rounded px-1 py-0.5 text-[10px] font-bold ${
                              page.present
                                ? "bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                            }`}
                          >
                            {page.present ? "RAM" : "Disco"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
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
          {/* Flujo en 2 niveles */}
          <div className="grid gap-3 sm:grid-cols-5 sm:items-center">
            <div className="rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] p-3 text-center">
              <div className="text-[11px] font-semibold text-[var(--accent-signal)]">
                Tabla maestra
              </div>
              <div className="font-mono-code mt-1 text-xs font-bold text-[var(--ink-primary)]">
                Seg {config.querySegmentId}
              </div>
              <div className="text-[11px] text-[var(--ink-secondary)]">
                {activeSegment ? activeSegment.name : "-"}
              </div>
            </div>

            <div className="hidden justify-center sm:flex">
              <ArrowRight className="h-4 w-4 text-[var(--ink-secondary)]" />
            </div>

            <div className="rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] p-3 text-center">
              <div className="text-[11px] font-semibold text-[var(--accent-signal)]">
                Tabla de páginas
              </div>
              <div className="font-mono-code mt-1 text-xs font-bold text-[var(--ink-primary)]">
                Pág {config.queryPageNumber}
              </div>
              <div className="text-[11px] text-[var(--ink-secondary)]">
                {result.frameNumber !== null
                  ? `Marco ${result.frameNumber}`
                  : "Sin marco"}
              </div>
            </div>

            <div className="hidden justify-center sm:flex">
              <ArrowRight className="h-4 w-4 text-[var(--ink-secondary)]" />
            </div>

            <div className="rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] p-3 text-center">
              <div className="text-[11px] font-semibold text-[var(--accent-alert)]">
                RAM física
              </div>
              <div className="font-mono-code mt-1 text-xs font-bold text-[var(--ink-primary)]">
                {result.status === "valid"
                  ? `DF ${result.physicalAddress}`
                  : "Error"}
              </div>
              <div className="text-[11px] text-[var(--ink-secondary)]">
                d = {config.queryOffset}
              </div>
            </div>
          </div>

          {/* Solución paso a paso */}
          <div className="rounded-md bg-[var(--surface-readout)] p-4 text-slate-100">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                <GitBranch className="h-4 w-4" />
                <span>Resolución combinada</span>
              </div>
              <span className="font-mono-code text-[11px] text-slate-400">
                DF = (Marco × Tamaño_Página) + d
              </span>
            </div>

            <div className="font-mono-code space-y-1.5 text-xs sm:text-sm">
              {result.steps.map((step, i) => (
                <div key={i} className="text-slate-200">
                  {step}
                </div>
              ))}
            </div>

            <div className="mt-3.5 border-t border-slate-800 pt-3">
              {result.status === "valid" ? (
                <div className="font-mono-code flex items-center gap-2 text-base font-bold text-orange-400 sm:text-lg">
                  <CheckCircle2 className="h-5 w-5 text-teal-400" />
                  <span>Dirección física = {result.physicalAddress}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs font-bold text-rose-400 sm:text-sm">
                  <XCircle className="h-5 w-5 shrink-0" />
                  <span>{result.errorMessage}</span>
                </div>
              )}
            </div>
          </div>

          {/* Marcos físicos */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Marcos físicos en RAM ({result.usedFramesCount}/
                {config.totalFrames} ocupados)
              </h3>
              <span className="font-mono-code text-xs text-[var(--ink-secondary)]">
                Frag. interna:{" "}
                <strong className="text-[var(--ink-primary)]">
                  {formatBytes(result.totalInternalFragBytes)}
                </strong>
              </span>
            </div>

            {result.duplicateFrames.length > 0 && (
              <div className="flex items-center gap-2 rounded-md border border-amber-400/70 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  El marco <strong>{result.duplicateFrames.join(", ")}</strong>{" "}
                  está asignado a más de una página.
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: config.totalFrames }, (_, frame) => {
                const owner = result.frameOwners.find(
                  (o) => o.frameNumber === frame
                );
                const isTarget =
                  result.status === "valid" && result.frameNumber === frame;
                const color = owner ? getProcessColor(owner.colorIndex) : null;

                return (
                  <div
                    key={`cf-${frame}`}
                    className={`rounded border px-2.5 py-2 text-xs transition ${
                      isTarget
                        ? "border-orange-500 bg-orange-500 text-white"
                        : owner && color
                        ? `${color.badgeClass}`
                        : "free-stripes border-dashed border-[var(--border-rule)] text-[var(--ink-secondary)]"
                    }`}
                  >
                    <div className="font-mono-code text-[11px] font-bold">
                      Marco {frame}
                    </div>
                    <div className="truncate text-[11px]">
                      {owner
                        ? `S${owner.segmentId} (${owner.segmentName}) P${owner.pageNumber}`
                        : "Libre"}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-md bg-[var(--surface-readout)] p-4 text-slate-100">
            <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
              <Building2 className="h-4 w-4" />
              <span>Analogía de la biblioteca universitaria</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Cada departamento (segmento) organiza su colección en cajas idénticas (páginas) que pueden ubicarse en cualquier estante disponible de la memoria física.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
