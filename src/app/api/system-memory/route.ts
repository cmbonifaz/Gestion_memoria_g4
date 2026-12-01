import { execFile } from "node:child_process";
import os from "node:os";
import { promisify } from "node:util";
import { NextResponse } from "next/server";
import { SystemMemoryProcess } from "@/models/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const execFileAsync = promisify(execFile);

interface RawWinMemProcess {
  pid: number;
  name: string;
  memoryBytes: number;
}

async function readWindowsMemoryProcesses(): Promise<SystemMemoryProcess[]> {
  const psScript =
    "@(Get-Process | Where-Object { $_.WorkingSet64 -gt 0 -and $_.ProcessName -ne 'Idle' } | Sort-Object WorkingSet64 -Descending | Select-Object -First 15 | ForEach-Object { [PSCustomObject]@{ pid=[int]$_.Id; name=[string]$_.ProcessName; memoryBytes=[int64]$_.WorkingSet64 } }) | ConvertTo-Json -Compress";

  const { stdout } = await execFileAsync(
    "powershell.exe",
    ["-NoProfile", "-Command", psScript],
    { timeout: 6000, maxBuffer: 1024 * 1024 }
  );

  const trimmed = stdout.trim();
  if (!trimmed) return [];

  const parsed = JSON.parse(trimmed) as RawWinMemProcess | RawWinMemProcess[];
  const list = Array.isArray(parsed) ? parsed : [parsed];

  return list
    .filter((item) => item && typeof item.pid === "number" && item.memoryBytes > 0)
    .map((item) => ({
      pid: item.pid,
      name: item.name || `PID-${item.pid}`,
      memoryBytes: item.memoryBytes,
      memoryMB: Number((item.memoryBytes / (1024 * 1024)).toFixed(1)),
      platform: "win32" as const,
    }));
}

async function readPosixMemoryProcesses(): Promise<SystemMemoryProcess[]> {
  const { stdout } = await execFileAsync(
    "ps",
    ["-eo", "pid=,comm=,rss=", "--sort=-rss"],
    { timeout: 6000, maxBuffer: 1024 * 1024 }
  );

  const lines = stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const result: SystemMemoryProcess[] = [];

  for (const line of lines) {
    const match = /^(\d+)\s+(\S+)\s+(\d+)$/.exec(line);
    if (!match) continue;

    const pid = Number(match[1]);
    const name = match[2];
    const rssKB = Number(match[3]);
    if (rssKB <= 0) continue;

    const memoryBytes = rssKB * 1024;
    result.push({
      pid,
      name,
      memoryBytes,
      memoryMB: Number((memoryBytes / (1024 * 1024)).toFixed(1)),
      platform: "posix",
    });

    if (result.length >= 15) break;
  }

  return result;
}

export async function GET() {
  try {
    const totalBytes = os.totalmem();
    const freeBytes = os.freemem();
    const usedBytes = Math.max(0, totalBytes - freeBytes);

    const processes =
      process.platform === "win32"
        ? await readWindowsMemoryProcesses()
        : await readPosixMemoryProcesses();

    return NextResponse.json({
      totalSystemRamMB: Math.round(totalBytes / (1024 * 1024)),
      freeSystemRamMB: Math.round(freeBytes / (1024 * 1024)),
      usedSystemRamMB: Math.round(usedBytes / (1024 * 1024)),
      processes,
      platform: process.platform,
      capturedAt: new Date().toISOString(),
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Error desconocido al leer la memoria del sistema.";

    return NextResponse.json(
      {
        error: `No se pudo leer el uso de RAM del sistema operativo: ${message}`,
      },
      { status: 500 }
    );
  }
}
