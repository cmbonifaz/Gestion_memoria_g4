"use client";

import { motion } from "framer-motion";
import { CheckCircle2, XCircle } from "lucide-react";
import { MemoryComparisonSummary, TechniqueId } from "@/models/types";

interface ComparisonViewProps {
  comparison: MemoryComparisonSummary;
  onSelectTechnique: (id: TechniqueId) => void;
}

function FragBadge({ value }: { value: string }) {
  const lower = value.toLowerCase();
  if (lower === "no") {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-teal-100 px-2 py-0.5 text-[11px] font-semibold text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
        <CheckCircle2 className="h-3 w-3" />
        {value}
      </span>
    );
  }
  if (lower === "sí" || lower === "si") {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
        <XCircle className="h-3 w-3" />
        {value}
      </span>
    );
  }
  return (
    <span className="inline-flex rounded bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
      {value}
    </span>
  );
}

export function ComparisonView({
  comparison,
  onSelectTechnique,
}: ComparisonViewProps) {
  const { rows, formulas, conclusion } = comparison;

  return (
    <section className="space-y-6 border-t border-[var(--border-rule)] pt-8">
      <div>
        <h2 className="text-lg font-bold text-[var(--ink-primary)]">
          Comparación entre técnicas y fórmulas de traducción
        </h2>
        <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
          Resumen estructural y aprovechamiento calculado sobre los escenarios activos.
        </p>
      </div>

      {/* Tabla comparativa */}
      <div className="overflow-x-auto rounded-lg border border-[var(--border-rule)] bg-[var(--surface-panel)]">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-rule)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--ink-secondary)]">
              <th className="px-4 py-3">Técnica</th>
              <th className="px-4 py-3">Organización</th>
              <th className="px-4 py-3">Frag. externa</th>
              <th className="px-4 py-3">Frag. interna</th>
              <th className="px-4 py-3">Propósito principal</th>
              <th className="px-4 py-3">Estado actual</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-rule)]">
            {rows.map((row) => (
              <tr
                key={row.id}
                onClick={() => onSelectTechnique(row.id)}
                className="cursor-pointer transition-colors hover:bg-[var(--surface-subtle)]"
              >
                <td className="px-4 py-3 font-semibold text-[var(--accent-signal)]">
                  {row.shortName}
                </td>
                <td className="px-4 py-3 text-[var(--ink-primary)]">
                  {row.organization}
                </td>
                <td className="px-4 py-3">
                  <FragBadge value={row.externalFrag} />
                </td>
                <td className="px-4 py-3">
                  <FragBadge value={row.internalFrag} />
                </td>
                <td className="px-4 py-3 text-xs text-[var(--ink-secondary)]">
                  {row.purpose}
                </td>
                <td className="font-mono-code px-4 py-3 text-xs font-medium text-[var(--ink-primary)]">
                  {row.liveSummary}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Fórmulas + Eficiencia + Conclusión */}
      <div className="overflow-hidden rounded-lg border border-[var(--border-rule)] bg-[var(--surface-panel)]">
        <div className="grid divide-y divide-[var(--border-rule)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Fórmulas */}
          <div className="min-w-0 p-5 lg:col-span-5">
            <h3 className="mb-3 text-sm font-bold text-[var(--ink-primary)]">
              Fórmulas de traducción
            </h3>
            <div className="overflow-x-auto rounded-md border border-[var(--border-rule)]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-rule)] bg-[var(--surface-subtle)] font-semibold text-[var(--ink-secondary)]">
                    <th className="px-3 py-2">Técnica</th>
                    <th className="px-3 py-2">Dirección lógica</th>
                    <th className="px-3 py-2">Traducción física</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-rule)]">
                  {formulas.map((f) => (
                    <tr key={f.technique}>
                      <td className="px-3 py-2 font-semibold text-[var(--ink-primary)]">
                        {f.technique}
                      </td>
                      <td className="font-mono-code px-3 py-2 text-[var(--ink-secondary)]">
                        {f.logicalAddress}
                      </td>
                      <td className="font-mono-code px-3 py-2 font-semibold text-[var(--accent-signal)]">
                        {f.physicalTranslation}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Aprovechamiento */}
          <div className="min-w-0 p-5 lg:col-span-4">
            <h3 className="mb-3 text-sm font-bold text-[var(--ink-primary)]">
              Aprovechamiento en simulación (%)
            </h3>
            <div className="space-y-3">
              {rows.map((row) => (
                <div key={row.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-primary)]">
                    <span>{row.shortName}</span>
                    <span className="font-mono-code text-[11px] text-[var(--ink-secondary)]">
                      {row.efficiencyScore}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-sm bg-[var(--surface-subtle)]">
                    <motion.div
                      initial={false}
                      animate={{ width: `${Math.max(4, row.efficiencyScore)}%` }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                      className="h-full bg-[var(--accent-signal)]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Síntesis */}
          <div className="flex min-w-0 flex-col justify-between bg-[var(--surface-subtle)] p-5 lg:col-span-3">
            <div>
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Lectura de estado
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {conclusion}
              </p>
            </div>
            <p className="mt-4 border-t border-[var(--border-rule)] pt-2.5 text-[11px] text-[var(--ink-secondary)]">
              Selecciona cualquier fila superior para cambiar a esa técnica.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
