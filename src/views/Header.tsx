"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

interface HeaderProps {
  onOpenSystemModal: () => void;
}

export function Header({ onOpenSystemModal }: HeaderProps) {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem("memory-manager-theme", nextDark ? "dark" : "light");
    } catch {
      // Ignorar si localStorage no está disponible
    }
  };

  return (
    <header className="border-b border-[var(--border-rule)] pb-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
            Gestión de Memoria en Sistemas Operativos
          </h1>
          <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
            Simula asignación física, intercambio con disco y traducción de direcciones mediante MMU en tiempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-end">
          <button
            type="button"
            onClick={onOpenSystemModal}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[var(--border-rule)] bg-[var(--surface-panel)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-signal)] hover:text-[var(--accent-signal)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-signal)] sm:text-sm"
          >
            <Monitor className="h-4 w-4 text-[var(--accent-signal)]" />
            <span>Importar RAM del sistema</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Cambiar tema claro u oscuro"
            className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[var(--border-rule)] bg-[var(--surface-panel)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-signal)] sm:text-sm"
          >
            {mounted && isDark ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                <span className="hidden sm:inline">Tema claro</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[var(--accent-signal)]" />
                <span className="hidden sm:inline">Tema oscuro</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
