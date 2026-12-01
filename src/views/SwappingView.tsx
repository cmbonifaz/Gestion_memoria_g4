"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  HardDrive,
  MemoryStick,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { getProcessColor } from "@/models/colors";
import { SWAPPING_PRESETS } from "@/models/presets";
import { SwapPolicy, SwappingMetrics, SwappingState } from "@/models/types";
import { formatGB, formatNumber } from "./format";

interface SwappingViewProps {
  presetId: string;
  state: SwappingState;
  metrics: SwappingMetrics;
  pendingName: string;
  pendingSizeGB: number;
  onSelectPreset: (id: string) => void;
  onTotalRamChange: (ramGB: number) => void;
  onPolicyChange: (policy: SwapPolicy) => void;
  onPendingNameChange: (name: string) => void;
  onPendingSizeChange: (sizeGB: number) => void;
  onEnterProcess: () => void;
  onSwapOut: (id: string) => void;
  onSwapIn: (id: string) => void;
  onToggleActive: (id: string) => void;
  onRemoveProcess: (id: string) => void;
}

export function SwappingView({
  presetId,
  state,
  metrics,
  pendingName,
  pendingSizeGB,
  onSelectPreset,
  onTotalRamChange,
  onPolicyChange,
  onPendingNameChange,
  onPendingSizeChange,
  onEnterProcess,
  onSwapOut,
  onSwapIn,
  onToggleActive,
  onRemoveProcess,
}: SwappingViewProps) {
  const ramProcesses = state.processes.filter((p) => p.location === "ram");
  const diskProcesses = state.processes.filter((p) => p.location === "disk");

  return (
    <section className="overflow-hidden rounded-lg border border-[var(--border-rule)] bg-[var(--surface-panel)]">
      {/* Barra superior de escenarios */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-rule)] bg-[var(--surface-subtle)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-[var(--ink-secondary)]">
            Escenarios:
          </span>
          {SWAPPING_PRESETS.map((preset) => {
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
              presetId === "custom-os" ? SWAPPING_PRESETS[0].id : presetId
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
        {/* Panel izquierdo */}
        <div className="min-w-0 space-y-5 p-5 lg:col-span-5">
          <div>
            <h2 className="text-lg font-bold text-[var(--ink-primary)]">
              Intercambio (Swapping)
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Traslada procesos completos entre RAM y almacenamiento secundario cuando la memoria se agota.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-semibold text-[var(--ink-secondary)]">
              <span>RAM total (GB)</span>
              <input
                type="number"
                min={1}
                step={1}
                value={state.totalRamGB}
                onChange={(e) => onTotalRamChange(Number(e.target.value))}
                className="font-mono-code w-full rounded-md border border-[var(--border-rule)] bg-[var(--surface-panel)] px-3 py-2 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
              />
            </label>

            <label className="space-y-1 text-xs font-semibold text-[var(--ink-secondary)]">
              <span>Criterio de víctima</span>
              <select
                value={state.policy}
                onChange={(e) => onPolicyChange(e.target.value as SwapPolicy)}
                className="w-full rounded-md border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2.5 py-2 text-xs font-medium text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
              >
                <option value="inactive-lru">Inactivo o más antiguo</option>
                <option value="fifo">Orden de entrada (FIFO)</option>
                <option value="largest">Mayor tamaño en RAM</option>
              </select>
            </label>
          </div>

          {/* Ingresar nuevo proceso */}
          <div className="space-y-2.5 rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] p-3.5">
            <div className="text-xs font-bold text-[var(--ink-primary)]">
              Ingresar nuevo proceso a RAM
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={pendingName}
                onChange={(e) => onPendingNameChange(e.target.value)}
                placeholder="Nombre del proceso"
                className="min-w-0 flex-1 rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
              />
              <input
                type="number"
                min={1}
                step={0.5}
                value={pendingSizeGB}
                onChange={(e) => onPendingSizeChange(Number(e.target.value))}
                className="font-mono-code w-20 rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2 py-1.5 text-xs font-bold text-[var(--ink-primary)] outline-none focus:border-[var(--accent-signal)]"
              />
              <span className="self-center text-xs font-medium text-[var(--ink-secondary)]">
                GB
              </span>
            </div>
            <button
              type="button"
              onClick={onEnterProcess}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[var(--accent-signal)] px-3.5 py-2 text-xs font-semibold text-white transition hover:opacity-90 dark:text-slate-950"
            >
              <Plus className="h-4 w-4" />
              <span>
                Cargar {pendingName || "Proceso"} ({pendingSizeGB} GB)
              </span>
            </button>
          </div>

          {/* Lista de procesos */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
              Procesos registrados ({state.processes.length})
            </h3>
            <div className="divide-y divide-[var(--border-rule)] rounded-md border border-[var(--border-rule)]">
              {state.processes.map((proc) => {
                const color = getProcessColor(proc.colorIndex);
                return (
                  <div
                    key={proc.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${color.dotClass}`} />
                      <span className="truncate font-semibold text-[var(--ink-primary)]">
                        {proc.name}
                      </span>
                      <span className="font-mono-code shrink-0 text-[var(--ink-secondary)]">
                        {formatGB(proc.sizeGB)}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {proc.location === "ram" ? (
                        <button
                          type="button"
                          onClick={() => onToggleActive(proc.id)}
                          className={`cursor-pointer rounded px-2 py-0.5 text-[11px] font-bold transition ${
                            proc.active
                              ? "bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                          }`}
                          title="Cambiar entre activo e inactivo"
                        >
                          {proc.active ? "Activo" : "Inactivo"}
                        </button>
                      ) : (
                        <span className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
                          En disco
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => onRemoveProcess(proc.id)}
                        className="cursor-pointer rounded p-1 text-[var(--ink-secondary)] hover:text-rose-600"
                        title={`Eliminar ${proc.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Panel derecho */}
        <div className="min-w-0 space-y-6 p-5 lg:col-span-7">
          {/* Cinta métrica */}
          <div className="grid grid-cols-2 divide-y divide-[var(--border-rule)] rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-3">
              <div className="text-[11px] text-[var(--ink-secondary)]">RAM ocupada</div>
              <div className="font-mono-code mt-0.5 text-sm font-bold text-[var(--ink-primary)]">
                {formatNumber(metrics.usedRamGB)} / {formatGB(metrics.totalRamGB)}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] text-[var(--ink-secondary)]">Demanda total</div>
              <div className="font-mono-code mt-0.5 text-sm font-bold text-[var(--accent-signal)]">
                {formatGB(metrics.totalRequiredGB)}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] text-[var(--ink-secondary)]">Swap Out / In</div>
              <div className="font-mono-code mt-0.5 text-sm font-bold text-[var(--accent-alert)]">
                {metrics.swapOutCount} / {metrics.swapInCount}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[11px] text-[var(--ink-secondary)]">Sobrecarga disco</div>
              <div className="font-mono-code mt-0.5 text-sm font-bold text-rose-600 dark:text-rose-400">
                {metrics.estimatedPenaltyMs} ms
              </div>
            </div>
          </div>

          {metrics.underPressure && (
            <div className="flex items-center gap-2 rounded-md border border-amber-400/70 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Presión de memoria: los procesos demandan{" "}
                <strong>{formatGB(metrics.totalRequiredGB)}</strong> frente a{" "}
                <strong>{formatGB(metrics.totalRamGB)}</strong> físicos disponibles.
              </span>
            </div>
          )}

          {/* Barra física de RAM */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-[var(--ink-secondary)]">
              <span>Ocupación actual de RAM</span>
              <span className="font-mono-code text-[var(--ink-primary)]">
                {formatNumber(metrics.ramUsagePct)}% ({formatGB(metrics.freeRamGB)} libres)
              </span>
            </div>
            <div className="flex h-8 w-full overflow-hidden rounded-md border border-[var(--border-rule)] bg-[var(--surface-canvas)] p-0.5">
              {ramProcesses.map((proc) => {
                const pct = (proc.sizeGB / Math.max(1, metrics.totalRamGB)) * 100;
                const color = getProcessColor(proc.colorIndex);
                return (
                  <motion.div
                    layout
                    key={`bar-${proc.id}`}
                    style={{ width: `${pct}%` }}
                    className={`flex items-center justify-center rounded border px-1.5 text-[11px] font-bold ${color.blockClass}`}
                  >
                    <span className="truncate">
                      {proc.name} ({proc.sizeGB} GB)
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Zonas RAM y Disco */}
          <div className="grid gap-4 md:grid-cols-11 md:items-stretch">
            <div className="rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] p-3.5 md:col-span-5">
              <div className="mb-3 flex items-center gap-1.5 text-xs font-bold text-[var(--accent-signal)]">
                <MemoryStick className="h-4 w-4" />
                <span>Memoria RAM ({formatGB(metrics.usedRamGB)})</span>
              </div>
              <div className="space-y-2">
                {ramProcesses.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--ink-secondary)]">
                    RAM sin procesos asignados
                  </p>
                ) : (
                  ramProcesses.map((proc) => {
                    const color = getProcessColor(proc.colorIndex);
                    return (
                      <motion.div
                        layout
                        key={proc.id}
                        className="flex items-center justify-between gap-2 rounded border border-[var(--border-rule)] bg-[var(--surface-panel)] p-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={`h-2 w-2 rounded-full ${color.dotClass}`} />
                            <span className="truncate text-xs font-bold text-[var(--ink-primary)]">
                              {proc.name}
                            </span>
                          </div>
                          <div className="font-mono-code mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                            {formatGB(proc.sizeGB)} | {proc.active ? "Activo" : "Inactivo"}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSwapOut(proc.id)}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-[var(--border-rule)] bg-[var(--surface-subtle)] px-2 py-1 text-[11px] font-semibold text-[var(--accent-alert)] hover:border-[var(--accent-alert)]"
                        >
                          <ArrowUpFromLine className="h-3 w-3" />
                          Sacar
                        </button>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex flex-row items-center justify-center gap-1.5 py-1 text-center md:col-span-1 md:flex-col">
              <ArrowLeftRight className="h-4 w-4 text-[var(--accent-alert)]" />
              <span className="text-[11px] font-semibold text-[var(--ink-secondary)]">
                Swap
              </span>
            </div>

            <div className="rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] p-3.5 md:col-span-5">
              <div className="mb-3 flex items-center gap-1.5 text-xs font-bold text-[var(--ink-primary)]">
                <HardDrive className="h-4 w-4 text-[var(--accent-alert)]" />
                <span>Partición en disco ({formatGB(metrics.diskUsedGB)})</span>
              </div>
              <div className="space-y-2">
                {diskProcesses.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--ink-secondary)]">
                    Sin procesos en disco
                  </p>
                ) : (
                  diskProcesses.map((proc) => {
                    const color = getProcessColor(proc.colorIndex);
                    return (
                      <motion.div
                        layout
                        key={proc.id}
                        className="flex items-center justify-between gap-2 rounded border border-dashed border-[var(--border-rule)] bg-[var(--surface-panel)] p-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={`h-2 w-2 rounded-full ${color.dotClass}`} />
                            <span className="truncate text-xs font-bold text-[var(--ink-primary)]">
                              {proc.name}
                            </span>
                          </div>
                          <div className="font-mono-code mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                            {formatGB(proc.sizeGB)} | Suspendido
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSwapIn(proc.id)}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border border-[var(--border-rule)] bg-[var(--surface-subtle)] px-2 py-1 text-[11px] font-semibold text-[var(--accent-signal)] hover:border-[var(--accent-signal)]"
                        >
                          <ArrowDownToLine className="h-3 w-3" />
                          Traer
                        </button>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Historial */}
          <div className="space-y-2 border-t border-[var(--border-rule)] pt-4">
            <h3 className="text-sm font-bold text-[var(--ink-primary)]">
              Registro de movimientos
            </h3>
            {state.events.length === 0 ? (
              <p className="rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
                Carga un nuevo proceso o mueve uno entre RAM y disco para ver el historial de intercambio.
              </p>
            ) : (
              <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                {state.events.map((evt) => (
                  <div
                    key={evt.id}
                    className={`rounded-md border px-3 py-2 text-xs ${
                      evt.type === "error"
                        ? "border-rose-300 bg-rose-50 text-rose-950 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200"
                        : evt.type === "swap-out"
                        ? "border-amber-300 bg-amber-50/70 text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/30 dark:text-amber-200"
                        : "border-[var(--border-rule)] bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                    }`}
                  >
                    <div className="font-semibold">
                      Paso {evt.step}: {evt.message}
                    </div>
                    <div className="font-mono-code mt-1 text-[11px] text-[var(--ink-secondary)]">
                      Antes: {evt.beforeRamSummary} | Después: {evt.afterRamSummary}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
