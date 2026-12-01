# Simulador de Gestión de Memoria en Sistemas Operativos

Aplicación web interactiva construida con **Next.js 15**, **React 19**, **TypeScript**, **Tailwind CSS v4** y arquitectura **MVC (Modelo – Vista – Controlador)** para simular y comparar las **5 técnicas principales de gestión de memoria**.

---

## Técnicas implementadas

| Técnica | Qué puedes simular |
| :--- | :--- |
| **Memoria Contigua** | Particiones **Variables** y **Fijas**, algoritmos **First Fit**, **Best Fit**, **Worst Fit**, compactación de huecos, fragmentación interna/externa y traducción `DF = Base + d`. |
| **Intercambio (Swapping)** | Traslado entre **RAM** y **Disco Swap** (`Swap Out` / `Swap In`), selección de víctima (`Inactivo / antiguo`, `FIFO`, `Mayor tamaño`) e historial Antes/Después. |
| **Paginación** | Traducción MMU paso a paso (`P = ⌊DV / Tamaño⌋`, `d = DV - P × Tamaño`, `DF = Marco × Tamaño + d`), tabla de páginas editable y resolución de **Fallo de Página**. |
| **Segmentación** | Tabla de segmentos editable (`Base`, `Límite`, `Permisos`), validación estricta `d < Límite`, detección de **Fallo de Protección** y mapa de huecos libres. |
| **Paginación con Segmentación Combinada** | Resolución en dos niveles `(s, p, d)`: Tabla Maestra de Segmentos → Tabla de Páginas del segmento → Marco Físico en RAM. |

Además incluye:
- **Comparación global y Fórmulas de Traducción:** Tabla comparativa entre técnicas, fórmulas de dirección lógica a física, barras de aprovechamiento y resumen dinámico.
- **Importar RAM del SO (`/api/system-memory`):** Lee el uso real de RAM y los procesos activos del sistema operativo local para cargarlos en Memoria Contigua o Swapping.
- **Modo Claro / Oscuro** persistente en `localStorage`.

---

## Arquitectura (MVC)

```text
src/
├── app/
│   ├── api/system-memory/route.ts      # Endpoint Node.js que consulta RAM y procesos del SO
│   ├── globals.css                     # Tokens de diseño, variables de tema y patrones de huecos
│   ├── layout.tsx                      # Tipografía Space Grotesk / IBM Plex Mono e inicio de tema
│   └── page.tsx                        # Página principal que conecta controlador y vistas
├── controllers/
│   └── memoryController.ts             # Estado, validaciones y acciones para las 5 técnicas
├── models/
│   ├── techniques/
│   │   ├── contiguous.ts               # First Fit, Best Fit, Worst Fit, compactación y particiones fijas
│   │   ├── swapping.ts                 # Swap Out / Swap In, políticas de víctima y métricas
│   │   ├── paging.ts                   # Traducción de páginas, fragmentación interna y fallos de página
│   │   ├── segmentation.ts             # Validación base + límite y mapa físico de segmentos
│   │   └── combined.ts                 # Traducción de 2 niveles (s, p, d)
│   ├── colors.ts                       # Paleta de colores consistente
│   ├── presets.ts                      # Escenarios iniciales de simulación
│   ├── systemMemoryMapper.ts           # Normalización de procesos reales del SO
│   └── types.ts                        # Tipos TypeScript del dominio
└── views/
    ├── CombinedView.tsx                # Simulador de paginación con segmentación combinada
    ├── ComparisonView.tsx              # Tabla comparativa, fórmulas y barras de aprovechamiento
    ├── ContiguousView.tsx              # Simulador de memoria contigua
    ├── Header.tsx                      # Encabezado, botón de importación del SO y tema
    ├── PagingView.tsx                  # Simulador de paginación y MMU
    ├── SegmentationView.tsx            # Simulador de segmentación
    ├── SwappingView.tsx                # Simulador de intercambio RAM ↔ Disco
    ├── SystemMemoryModal.tsx           # Modal para importar procesos reales del SO
    ├── TechniqueTabs.tsx               # Barra de navegación entre las 5 técnicas
    └── format.ts                       # Formateo numérico
```

---

## Cómo levantar el proyecto

1. **Abrir la carpeta del proyecto:**

   ```bash
   cd Gestion_memoria_g4
   ```

2. **Instalar dependencias:**

   ```bash
   npm install
   ```

   *(En Windows PowerShell con política de scripts restringida, usa `npm.cmd install`)*

3. **Ejecutar en modo desarrollo:**

   ```bash
   npm run dev
   ```

   *(En Windows PowerShell: `npm.cmd run dev`)*

4. **Abrir en el navegador:**

   Visita [http://localhost:3000](http://localhost:3000).
