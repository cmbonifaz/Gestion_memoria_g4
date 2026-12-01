"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  Loader2,
  Monitor,
  RefreshCw,
  X,
} from "lucide-react";
import {
  mapSystemProcessesToContiguous,
  mapSystemProcessesToSwapping,
} from "@/models/systemMemoryMapper";
import {
  ContiguousRequest,
  SwapProcess,
  SystemMemoryProcess,
  SystemMemorySnapshot,
} from "@/models/types";
import { formatMB } from "./format";

interface SystemMemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportContiguous: (requests: ContiguousRequest[]) => void;
  onImportSwapping: (processes: SwapProcess[]) => void;
}

export function SystemMemoryModal({
  isOpen,
  onClose,
  onImportContiguous,
  onImportSwapping,
}: SystemMemoryModalProps) {
  const [snapshot, setSnapshot] = useState<SystemMemorySnapshot | null>(null);
  const [selectedPids, setSelectedPids] = useState<number[]>([]);
  const [targetTechnique, setTargetTechnique] = useState<
    "contiguous" | "swapping"
  >("contiguous");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMemory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/system-memory", { cache: "no-store" });
      const data = (await response.json()) as SystemMemorySnapshot & {
        error?: string;
      };
      if (!response.ok || data.error) {
        throw new Error(
          data.error || "No se pudo consultar la memoria RAM del sistema."
        );
      }
      setSnapshot(data);
      setSelectedPids(data.processes.slice(0, 5).map((p) => p.pid));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Error inesperado al consultar procesos del sistema operativo."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      void fetchMemory();
    }
  }, [isOpen, fetchMemory]);

  const togglePid = (pid: number) => {
    setSelectedPids((prev) => {
      if (prev.includes(pid)) {
        return prev.filter((item) => item !== pid);
      }
      if (prev.length >= 6) return prev;
      return [...prev, pid];
    });
  };

  const selectedProcesses: SystemMemoryProcess[] = (
    snapshot?.processes ?? []
  ).filter((p) => selectedPids.includes(p.pid));

  const handleConfirmImport = () => {
    if (selectedProcesses.length === 0) return;
    if (targetTechnique === "contiguous") {
      onImportContiguous(mapSystemProcessesToContiguous(selectedProcesses));
    } else {
      onImportSwapping(mapSystemProcessesToSwapping(selectedProcesses, 8));
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-[var(--border-rule)] bg-[var(--surface-panel)] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-rule)] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] text-[var(--accent-signal)]">
                  <Monitor className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[var(--ink-primary)]">
                    Lectura de memoria del sistema operativo
                  </h3>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Elige hasta 6 procesos reales para cargarlos en Memoria contigua o Intercambio.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar ventana"
                className="cursor-pointer rounded-md p-1.5 text-[var(--ink-secondary)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {snapshot && !loading && (
                <div className="grid grid-cols-3 divide-x divide-[var(--border-rule)] rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)]">
                  <div className="p-3">
                    <div className="text-[11px] text-[var(--ink-secondary)]">
                      RAM total
                    </div>
                    <div className="font-mono-code text-sm font-bold text-[var(--ink-primary)]">
                      {formatMB(snapshot.totalSystemRamMB)}
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="text-[11px] text-[var(--ink-secondary)]">
                      En uso
                    </div>
                    <div className="font-mono-code text-sm font-bold text-[var(--accent-signal)]">
                      {formatMB(snapshot.usedSystemRamMB)}
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="text-[11px] text-[var(--ink-secondary)]">
                      Disponible
                    </div>
                    <div className="font-mono-code text-sm font-bold text-[var(--accent-ok)]">
                      {formatMB(snapshot.freeSystemRamMB)}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-md border border-[var(--border-rule)] bg-[var(--surface-subtle)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setTargetTechnique("contiguous")}
                    className={`cursor-pointer rounded px-3 py-1 text-xs font-semibold transition ${
                      targetTechnique === "contiguous"
                        ? "bg-[var(--surface-panel)] text-[var(--ink-primary)] shadow-xs"
                        : "text-[var(--ink-secondary)]"
                    }`}
                  >
                    Cargar en Contigua
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetTechnique("swapping")}
                    className={`cursor-pointer rounded px-3 py-1 text-xs font-semibold transition ${
                      targetTechnique === "swapping"
                        ? "bg-[var(--surface-panel)] text-[var(--ink-primary)] shadow-xs"
                        : "text-[var(--ink-secondary)]"
                    }`}
                  >
                    Cargar en Intercambio
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void fetchMemory()}
                  disabled={loading}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-rule)] bg-[var(--surface-panel)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-subtle)] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                  <span>Actualizar</span>
                </button>
              </div>

              {loading ? (
                <div className="flex flex-col items-center justify-center py-12 text-sm text-[var(--ink-secondary)]">
                  <Loader2 className="mb-2 h-6 w-6 animate-spin text-[var(--accent-signal)]" />
                  <span>Consultando procesos activos...</span>
                </div>
              ) : error ? (
                <div className="flex items-start gap-2.5 rounded-md border border-rose-300 bg-rose-50 p-4 text-xs text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-semibold">Error de lectura</div>
                    <p className="mt-0.5">{error}</p>
                  </div>
                </div>
              ) : (
                <div className="overflow-hidden rounded-md border border-[var(--border-rule)]">
                  <table className="w-full border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border-rule)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--ink-secondary)]">
                        <th className="w-10 px-3 py-2.5 text-center">Sel.</th>
                        <th className="px-3 py-2.5">PID</th>
                        <th className="px-3 py-2.5">Proceso</th>
                        <th className="px-3 py-2.5 text-right">Memoria real</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-rule)]">
                      {(snapshot?.processes ?? []).map((proc) => {
                        const checked = selectedPids.includes(proc.pid);
                        return (
                          <tr
                            key={proc.pid}
                            onClick={() => togglePid(proc.pid)}
                            className={`cursor-pointer transition-colors ${
                              checked
                                ? "bg-blue-50/70 dark:bg-blue-950/30"
                                : "hover:bg-[var(--surface-subtle)]"
                            }`}
                          >
                            <td className="px-3 py-2 text-center">
                              <span
                                className={`inline-flex h-4 w-4 items-center justify-center rounded border ${
                                  checked
                                    ? "border-[var(--accent-signal)] bg-[var(--accent-signal)] text-white dark:text-slate-950"
                                    : "border-[var(--border-rule)] bg-[var(--surface-panel)]"
                                }`}
                              >
                                {checked && <Check className="h-3 w-3" />}
                              </span>
                            </td>
                            <td className="font-mono-code px-3 py-2 text-[var(--ink-secondary)]">
                              {proc.pid}
                            </td>
                            <td className="px-3 py-2 font-medium text-[var(--ink-primary)]">
                              {proc.name}
                            </td>
                            <td className="font-mono-code px-3 py-2 text-right font-semibold text-[var(--ink-primary)]">
                              {formatMB(proc.memoryMB)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-rule)] bg-[var(--surface-subtle)] px-5 py-3.5">
              <span className="text-xs text-[var(--ink-secondary)]">
                Seleccionados: <strong className="text-[var(--ink-primary)]">{selectedPids.length}</strong> de 6
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer rounded-md border border-[var(--border-rule)] bg-[var(--surface-panel)] px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:bg-[var(--surface-canvas)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={selectedProcesses.length === 0}
                  onClick={handleConfirmImport}
                  className="cursor-pointer rounded-md bg-[var(--accent-signal)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 dark:text-slate-950"
                >
                  Importar selección
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
