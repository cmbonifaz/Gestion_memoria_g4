"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Download,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { PAGING_PRESETS } from "@/models/presets";
import { PagingConfig, PagingTranslationResult } from "@/models/types";
import { formatBytes, formatNumber } from "./format";

interface PagingViewProps {
  presetId: string;
  config: PagingConfig;
  validationError: string | null;
  result: PagingTranslationResult;
  onSelectPreset: (id: string) => void;
  onFieldChange: (
    field: "pageSize" | "totalFrames" | "processSizeBytes" | "virtualAddress",
    value: number
  ) => void;
  onUpdateEntry: (
    pageNumber: number,
    patch: { frameNumber?: number | null; present?: boolean }
  ) => void;
  onResolvePageFault: (pageNumber: number) => void;
}

export function PagingView({
  presetId,
  config,
  validationError,
  result,
  onSelectPreset,
  onFieldChange,
  onUpdateEntry,
  onResolvePageFault,
}: PagingViewProps) {
  const handleNumeric = (
    field: "pageSize" | "totalFrames" | "processSizeBytes" | "virtualAddress",
    raw: string
  ) => {
    onFieldChange(field, raw.trim() === "" ? Number.NaN : Number(raw));
  };

  return (
    <section className="overflow-hidden rounded-lg border border-[var(--border-rule)] bg-[var(--surface-panel)]">
      {/* Barra superior de escenarios */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] bg-[var(--surface-subtle)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-[var(--ink-secondary)]">
            Escenarios:
          </span>
          {PAGING_PRESETS.map((preset) => {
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
              Paginación
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Divide la memoria virtual en páginas fijas y las mapea a marcos físicos no contiguos.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-semibold text-[var(--ink-secondary)]">
              <span>Tamaño de página (B)</span>
              <input
                type="number"
                min={1}
                value={Number.isNaN(config.pageSize) ? "" : config.pageSize}
                onChange={(e) => handleNumeric("pageSize", e.target.value)}
                className="font-mono-code w-full rounded-md border border-[var(--border-rule)] bg-[var(--surface-panel)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
              />
            </label>

            <label className="space-y-1 text-xs font-semibold text-[var(--ink-secondary)]">
              <span>Marcos físicos en RAM</span>
              <input
                type="number"
                min={1}
                value={Number.isNaN(config.totalFrames) ? "" : config.totalFrames}
                onChange={(e) => handleNumeric("totalFrames", e.target.value)}
                className="font-mono-code w-full rounded-md border border-[var(--border-rule)] bg-[var(--surface-panel)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
              />
            </label>

            <label className="space-y-1 text-xs font-semibold text-[var(--ink-secondary)]">
              <span>Tamaño del proceso (B)</span>
              <input
                type="number"
                min={1}
                value={
                  Number.isNaN(config.processSizeBytes)
                    ? ""
                    : config.processSizeBytes
                }
                onChange={(e) =>
                  handleNumeric("processSizeBytes", e.target.value)
                }
                className="font-mono-code w-full rounded-md border border-[var(--border-rule)] bg-[var(--surface-panel)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
              />
            </label>

            <label className="space-y-1 text-xs font-semibold text-[var(--accent-signal)]">
              <span>Dirección virtual (DV)</span>
              <input
                type="number"
                min={0}
                value={
                  Number.isNaN(config.virtualAddress)
                    ? ""
                    : config.virtualAddress
                }
                onChange={(e) => handleNumeric("virtualAddress", e.target.value)}
                className="font-mono-code w-full rounded-md border border-[var(--accent-signal)] bg-[var(--surface-subtle)] px-3 py-2 text-sm font-bold text-[var(--ink-primary)] outline-none"
              />
            </label>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
              Tabla de páginas
            </h3>
            <div className="overflow-x-auto rounded-md border border-[var(--border-rule)]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-rule)] bg-[var(--surface-subtle)] font-semibold text-[var(--ink-secondary)]">
                    <th className="px-3 py-2">Página</th>
                    <th className="px-3 py-2">Marco físico</th>
                    <th className="px-3 py-2 text-center">Ubicación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-rule)]">
                  {config.pageTable.map((entry) => {
                    const isActivePage = result.pageNumber === entry.pageNumber;
                    return (
                      <tr
                        key={entry.pageNumber}
                        className={
                          isActivePage
                            ? "bg-blue-50/70 dark:bg-blue-950/30"
                            : ""
                        }
                      >
                        <td className="font-mono-code px-3 py-2 font-bold text-[var(--ink-primary)]">
                          Página {entry.pageNumber}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min={0}
                            max={Math.max(0, config.totalFrames - 1)}
                            disabled={!entry.present}
                            value={
                              entry.present && entry.frameNumber !== null
                                ? entry.frameNumber
                                : ""
                            }
                            onChange={(e) =>
                              onUpdateEntry(entry.pageNumber, {
                                frameNumber:
                                  e.target.value.trim() === ""
                                    ? null
                                    : Number(e.target.value),
                              })
                            }
                            aria-label={`Marco de página ${entry.pageNumber}`}
                            className="font-mono-code w-20 rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2 py-1 text-xs text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)] disabled:bg-[var(--surface-subtle)] disabled:text-[var(--ink-secondary)]"
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateEntry(entry.pageNumber, {
                                present: !entry.present,
                                frameNumber: !entry.present
                                  ? entry.frameNumber ??
                                    entry.pageNumber % Math.max(1, config.totalFrames)
                                  : null,
                              })
                            }
                            className={`cursor-pointer rounded px-2.5 py-0.5 text-[11px] font-semibold transition ${
                              entry.present
                                ? "bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                            }`}
                          >
                            {entry.present ? "En RAM" : "En disco"}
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

          {result.metrics.duplicateFrames.length > 0 && (
            <div className="flex items-start gap-2 rounded-md border border-amber-400/70 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                El marco <strong>{result.metrics.duplicateFrames.join(", ")}</strong>{" "}
                está asignado a más de una página.
              </span>
            </div>
          )}
        </div>

        {/* Columna derecha */}
        <div className="min-w-0 space-y-6 p-5 lg:col-span-7">
          {/* Cinta métrica */}
          <div className="grid grid-cols-2 divide-y divide-[var(--border-rule)] rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-3">
              <div className="text-[11px] text-[var(--ink-secondary)]">Página (P)</div>
              <div className="font-mono-code mt-0.5 text-sm font-bold text-[var(--accent-signal)]">
                {result.pageNumber}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] text-[var(--ink-secondary)]">Desplazamiento (d)</div>
              <div className="font-mono-code mt-0.5 text-sm font-bold text-[var(--ink-primary)]">
                {result.offset} B
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] text-[var(--ink-secondary)]">Frag. interna</div>
              <div className="font-mono-code mt-0.5 text-sm font-bold text-[var(--accent-alert)]">
                {formatBytes(result.metrics.internalFragmentationBytes)}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] text-[var(--ink-secondary)]">Marcos usados</div>
              <div className="font-mono-code mt-0.5 text-sm font-bold text-[var(--accent-ok)]">
                {formatNumber(result.metrics.ramUtilizationPct)}%
              </div>
            </div>
          </div>

          {/* Lectura MMU de alto contraste */}
          <div className="rounded-md bg-[var(--surface-readout)] p-4 text-slate-100">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                <Cpu className="h-4 w-4" />
                <span>Traducción MMU paso a paso</span>
              </div>
              <span className="font-mono-code text-[11px] text-slate-400">
                DF = (Marco × Tamaño_Página) + Desplazamiento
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
                <div className="flex items-center gap-2 text-base font-bold text-orange-400 sm:text-lg">
                  <CheckCircle2 className="h-5 w-5 text-teal-400" />
                  <span className="font-mono-code">
                    Dirección física = {result.physicalAddress}
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-400 sm:text-sm">
                    <XCircle className="h-5 w-5 shrink-0" />
                    <span>{result.errorMessage}</span>
                  </div>
                  {result.status === "page-fault" && (
                    <button
                      type="button"
                      onClick={() => onResolvePageFault(result.pageNumber)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Cargar página {result.pageNumber} en RAM</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Mapeo visual Páginas a Marcos */}
          <div className="grid gap-4 md:grid-cols-11 md:items-start">
            <div className="rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] p-3 md:col-span-4">
              <div className="mb-2 text-xs font-bold text-[var(--accent-signal)]">
                Páginas virtuales
              </div>
              <div className="space-y-1.5">
                {config.pageTable.map((entry) => {
                  const selected = result.pageNumber === entry.pageNumber;
                  return (
                    <div
                      key={`vp-${entry.pageNumber}`}
                      className={`flex items-center justify-between rounded border px-2.5 py-2 text-xs font-semibold transition ${
                        selected
                          ? "border-[var(--accent-signal)] bg-[var(--accent-signal)] text-white dark:text-slate-950"
                          : "border-[var(--border-rule)] bg-[var(--surface-panel)] text-[var(--ink-primary)]"
                      }`}
                    >
                      <span>Página {entry.pageNumber}</span>
                      <span className="font-mono-code text-[11px] opacity-90">
                        {entry.present ? `Marco ${entry.frameNumber}` : "Disco"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="hidden items-center justify-center pt-10 md:col-span-1 md:flex">
              <ArrowRight className="h-4 w-4 text-[var(--ink-secondary)]" />
            </div>

            <div className="rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] p-3 md:col-span-6">
              <div className="mb-2 text-xs font-bold text-[var(--ink-primary)]">
                Marcos físicos ({config.totalFrames} bloques de {config.pageSize} B)
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {Array.from({ length: config.totalFrames }, (_, frame) => {
                  const owner = config.pageTable.find(
                    (p) => p.present && p.frameNumber === frame
                  );
                  const isTargetFrame = result.frameNumber === frame;
                  return (
                    <div
                      key={`frame-${frame}`}
                      className={`rounded border px-2.5 py-2 text-xs transition ${
                        isTargetFrame
                          ? "border-orange-500 bg-orange-500 text-white"
                          : owner
                          ? "border-teal-300 bg-teal-50 text-teal-950 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200"
                          : "free-stripes border-dashed border-[var(--border-rule)] text-[var(--ink-secondary)]"
                      }`}
                    >
                      <div className="font-mono-code text-[11px] font-bold">
                        Marco {frame}
                      </div>
                      <div className="text-[11px]">
                        {owner ? `Página ${owner.pageNumber}` : "Libre"}
                      </div>
                      <div className="font-mono-code text-[10px] opacity-80">
                        [{frame * config.pageSize}–
                        {(frame + 1) * config.pageSize - 1}]
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
