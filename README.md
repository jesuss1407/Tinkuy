# Tinkuy · PuenteDigital Perú

**Planificador de conectividad escolar pública del Perú con datos oficiales del MINEDU, OSIPTEL y PRONATEL, mapa interactivo de alto rendimiento y asistente de IA trazable.**

> *"Antes de conectar 40 mil colegios, sepamos qué infraestructura ya existe alrededor de cada uno."*

**Tinkuy (PuenteDigital Perú)** es una aplicación web *full-stack* diseñada para planificar y priorizar la conectividad de los **55,472 locales educativos públicos del Perú**. No reemplaza los estudios de campo: funciona como una segunda opinión técnica trazable para decidir **dónde verificar primero** y **qué tecnología evaluar** (internet móvil, radioenlace o satélite), alineada con el **ODS 4 (meta 4.a, indicador 4.a.1)**.

---

## Principios de Arquitectura

> *"El agente es el cerebro y el mapa es la interfaz."*

1. **Cálculo 100 % determinista en servidor:** Ningún indicador numérico, conteo territorial ni recomendación tecnológica es calculado por un modelo de lenguaje. Todas las cifras provienen de funciones puras en TypeScript ([`server/tools.ts`](server/tools.ts)) ejecutadas en memoria sobre los datos oficiales.
2. **Orquestación de IA trazable (`Gemini` + `Gemma`):**
   - **Gemini (`gemini-4-hydrogen` con fallback automático a `gemini-3.5-flash-lite`):** actúa como agente conversacional usando *function calling* sobre 5 herramientas deterministas del servidor, citando únicamente cifras devueltas por dichas herramientas y mostrando en pantalla qué herramientas ejecutó.
   - **Gemma (`gemma-3-27b-it` → `12b` → `4b` → `gemini-3.5-flash-lite`):** traduce la ficha técnica ya calculada de un colegio en un resumen ejecutivo de exactamente 3 líneas en lenguaje sencillo para funcionarios no técnicos, sin inventar ni alterar cifras.
3. **Mapa interactivo de alto rendimiento:** Los puntos georreferenciados (`55,471` con coordenadas válidas) y los nodos de fibra óptica del Estado (`PRONATEL`) se sirven en tuplas compactas y se renderizan sobre un `<canvas>` superpuesto a **Leaflet**, permitiendo filtrado instantáneo en el cliente y *hit-testing* fluido.

---

## Fuentes de Datos Oficiales

Los archivos fuente utilizan formato tabular compacto `{ columnas, filas }` (exportado desde Python/pandas) junto con el catálogo CSV de nodos PRONATEL, ubicados en `public/assets/aistudio/` (con respaldo de prueba en `data/*.sample.json`):

| Fuente | Portal / Entidad | Archivo en el proyecto | Contenido y cobertura |
| :--- | :--- | :--- | :--- |
| **Padrón 2025, Padrón web (03-12-2026) y Censo Educativo 2026** | ESCALE – MINEDU | `colegios_mapa__*.json` | **55,472** locales públicos (25 circunscripciones, 196 provincias, 1,890 distritos): ubicación, alumnos, conectividad (`op`), electricidad (`luz`), fibra cercana (`fibra`), datos móviles de docentes (`doc`), `op_sd` y `nodo5`. |
| **Detalle nominal y cobertura OSIPTEL (2025-IV, act. mayo 2026)** | Datos Abiertos (OSIPTEL) + MINEDU | `colegios_detalle__*.json` | **39,508** fichas detalladas de colegios sin internet activo o por confirmar (**26,627** centros poblados): % 4G garantizado (`CG`) y total (`CG+CAR`), operadoras, pueblo con 4G más cercano, energía y distancia a fibra. |
| **Cruce con fibra óptica del Estado (feb. 2022)** | PRONATEL / MTC | `colegios_fibra__*.json` | Nodo de fibra más cercano (`DORSAL` o `REGIONAL`), distancia en línea recta, Red Dorsal más cercana, proyecto regional y estado (`OPERATIVO` / `NO OPERATIVO`). |
| **Nodos de fibra dorsal y regional** | PRONATEL / MTC | `pronatel_nodos_fibra_dorsal_regional__1__563384fb.csv` | Coordenadas y metadatos de nodos de Red Dorsal Nacional y Redes Regionales para visualización sobre el mapa. |

---

## Criterios Técnicos de Clasificación (`op`)

Cada colegio recibe una clasificación visible en la interfaz como **"opción a evaluar primero"**:

| Código | Significado | Color en mapa | Criterio técnico y verificación en campo |
| :--- | :--- | :--- | :--- |
| **A1** | Internet móvil (4G garantizado) | Azul oscuro (`#1E3A8A`) | Centro poblado con cobertura 4G garantizada en `≥ 50 %` del área; falta medir la señal real dentro del colegio. |
| **A2** | Internet móvil (4G cap. adicional) | Celeste (`#7DB3F5`) | Alcanza `≥ 50 %` de cobertura solo sumando capacidad adicional de red (CAR); desempeño variable sujeto a verificación presencial. |
| **B** | Radioenlace | Naranja (`#E8742A`) | Sin 4G propio suficiente, pero a `≤ 15 km` de otro centro poblado con 4G declarado; requiere verificar línea de vista, perfil del terreno y zona de Fresnel. |
| **C** | Satélite | Blanco con borde café (`#4A1D0A`) | Sin 4G propio ni pueblo con 4G dentro de `15 km`; evaluar suministro eléctrico o kit solar. |
| **SD** | Por confirmar (internet sin dato) | Gris claro con borde según `op_sd` | Sin dato de internet en el Censo 2026 (no se suma a "sin internet"). El borde indica qué opción (`A1`, `A2`, `B` o `C`) aplicaría si se confirma que no tiene internet. |
| **OK** | Con internet activo | Verde (`#22C55E`) | Local registrado con servicio de internet activo en el Censo Educativo 2026. |

### Indicadores auxiliares y validación
- **Electricidad (`luz`):** `0` = sin electricidad, `1` = con suministro, `2` = sin dato.
- **Fibra cercana (`fibra` / `nodo5`):** `fibra = 1` indica un colegio vecino con fibra activa a `≤ 3 km`; `nodo5 = 1` indica un nodo PRONATEL a `≤ 5 km`. Es información complementaria y no modifica `op`.
- **Evidencia de campo (`doc`):** según el Censo Educativo 2026, el porcentaje de colegios donde los docentes ya usan datos móviles desciende de forma consistente entre escenarios (**78.1 %** en `A1`, **66.9 %** en `A2`, **36.5 %** en `B` y **24.8 %** en `C`), respaldando la separación entre categorías.

---

## Stack Tecnológico

| Capa | Tecnología | Uso principal |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8 | SPA reactiva y tipada |
| **Estilos e Iconos** | Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React | Interfaz oscura de alto contraste + soporte de impresión `@media print` |
| **Cartografía** | Leaflet 1.9 (`preferCanvas: true` + `<canvas>` custom) | 4 capas base (Oscuro CARTO/Esri, Normal OSM, Geografía Esri, Satélite + vías), renderizado de 55k+ puntos, nodos PRONATEL y *hit-testing* |
| **Backend** | Node.js, Express 4 (`tsx` en dev, `node server.ts` en prod) | API REST, carga e indexación en memoria, agente IA y geocodificación inversa |
| **IA Generativa** | `@google/genai` | `gemini-4-hydrogen` / `gemini-3.5-flash-lite` (chat con *tool calling*) + `gemma-3-27b-it` (resumen ejecutivo en ficha) |
| **Geocodificación** | OpenStreetMap Nominatim + fallback Esri ArcGIS | Dirección referencial de calle bajo demanda para fichas con coordenadas |
| **Pruebas** | `node:test` + `node:assert/strict` (`tsx --test`) | Pruebas unitarias de lógica de negocio, filtros de mapa y manejo HTTP |

---

## Estructura del Proyecto

```text
/
├── index.html                        # Punto de entrada HTML y fuentes
├── metadata.json                     # Metadatos de PuenteDigital Perú
├── package.json                      # Scripts y dependencias
├── server.ts                         # Servidor Express: carga datos, payload compacto, API /api/* y Vite/dist
├── ARQUITECTURA_PROYECTO.md          # Documentación técnica detallada de referencia
├── LICENSE                           # Licencia MIT
├── shared/
│   └── types.ts                      # Contratos TypeScript compartidos (API, fichas, nodos PRONATEL, filtros)
├── server/
│   ├── dataStore.ts                  # Descubrimiento de datasets, parser tolerante a NaN/Infinity y CSV PRONATEL
│   ├── tools.ts                      # 5 herramientas deterministas + cascada territorial + buscador multi-token
│   ├── aiAgent.ts                    # Agente Gemini (retry, cooldown, fallback key, caché) + resumen Gemma
│   ├── reverseGeocode.ts             # Geocodificación inversa con caché en memoria (Nominatim → ArcGIS)
│   └── tools.test.ts                 # Pruebas unitarias de servidor (11 tests)
├── data/
│   ├── colegios_mapa.sample.json     # Muestra de respaldo
│   └── colegios_detalle.sample.json  # Muestra de detalle de respaldo
├── public/assets/aistudio/           # Datasets reales (MINEDU, OSIPTEL, PRONATEL) y documento consolidado
└── src/
    ├── App.tsx                       # Estado global, cascada territorial, KPIs y navegación desktop/móvil
    ├── index.css                     # Tailwind v4, estilos Leaflet y @media print
    ├── components/
    │   ├── PeruConnectivityMap.tsx   # Mapa Leaflet + Canvas, menú flotante, 4 capas base, leyenda y tooltip
    │   ├── SchoolSearchBar.tsx       # Buscador con debounce (180 ms) y conmutador ámbito actual / Todo el Perú
    │   ├── ChatPanel.tsx             # Chat con Gemini y trazabilidad de herramientas invocadas
    │   ├── SchoolFichaPanel.tsx      # Ficha técnica imprimible, datos PRONATEL, dirección referencial y Gemma
    │   ├── TerritorialRankingPanel.tsx # Desglose por opción, Top 5 distritos y Top 15 colegios prioritarios
    │   └── OptionSwatch.tsx          # Catálogo de colores, radios y criterios (A1, A2, B, C, SD, OK)
    └── utils/
        ├── mapFilters.ts             # Filtrado en cliente sobre tuplas compactas y cálculo de bounds
        ├── mapFilters.test.ts        # Pruebas unitarias de filtrado en mapa (1 test integral)
        ├── chatResponse.ts           # Parseo seguro de respuestas JSON ante caídas/respuestas HTML
        └── chatResponse.test.ts      # Pruebas unitarias de parseo HTTP (3 tests)
```

---

## Endpoints de la API (`server.ts`)

| Método y Ruta | Parámetros | Propósito |
| :--- | :--- | :--- |
| `GET /api/mapa` | — | Payload precalculado en memoria (`departamentos`, `provincias`, `distritos`, `puntos` y `meta`). |
| `GET /api/nodos` | — | Tuplas compactas `[lat, lon, red, tipo_nodo, localidad, distrito]` de nodos PRONATEL. |
| `GET /api/brecha` | `departamento`, `provincia?`, `distrito?`, `centroPoblado?` | KPIs territoriales (`calcularBrechaTerrorial`), desglose por opción, `por_confirmar` (`SD`) y Top 5 distritos. |
| `GET /api/diagnostico` | `departamento`, `provincia?`, `distrito?`, `centroPoblado?`, `opcion?`, `limite?` | Lista priorizada de colegios sin internet ordenados por alumnos (`diagnosticarUltimaMilla`). |
| `GET /api/territorios` | `departamento?`, `provincia?`, `distrito?`, `centroPoblado?` | Catálogo en cascada (`provincias`, `distritos`, `centrosPoblados`) e IDs coincidentes (`matchedIds`). |
| `GET /api/buscar` | `q`, `departamento?`, `provincia?`, `distrito?`, `limite?` | Búsqueda rankeada por código local, nombre, centro poblado o distrito (`buscarColegios`). |
| `GET /api/ficha/:id` | `:id` | Ficha determinista + datos PRONATEL + resumen Gemma + dirección referencial de mapa. |
| `POST /api/chat` | `{ message, history?, regionContext? }` | Respuesta del agente Gemini con traza `toolsUsed`. |

Todas las rutas `/api/*` cuentan con *middleware* dedicado de 404 y manejo de errores en formato JSON para evitar respuestas HTML accidentales en el cliente.

---

## Instalación y Uso Local

### Requisitos previos
- **Node.js** (v20+ recomendado) y `npm`
- Una clave de **Gemini API** (para el asistente de chat y los resúmenes de Gemma; los cálculos del mapa, KPIs, buscador y fichas deterministas funcionan sin clave).

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar variables de entorno
Crea un archivo `.env` a partir de [`.env.example`](.env.example):
```bash
cp .env.example .env
```

Variables disponibles:
- `GEMINI_API_KEY`: clave principal de Google Gemini API (recomendado proyecto GCP con facturación activa).
- `GEMINI_FALLBACK_API_KEY` *(opcional)*: clave secundaria usada automáticamente con `gemini-3.5-flash-lite` si la clave principal alcanza límite de cuota o presenta indisponibilidad temporal.
- `PORT` *(opcional)*: puerto del servidor Express (por defecto `3000`).

### 3. Ejecutar en desarrollo
```bash
npm run dev
```
Levanta Express + Vite en modo middleware en `http://localhost:3000`.

### 4. Compilar y ejecutar en producción
```bash
npm run build
NODE_ENV=production npm start
```

### 5. Verificación de tipos y pruebas unitarias
```bash
# Verificación de tipos TypeScript
npm run lint

# Pruebas unitarias (15 tests en total con node:test)
npx --yes tsx --test server/tools.test.ts src/utils/mapFilters.test.ts src/utils/chatResponse.test.ts
```

---

## Alcance, Transparencia y Limitaciones Conocidas

- **Cobertura declarada vs. medición en campo:** los porcentajes 4G de OSIPTEL provienen de cobertura declarada por operadoras (`2025-IV`, act. mayo 2026) y **no equivalen a mediciones de señal en campo**.
- **Datos de fibra PRONATEL:** corresponden a registros de **febrero de 2022** con distancias calculadas en línea recta; se presentan como contexto complementario y no alteran la opción principal (`op`).
- **Colegios `OK` sin ficha nominal en `colegios_detalle`:** los locales que ya cuentan con internet activo se identifican como `IE <código>` con sus atributos de `colegios_mapa`; el filtro por `Centro poblado` aplica a locales con ficha registrada en `colegios_detalle`.
- **Dirección referencial en mapa:** cuando existe vía cartografiada alrededor de `[lat, lon]`, se obtiene bajo demanda vía OpenStreetMap Nominatim / ArcGIS; en zonas rurales sin calles mapeadas se indica expresamente usar centro poblado y coordenadas GPS.
- **Estado en memoria:** los índices de datos, el caché de geocodificación inversa, el caché de resúmenes Gemma y el caché inicial de chat residen en memoria del proceso Node.js (despliegue *stateless*).

---

## Documentación Adicional

- [Arquitectura técnica detallada (`ARQUITECTURA_PROYECTO.md`)](ARQUITECTURA_PROYECTO.md)
- [Plan consolidado y contexto del proyecto (`PuenteDigital_Peru_plan_consolidado__2__255dcb16.md`)](public/assets/aistudio/PuenteDigital_Peru_plan_consolidado__2__255dcb16.md)

---

## Licencia

Distribuido bajo la **Licencia MIT**. Consulta el archivo [`LICENSE`](LICENSE) para más detalles.
