import {
  SwapEvent,
  SwapPolicy,
  SwapProcess,
  SwappingMetrics,
  SwappingState,
} from "@/models/types";

const DISK_MS_PER_GB = 15;

function summarizeRam(processes: SwapProcess[]): string {
  const inRam = processes.filter((p) => p.location === "ram");
  if (inRam.length === 0) return "Vacía (0 GB)";
  const used = inRam.reduce((sum, p) => sum + p.sizeGB, 0);
  return `${inRam.map((p) => p.name).join(" + ")} (${Number(used.toFixed(2))} GB)`;
}

export function computeSwappingMetrics(state: SwappingState): SwappingMetrics {
  const ramProcs = state.processes.filter((p) => p.location === "ram");
  const diskProcs = state.processes.filter((p) => p.location === "disk");

  const usedRamGB = Number(
    ramProcs.reduce((sum, p) => sum + p.sizeGB, 0).toFixed(2)
  );
  const freeRamGB = Number(
    Math.max(0, state.totalRamGB - usedRamGB).toFixed(2)
  );
  const diskUsedGB = Number(
    diskProcs.reduce((sum, p) => sum + p.sizeGB, 0).toFixed(2)
  );
  const totalRequiredGB = Number((usedRamGB + diskUsedGB).toFixed(2));
  const ramUsagePct =
    state.totalRamGB > 0
      ? Math.min(100, (usedRamGB / state.totalRamGB) * 100)
      : 0;

  return {
    totalRamGB: state.totalRamGB,
    usedRamGB,
    freeRamGB,
    diskUsedGB,
    totalRequiredGB,
    ramUsagePct,
    ramProcessCount: ramProcs.length,
    diskProcessCount: diskProcs.length,
    swapOutCount: state.swapOutCount,
    swapInCount: state.swapInCount,
    totalTransferredGB: Number(state.totalTransferredGB.toFixed(2)),
    estimatedPenaltyMs: Math.round(state.totalTransferredGB * DISK_MS_PER_GB),
    underPressure: totalRequiredGB > state.totalRamGB,
  };
}

function selectVictim(
  ramProcesses: SwapProcess[],
  policy: SwapPolicy
): SwapProcess | null {
  if (ramProcesses.length === 0) return null;

  if (policy === "inactive-lru") {
    const inactive = ramProcesses.filter((p) => !p.active);
    const pool = inactive.length > 0 ? inactive : ramProcesses;
    return [...pool].sort((a, b) => a.loadedOrder - b.loadedOrder)[0];
  }

  if (policy === "fifo") {
    return [...ramProcesses].sort((a, b) => a.loadedOrder - b.loadedOrder)[0];
  }

  // largest
  return [...ramProcesses].sort(
    (a, b) => b.sizeGB - a.sizeGB || a.loadedOrder - b.loadedOrder
  )[0];
}

export function loadOrSwapInProcess(
  state: SwappingState,
  target: {
    existingId?: string;
    name: string;
    sizeGB: number;
    colorIndex: number;
  }
): SwappingState {
  const existing = target.existingId
    ? state.processes.find((p) => p.id === target.existingId)
    : undefined;

  if (existing && existing.location === "ram") {
    return state;
  }

  const sizeNeeded = existing ? existing.sizeGB : target.sizeGB;
  const procName = existing ? existing.name : target.name;

  if (sizeNeeded > state.totalRamGB) {
    const currentUsed = state.processes
      .filter((p) => p.location === "ram")
      .reduce((sum, p) => sum + p.sizeGB, 0);
    const summary = summarizeRam(state.processes);
    const errEvent: SwapEvent = {
      id: `evt-${Date.now()}-${state.events.length}`,
      step: state.events.length + 1,
      type: "error",
      processName: procName,
      sizeGB: sizeNeeded,
      beforeRamSummary: summary,
      afterRamSummary: summary,
      usedRamBeforeGB: currentUsed,
      usedRamAfterGB: currentUsed,
      message: `No es posible cargar ${procName} (${sizeNeeded} GB): supera la RAM física total (${state.totalRamGB} GB).`,
    };
    return {
      ...state,
      events: [errEvent, ...state.events],
    };
  }

  let processes = state.processes.map((p) => ({ ...p }));
  let events = [...state.events];
  let nextOrder = state.nextOrder;
  let swapOutCount = state.swapOutCount;
  let swapInCount = state.swapInCount;
  let totalTransferredGB = state.totalTransferredGB;

  const getUsedRam = (list: SwapProcess[]) =>
    list
      .filter((p) => p.location === "ram")
      .reduce((sum, p) => sum + p.sizeGB, 0);

  // Sacar víctimas a disco mientras no haya espacio suficiente en RAM
  while (state.totalRamGB - getUsedRam(processes) < sizeNeeded - 1e-9) {
    const ramPool = processes.filter((p) => p.location === "ram");
    const victim = selectVictim(ramPool, state.policy);
    if (!victim) break;

    const beforeSummary = summarizeRam(processes);
    const usedBefore = getUsedRam(processes);

    processes = processes.map((p) =>
      p.id === victim.id ? { ...p, location: "disk", active: false } : p
    );

    const afterSummary = summarizeRam(processes);
    const usedAfter = getUsedRam(processes);
    swapOutCount += 1;
    totalTransferredGB += victim.sizeGB;

    events = [
      {
        id: `evt-out-${victim.id}-${events.length + 1}`,
        step: events.length + 1,
        type: "swap-out",
        processName: victim.name,
        sizeGB: victim.sizeGB,
        beforeRamSummary: beforeSummary,
        afterRamSummary: afterSummary,
        usedRamBeforeGB: usedBefore,
        usedRamAfterGB: usedAfter,
        message: `Swap Out: ${victim.name} (${victim.sizeGB} GB) fue enviado a disco por falta de espacio en RAM.`,
      },
      ...events,
    ];
  }

  const beforeLoadSummary = summarizeRam(processes);
  const usedBeforeLoad = getUsedRam(processes);

  if (existing) {
    processes = processes.map((p) =>
      p.id === existing.id
        ? { ...p, location: "ram", active: true, loadedOrder: nextOrder }
        : p
    );
    swapInCount += 1;
    totalTransferredGB += existing.sizeGB;
  } else {
    processes.push({
      id: `swap-proc-${nextOrder}`,
      name: target.name,
      sizeGB: target.sizeGB,
      location: "ram",
      active: true,
      loadedOrder: nextOrder,
      colorIndex: target.colorIndex,
    });
  }

  nextOrder += 1;
  const afterLoadSummary = summarizeRam(processes);
  const usedAfterLoad = getUsedRam(processes);

  events = [
    {
      id: `evt-in-${procName}-${events.length + 1}`,
      step: events.length + 1,
      type: existing ? "swap-in" : "load",
      processName: procName,
      sizeGB: sizeNeeded,
      beforeRamSummary: beforeLoadSummary,
      afterRamSummary: afterLoadSummary,
      usedRamBeforeGB: usedBeforeLoad,
      usedRamAfterGB: usedAfterLoad,
      message: existing
        ? `Swap In: ${procName} (${sizeNeeded} GB) retornó desde disco hacia RAM.`
        : `Carga inicial: ${procName} (${sizeNeeded} GB) ingresó a RAM.`,
    },
    ...events,
  ];

  return {
    ...state,
    processes,
    events,
    nextOrder,
    swapOutCount,
    swapInCount,
    totalTransferredGB,
  };
}

export function manualSwapOut(
  state: SwappingState,
  processId: string
): SwappingState {
  const target = state.processes.find((p) => p.id === processId);
  if (!target || target.location === "disk") return state;

  const beforeSummary = summarizeRam(state.processes);
  const usedBefore = state.processes
    .filter((p) => p.location === "ram")
    .reduce((sum, p) => sum + p.sizeGB, 0);

  const processes = state.processes.map((p) =>
    p.id === processId
      ? { ...p, location: "disk" as const, active: false }
      : p
  );

  const afterSummary = summarizeRam(processes);
  const usedAfter = processes
    .filter((p) => p.location === "ram")
    .reduce((sum, p) => sum + p.sizeGB, 0);

  const event: SwapEvent = {
    id: `evt-manual-out-${target.id}-${state.events.length + 1}`,
    step: state.events.length + 1,
    type: "swap-out",
    processName: target.name,
    sizeGB: target.sizeGB,
    beforeRamSummary: beforeSummary,
    afterRamSummary: afterSummary,
    usedRamBeforeGB: usedBefore,
    usedRamAfterGB: usedAfter,
    message: `Swap Out manual: ${target.name} (${target.sizeGB} GB) movido de RAM a Disco.`,
  };

  return {
    ...state,
    processes,
    events: [event, ...state.events],
    swapOutCount: state.swapOutCount + 1,
    totalTransferredGB: state.totalTransferredGB + target.sizeGB,
  };
}

export function toggleProcessActive(
  state: SwappingState,
  processId: string
): SwappingState {
  return {
    ...state,
    processes: state.processes.map((p) =>
      p.id === processId && p.location === "ram"
        ? { ...p, active: !p.active }
        : p
    ),
  };
}
