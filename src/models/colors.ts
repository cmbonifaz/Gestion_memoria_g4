export interface ProcessColorStyle {
  name: string;
  hex: string;
  blockClass: string;
  badgeClass: string;
  dotClass: string;
  ringClass: string;
}

export const PROCESS_COLORS: ProcessColorStyle[] = [
  {
    name: "Azul",
    hex: "#2563eb",
    blockClass:
      "bg-blue-600 text-white border-blue-700/80 dark:bg-blue-500 dark:border-blue-400/60",
    badgeClass:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/80",
    dotClass: "bg-blue-600 dark:bg-blue-500",
    ringClass: "ring-blue-500/40",
  },
  {
    name: "Turquesa",
    hex: "#0891b2",
    blockClass:
      "bg-cyan-600 text-white border-cyan-700/80 dark:bg-cyan-500 dark:border-cyan-400/60",
    badgeClass:
      "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/80",
    dotClass: "bg-cyan-600 dark:bg-cyan-500",
    ringClass: "ring-cyan-500/40",
  },
  {
    name: "Ámbar",
    hex: "#d97706",
    blockClass:
      "bg-amber-500 text-slate-950 border-amber-600/80 dark:bg-amber-400 dark:text-slate-950 dark:border-amber-300/60",
    badgeClass:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/80",
    dotClass: "bg-amber-500 dark:bg-amber-400",
    ringClass: "ring-amber-500/40",
  },
  {
    name: "Púrpura",
    hex: "#7c3aed",
    blockClass:
      "bg-violet-600 text-white border-violet-700/80 dark:bg-violet-500 dark:border-violet-400/60",
    badgeClass:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/80",
    dotClass: "bg-violet-600 dark:bg-violet-500",
    ringClass: "ring-violet-500/40",
  },
  {
    name: "Esmeralda",
    hex: "#059669",
    blockClass:
      "bg-emerald-600 text-white border-emerald-700/80 dark:bg-emerald-500 dark:border-emerald-400/60",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80",
    dotClass: "bg-emerald-600 dark:bg-emerald-500",
    ringClass: "ring-emerald-500/40",
  },
  {
    name: "Rosa",
    hex: "#e11d48",
    blockClass:
      "bg-rose-600 text-white border-rose-700/80 dark:bg-rose-500 dark:border-rose-400/60",
    badgeClass:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/80",
    dotClass: "bg-rose-600 dark:bg-rose-500",
    ringClass: "ring-rose-500/40",
  },
  {
    name: "Índigo",
    hex: "#4f46e5",
    blockClass:
      "bg-indigo-600 text-white border-indigo-700/80 dark:bg-indigo-500 dark:border-indigo-400/60",
    badgeClass:
      "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/80",
    dotClass: "bg-indigo-600 dark:bg-indigo-500",
    ringClass: "ring-indigo-500/40",
  },
  {
    name: "Naranja",
    hex: "#ea580c",
    blockClass:
      "bg-orange-600 text-white border-orange-700/80 dark:bg-orange-500 dark:border-orange-400/60",
    badgeClass:
      "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/80",
    dotClass: "bg-orange-600 dark:bg-orange-500",
    ringClass: "ring-orange-500/40",
  },
];

export function getProcessColor(colorIndex: number | null): ProcessColorStyle {
  if (colorIndex === null || colorIndex < 0) {
    return PROCESS_COLORS[0];
  }
  return PROCESS_COLORS[colorIndex % PROCESS_COLORS.length];
}
