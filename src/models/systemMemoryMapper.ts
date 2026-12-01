import {
  ContiguousRequest,
  SwapProcess,
  SystemMemoryProcess,
} from "@/models/types";
import { PROCESS_COLORS } from "./colors";

export function mapSystemProcessesToContiguous(
  selected: SystemMemoryProcess[]
): ContiguousRequest[] {
  if (selected.length === 0) return [];

  // Escalamos los consumos reales para que quepan en una simulación educativa de ~600 MB
  const totalSelectedMB = selected.reduce((sum, p) => sum + p.memoryMB, 0);
  const scale = totalSelectedMB > 600 ? 600 / totalSelectedMB : 1;

  return selected.map((proc, index) => {
    const scaled = Math.max(10, Math.round(proc.memoryMB * scale));
    const cleanName =
      proc.name.length > 14 ? proc.name.slice(0, 14) : proc.name;
    return {
      id: `sys-req-${proc.pid}-${index}`,
      name: `${cleanName} (${proc.pid})`,
      sizeMB: scaled,
      colorIndex: index % PROCESS_COLORS.length,
    };
  });
}

export function mapSystemProcessesToSwapping(
  selected: SystemMemoryProcess[],
  totalRamGB = 8
): SwapProcess[] {
  if (selected.length === 0) return [];

  const maxMB = Math.max(...selected.map((p) => p.memoryMB), 1);

  return selected.map((proc, index) => {
    // Mapeamos proporcionalmente a bloques entre 1 GB y 4 GB para ilustrar presión en 8 GB
    const normalizedGB = Math.max(
      1,
      Math.min(Math.max(1, Math.floor(totalRamGB / 2)), Math.round((proc.memoryMB / maxMB) * 3.5) + 1)
    );
    const cleanName =
      proc.name.length > 16 ? proc.name.slice(0, 16) : proc.name;

    return {
      id: `sys-swap-${proc.pid}-${index}`,
      name: cleanName,
      sizeGB: normalizedGB,
      location: "disk",
      active: index < 2,
      loadedOrder: index + 1,
      colorIndex: index % PROCESS_COLORS.length,
    };
  });
}
