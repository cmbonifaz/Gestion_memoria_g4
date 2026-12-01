"use client";

import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  GitBranch,
  Grid,
  Layers,
  SquareStack,
} from "lucide-react";
import { TechniqueId } from "@/models/types";

interface TechniqueTabsProps {
  activeTab: TechniqueId;
  onSelectTab: (tab: TechniqueId) => void;
}

const TABS: {
  id: TechniqueId;
  label: string;
  shortLabel: string;
  icon: typeof Layers;
}[] = [
  { id: "contiguous", label: "Memoria contigua", shortLabel: "Contigua", icon: SquareStack },
  { id: "swapping", label: "Intercambio (Swapping)", shortLabel: "Swapping", icon: ArrowLeftRight },
  { id: "paging", label: "Paginación", shortLabel: "Paginación", icon: Grid },
  { id: "segmentation", label: "Segmentación", shortLabel: "Segmentación", icon: Layers },
  { id: "combined", label: "Paginación combinada", shortLabel: "Combinada", icon: GitBranch },
];

export function TechniqueTabs({ activeTab, onSelectTab }: TechniqueTabsProps) {
  return (
    <nav
      aria-label="Técnicas de gestión de memoria"
      className="mb-6 border-b border-[var(--border-rule)]"
    >
      <div className="flex flex-wrap gap-1 sm:gap-2">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative cursor-pointer px-3 py-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-signal)] sm:px-4 sm:text-sm ${
                active
                  ? "text-[var(--accent-signal)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">{tab.label}</span>
                <span className="md:hidden">{tab.shortLabel}</span>
              </span>
              {active && (
                <motion.span
                  layoutId="active-memory-underline"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-x-0 -bottom-px h-0.5 bg-[var(--accent-signal)]"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
