# PuenteDigital Perú — Documentación Técnica de Arquitectura y Lógica del Proyecto

> Documento técnico de referencia generado a partir del código fuente real del proyecto para evaluación por pares e inteligencias artificiales.

---

## 1. Visión y Principio de Arquitectura

**PuenteDigital Perú** es una aplicación web full-stack para planificar la conectividad de los **55,472 colegios públicos del Perú** a partir de datos abiertos oficiales del **MINEDU** (Censo Educativo 2026 / Padrón 2025) y **OSIPTEL** (cobertura declarada por operadoras 2025-IV).

Su arquitectura sigue tres principios estrictos:

1. **Cálculo determinista en servidor:** Ningún indicador numérico, conteo territorial o recomendación tecnológica es calculado por un modelo de lenguaje. Todas las cifras salen de funciones puras en TypeScript ejecutadas en memoria sobre los JSON oficiales.
2. **Orquestación de IA trazable:** Un agente conversacional (`Gemini`) invoca herramientas deterministas vía *function calling* y cita únicamente los resultados devueltos. Un segundo modelo ligero (`Gemma`) redacta resúmenes ejecutivos de 3 líneas en lenguaje sencillo para funcionarios no técnicos dentro de la ficha de cada colegio.
3. **Mapa de alto rendimiento como interfaz principal:** Los 55,471 puntos georreferenciados se transfieren en un formato columnar compacto y se renderizan sobre un `<canvas>` superpuesto a **Leaflet**, permitiendo filtrado instantáneo en el cliente a 60 fps sin recargas al servidor.

---

## 2. Stack Tecnológico

| Capa | Tecnología / Librería | Rol en el sistema |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8 | Interfaz SPA reactiva y tipada |
| **Estilos e Iconos** | Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React | Sistema de diseño oscuro de alto contraste + soporte `@media print` |
| **Cartografía** | Leaflet 1.9 (`preferCanvas: true` + `<canvas>` custom) | Mapa base multi-capa, renderizado de 55k+ puntos y *hit-testing* |
| **Backend** | Node.js + Express 4 (`tsx` en dev, `node server.ts` en prod) | API REST, índice en memoria, orquestador de IA y geocodificación inversa |
| **IA Generativa** | `@google/genai` (`gemini-4-hydrogen`, `gemma-3-27b-it` con fallbacks `12b`/`4b`) | Asistente con *function calling* y síntesis ejecutiva en ficha |
| **Cartografía / Geo** | OpenStreetMap Tiles & Nominatim, Esri ArcGIS Services, CARTO | Mapas base (calles, satélite+vías, relieve, oscuro) y dirección referencial |
| **Pruebas** | `node:test` + `node:assert/strict` (ejecutado vía `tsx --test`) | Pruebas unitarias deterministas de lógica pura de negocio y filtros |

---

## 3. Estructura de Archivos del Proyecto

```text
/
├── index.html                        # Punto de entrada HTML, metadatos OG y fuentes (Plus Jakarta Sans, DM Sans, JetBrains Mono)
├── metadata.json                     # Nombre, descripción y capacidades del proyecto
├── package.json                      # Dependencias y scripts (dev, start, build, lint)
├── server.ts                         # Servidor Express: carga datos, precalcula payload compacto de mapa, expone /api/* y sirve Vite/dist
├── shared/
│   └── types.ts                      # Contratos TypeScript compartidos entre backend y frontend
├── server/
│   ├── dataStore.ts                  # Descubrimiento de JSON, parser tolerante a NaN/Infinity y construcción de DataIndex
│   ├── tools.ts                      # Lógica determinista: brecha territorial, diagnóstico, ficha, cascada de territorios y buscador
│   ├── aiAgent.ts                    # Agente Gemini (function calling + ThinkingLevel.LOW) y generador Gemma para fichas
│   ├── reverseGeocode.ts             # Geocodificación inversa bajo demanda (Nominatim -> fallback ArcGIS) con caché en memoria
│   └── tools.test.ts                 # Pruebas unitarias de parser, herramientas, cascada, buscador y geocodificación
├── data/
│   ├── colegios_mapa.sample.json     # Muestra de respaldo en caso de ausencia de JSON completos
│   └── colegios_detalle.sample.json  # Muestra de detalle de respaldo
├── public/assets/aistudio/
│   ├── colegios_mapa__1__4b34d377.json    # Dataset real completo (55,472 locales)
│   └── colegios_detalle__1__32d808b1.json # Dataset real completo de detalle (39,508 locales sin internet)
└── src/
    ├── main.tsx                      # Montaje React
    ├── index.css                     # Import Tailwind v4, estilos Leaflet y reglas @media print
    ├── App.tsx                       # Estado global de filtros territoriales, KPIs, selección de colegio y navegación desktop/móvil
    ├── components/
    │   ├── PeruConnectivityMap.tsx   # Mapa Leaflet + Canvas, menú flotante izquierdo, 4 capas base, leyenda y tooltip explicativo
    │   ├── SchoolSearchBar.tsx       # Buscador encima de tabs con debounce, toggle ámbito actual / todo el Perú
    │   ├── ChatPanel.tsx             # Interfaz conversacional con Gemini y trazabilidad visible de herramientas usadas
    │   ├── SchoolFichaPanel.tsx      # Ficha técnica imprimible, dirección referencial de mapa, botón "Acercar en mapa" y resumen Gemma
    │   ├── TerritorialRankingPanel.tsx # Desglose por opción, Top 5 distritos y Top 15 colegios prioritarios
    │   └── OptionSwatch.tsx          # Catálogo de colores, radios y criterios técnicos explicativos (A1, A2, B, C, SD, OK)
    └── utils/
        ├── mapFilters.ts             # Filtrado en cliente sobre tuplas compactas del mapa y cálculo de bounds
        ├── mapFilters.test.ts        # Pruebas unitarias del motor de filtrado del mapa
        ├── chatResponse.ts           # Parseo seguro de respuestas HTTP (detecta caídas HTML/proxy antes de JSON.parse)
        └── chatResponse.test.ts      # Pruebas unitarias de manejo seguro de respuestas HTTP
```

---

## 4. Modelo de Datos y Carga Segura (`server/dataStore.ts`)

### 4.1 Fuentes y Volúmenes Reales

Los archivos fuente utilizan formato tabular compacto `{ columnas: string[], filas: unknown[][] }` exportado desde Python/pandas:

1. **`colegios_mapa` (`55,472` filas):**
   - Columnas: `id`, `lat`, `lon`, `op`, `alumnos`, `dpto`, `prov`, `dist`, `luz`, `fibra`, `doc`.
   - Cubre el **100 %** de los departamentos (`25` circunscripciones), **196 provincias** y **1,890 distritos**.
   - `55,471` registros tienen coordenadas válidas (1 registro tiene `lat/lon` en `NaN`, conservado en conteos territoriales y omitido al dibujar puntos en el mapa).
2. **`colegios_detalle` (`39,508` filas):**
   - Columnas: `id`, `nombre`, `centro_poblado`, `cob_4g_garantizada_pct`, `cob_4g_total_pct`, `operadoras_4g`, `pueblo_4g_cercano`, `km_pueblo_4g`, `energia`, `km_fibra`, `docentes_datos`, `cp_asignado_por_cercania`.
   - Contiene detalle nominal y de centro poblado (**26,627 centros poblados**) para colegios sin internet activo; los `14,203` colegios `OK` y otros `1,761` locales no incluyen `nombre` ni `centro_poblado` en el archivo de detalle fuente (se identifican como `IE <código>`).

### 4.2 Parser Tolerante a `NaN` / `Infinity`

Los JSON exportados por pandas pueden incluir literales inválidos en JSON estricto (`NaN`, `Infinity`, `-Infinity`, ej. `["867459",NaN,NaN,"SD",...]`). La función `parseJsonWithNaN` recorre el texto respetando cadenas entre comillas y reemplaza dichos tokens fuera de comillas por `null` antes de invocar `JSON.parse`.

### 4.3 Criterios Técnicos de Clasificación (`op`)

| Código | Significado | Color en mapa | Criterio técnico |
| :--- | :--- | :--- | :--- |
| **A1** | Internet móvil (4G garantizado) | Azul oscuro (`#1E3A8A`) | Centro poblado con cobertura 4G garantizada en `≥ 50 %` del área; requiere medición de señal dentro del aula. |
| **A2** | Internet móvil (4G cap. adicional) | Celeste (`#7DB3F5`) | Alcanza `≥ 50 %` de cobertura solo sumando capacidad adicional de red (CAR); desempeño variable sujeto a verificación en campo. |
| **B** | Radioenlace | Naranja (`#E8742A`) | Sin 4G propio suficiente, pero a `≤ 15 km` de otro pueblo con cobertura 4G; requiere verificar línea de vista y zona de Fresnel. |
| **C** | Satélite | Blanco con borde café (`#4A1D0A`) | Sin 4G propio ni pueblo con 4G dentro de 15 km; evaluar suministro eléctrico o kit solar. |
| **SD** | Sin dato | Gris (`#CBD5E1`) | Sin dato censal o de ubicación suficiente; requiere verificación en campo. |
| **OK** | Con internet activo | Verde (`#22C55E`) | Colegio registrado con servicio de internet activo en el Censo Educativo 2026. |

Códigos auxiliares en `mapa`:
- `luz`: `0` = sin electricidad, `1` = con suministro, `2` = sin dato.
- `fibra`: `1` = fibra óptica cercana (`≤ 3 km`), `0` = no reportada a ≤ 3 km.
- `doc`: `1` = docentes usan datos móviles, `0` = no reportado, `2` = sin dato.

---

## 5. Lógica de Negocio Determinista (`server/tools.ts`)

Todas las comparaciones territoriales usan `normalizeText()` (remueve tildes Unicode NFD, normaliza a minúsculas y colapsa espacios), evitando fallos entre entradas como `"BELÉN"` / `"belen"` o `"San Martín"` / `"SAN MARTIN"`.

1. **Cascada territorial de 4 niveles (`filterByTerritorio`):**
   - Filtra secuencialmente por **Departamento** (o `"Todo el Perú"` vía `isNationalScope`), **Provincia**, **Distrito** y **Centro poblado** (cruzando `detalleById`).
2. **`calcularBrechaTerrorial(index, departamento, provincia?, distrito?, centroPoblado?)`:**
   - Calcula totales exactos (`total_colegios`, `con_internet`, `sin_internet`, `alumnos_total`, `alumnos_sin_internet`), desglose `por_opcion` (`A1`, `A2`, `B`, `C`, `SD`), `sin_electricidad`, `electricidad_sin_dato`, `con_fibra_cercana` y el `top_5_distritos` ordenado descendentemente por alumnos sin internet.
3. **`diagnosticarUltimaMilla(index, departamento, provincia?, distrito?, opcion?, limite = 10, centroPoblado?)`:**
   - Excluye colegios `OK`, filtra opcionalmente por tecnología (`A1..SD`), ordena de mayor a menor por `alumnos` y devuelve hasta `limite` colegios (tope `50`).
4. **`generarFichaIntervencion(index, id)`:**
   - Une `mapaById` + `detalleById`, genera la recomendación específica de `que_falta_verificar_en_campo` según `op`, resuelve textos faltantes como `"requiere verificación en campo"` y adjunta la nota obligatoria de cobertura declarada por OSIPTEL.
5. **`listarTerritorios(index, departamento?, provincia?, distrito?, centroPoblado?)`:**
   - Devuelve listas ordenadas alfabéticamente en español (`localeCompare('es')`) para alimentar la cascada en el menú de filtros:
     - `provincias`: provincias del departamento elegido (`[]` cuando el ámbito es `"Todo el Perú"` para evitar ambigüedad de homónimos).
     - `distritos`: distritos dentro de la provincia elegida (o del departamento si no se eligió provincia).
     - `centrosPoblados`: centros poblados presentes en el distrito elegido.
     - `matchedIds`: arreglo exacto de IDs que pertenecen al centro poblado seleccionado, utilizado por el mapa cliente para filtrar puntos instantáneamente.
6. **`buscarColegios(index, query, departamento?, provincia?, distrito?, limite = 10)`:**
   - Búsqueda multi-token con ranking ponderado:
     - `1000` coincidencia exacta de código `id` → `850` prefijo de `id` → `700` prefijo de `nombre` → `550` subcadena en `nombre` → `420` todos los tokens en `nombre` → `320/260` `centro_poblado` → `180` `distrito` → `120` combinación de tokens entre todos los campos.
   - Desempate por mayor cantidad de `alumnos` y luego `id`.

---

## 6. Geocodificación Inversa en Servidor (`server/reverseGeocode.ts`)

Dado que los archivos JSON fuente no contienen una columna de dirección postal, cuando se abre la ficha de un colegio (`GET /api/ficha/:id`), el servidor ejecuta en paralelo con Gemma la función `reverseGeocodeCoords(id, lat, lon)`:

1. **Caché en memoria:** Clave `${id}:${lat.toFixed(5)},${lon.toFixed(5)}` para evitar llamadas repetidas en sesiones activas.
2. **Proveedor primario (OpenStreetMap Nominatim):** Consulta `zoom=18`, `addressdetails=1`, `accept-language=es` y *timeout* de `2.5 s` con `User-Agent` propio. `formatNominatimAddress` exige explícitamente la presencia de una vía nominal (`road`, `pedestrian`, `footway`, `residential` o `path`); si no existe vía mapeada, retorna `null` en lugar de fabricar una dirección falsa.
3. **Respaldo automático (ArcGIS World GeocodeServer):** Si Nominatim falla o no tiene calle, consulta ArcGIS `reverseGeocode` (`2.5 s` timeout) y extrae `Address` + localidad/subregión/región.
4. **Transparencia rural:** Si ninguno devuelve vía nominal (frecuente en escuelas rurales o de selva sin calles cartografiadas), la ficha muestra `"Sin vía nominal registrada en el mapa (zona rural o sin calles mapeadas); usar centro poblado y coordenadas GPS."`.

---

## 7. Orquestación de IA (`server/aiAgent.ts`)

### 7.1 Agente Conversacional (Gemini)

- **Modelo:** `gemini-4-hydrogen` con `thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }` para reducir latencia en *tool calling*.
- **Herramientas declaradas:** `calcular_brecha_territorial`, `diagnosticar_ultima_milla` y `generar_ficha_intervencion`.
- **Ciclo de ejecución (`runChatAgent`):**
  - Mantiene hasta los últimos 8 mensajes del historial y adjunta el contexto territorial visible en el mapa (`regionContext`).
  - Ejecuta un bucle de hasta 5 iteraciones resolviendo `functionCalls` contra `server/tools.ts`, acumulando `toolsUsed` para mostrarlos en la UI (`Herramienta usada: ...`).
  - Reintenta 1 vez tras `3.5 s` ante errores `429 / RESOURCE_EXHAUSTED` y traduce errores `429` o `403` a mensajes claros en español.

### 7.2 Resumen Ejecutivo para Funcionarios (Gemma)

- **`generarResumenGemma(ficha)`:** Intenta secuencialmente `gemma-3-27b-it` → `gemma-3-12b-it` → `gemma-3-4b-it`, cacheados en memoria por `id`.
- Transforma el JSON de la ficha en exactamente 3 líneas cortas en español simple sin inventar cifras ni formato markdown. Si la API no está disponible o falla por cuota, la ficha continúa funcionando sin bloquear los datos deterministas.

---

## 8. Contratos de API HTTP (`server.ts`)

| Método y Ruta | Parámetros | Respuesta y Propósito |
| :--- | :--- | :--- |
| `GET /api/mapa` | — | Payload precalculado una vez al arrancar: `{ departamentos, provincias, distritos, puntos, meta }` donde cada `punto` es `[lat, lon, op, id]` y cada `meta` es `[dptoIdx, luz, fibra, alumnos, distIdx, provIdx]`. |
| `GET /api/brecha` | `departamento`, `provincia?`, `distrito?`, `centroPoblado?` | Resultado completo de `calcularBrechaTerrorial` (KPIs superiores + ranking distrital). |
| `GET /api/diagnostico` | `departamento`, `provincia?`, `distrito?`, `centroPoblado?`, `opcion?`, `limite?` | Lista priorizada de colegios sin internet (`diagnosticarUltimaMilla`). |
| `GET /api/territorios` | `departamento?`, `provincia?`, `distrito?`, `centroPoblado?` | Catálogo en cascada (`provincias`, `distritos`, `centrosPoblados`) e IDs coincidentes (`matchedIds`). |
| `GET /api/buscar` | `q`, `departamento?`, `provincia?`, `distrito?`, `limite?` | Resultados rankeados por relevancia para el buscador de colegios. |
| `GET /api/ficha/:id` | `:id` (código local) | Ficha determinista + `resumen_gemma` + `direccion_mapa` y `direccion_fuente`. |
| `POST /api/chat` | `{ message, history?, regionContext? }` | Respuesta en español del agente Gemini + traza `toolsUsed`. |

**Blindaje JSON en `/api/*`:** Un middleware 404 y un manejador de errores de Express dedicados a `/api` garantizan que ninguna ruta inexistente ni error de parseo devuelva el `index.html` de Vite, evitando errores `Unexpected token '<'` en el cliente. En el frontend, `parseApiJsonResponse` (`src/utils/chatResponse.ts`) valida `content-type` y prefijos HTML antes de llamar a `JSON.parse`.

---

## 9. Arquitectura del Frontend (`src/`)

1. **Mapa (`PeruConnectivityMap.tsx` + `src/utils/mapFilters.ts`):**
   - **Capas base (`maxZoom: 19`):**
     - `Oscuro`: CARTO Dark All (con verificación previa de disponibilidad y fallback automático a Esri Dark Gray).
     - `Normal`: OpenStreetMap (`tile.openstreetmap.org`, calles, jirones y avenidas del Perú hasta zoom 19).
     - `Geografía`: Esri `World_Topo_Map`.
     - `Satélite`: Esri `World_Imagery` + capa superpuesta `Reference/World_Transportation` + `Reference/World_Boundaries_and_Places`.
   - **Renderizado Canvas:** Dibuja primero los puntos `OK` (verdes) y encima las prioridades (`A1`, `A2`, `B`, `C`, `SD`) con halo de contraste según el mapa base; el colegio seleccionado recibe un anillo azul de enfoque. El *hit-testing* (`click` y `mousemove`) busca en orden inverso sobre las coordenadas proyectadas en pantalla.
   - **Menú flotante izquierdo:** Agrupa `Departamento`, botón `Filtro avanzado` (despliega cascada **Provincia → Distrito → Centro poblado**), filtros por opción (`A1..OK`), filtros por infraestructura (`Solo sin electricidad`, `Solo fibra cercana`) y selector `Tipo de mapa`.
   - **Leyenda inferior derecha + Tooltip explicativo:** Muestra conteos en vivo del ámbito filtrado y despliega un *tooltip* anclado **arriba de la leyenda** accesible tanto en PC (`hover`/`focus`) como en móvil (botón `Criterios` e iconos `i` por fila). En pantallas `< sm`, la leyenda se oculta temporalmente al abrir el menú móvil para evitar solapamientos.
2. **Panel Derecho (`App.tsx`):**
   - **Buscador (`SchoolSearchBar.tsx`):** Ubicado encima de las pestañas; incluye *debounce* de 180 ms, conmutador entre ámbito territorial actual y `"Todo el Perú"`, y al seleccionar un resultado enfoca el mapa y abre automáticamente la ficha.
   - **Pestañas:** `Asistente IA` (`ChatPanel`), `Ficha del colegio` (`SchoolFichaPanel` con impresión limpia `@media print`, dirección referencial de mapa, coordenadas y botón `Acercar en mapa` a zoom 17) y `Ranking` (`TerritorialRankingPanel`).
   - **Móvil (`< lg`):** Barra inferior de 4 vistas (`Mapa | Asistente | Ficha | Ranking`); pulsar `Acercar en mapa` en la ficha cambia automáticamente a la vista `Mapa` con el colegio centrado a nivel de calle.

---

## 10. Pruebas y Consideraciones para Evaluación

### 10.1 Pruebas Unitarias Automatizadas (`node:test`)

Ejecutables mediante `npx --yes tsx --test server/tools.test.ts src/utils/mapFilters.test.ts src/utils/chatResponse.test.ts`:
- `server/tools.test.ts` (9 tests): parser `parseJsonWithNaN`, `normalizeText`, `calcularBrechaTerrorial` (regional y nacional), `diagnosticarUltimaMilla`, `generarFichaIntervencion`, cascada `listarTerritorios`, buscador `buscarColegios` y formateadores `formatNominatimAddress` / `formatArcGisAddress`.
- `src/utils/mapFilters.test.ts` (1 test integral): filtrado cliente por departamento, provincia, distrito, centro poblado, electricidad, fibra y toggles de opciones.
- `src/utils/chatResponse.test.ts` (3 tests): manejo de JSON válido, detección de respuestas HTML `<!doctype` y propagación de errores HTTP JSON.

### 10.2 Alcance Real y Limitaciones Conocidas

- **Colegios `OK` sin nombre en detalle:** En los archivos fuente cargados, los colegios que ya cuentan con internet activo (`14,203`) no tienen registro en `colegios_detalle`, por lo que su ficha muestra el código local (`IE <id>`) y sus atributos de `colegios_mapa`; el filtro por `Centro poblado` aplica únicamente a colegios sin internet con ficha registrada.
- **Dirección referencial vs. dirección administrativa:** La dirección mostrada en la ficha proviene de geocodificación inversa sobre `[lat, lon]` en OpenStreetMap/ArcGIS, no de una columna oficial de dirección del Padrón MINEDU (inexistente en los JSON actuales).
- **Cachés en memoria:** Tanto el índice de datos como las cachés de resúmenes Gemma y geocodificación inversa residen en memoria del proceso Node.js (sin base de datos externa), diseñadas para un despliegue *stateless* rápido.
- **Cuota de API externa:** El asistente Gemini y los resúmenes Gemma dependen de `GEMINI_API_KEY` en variables de entorno del servidor y están sujetos a los límites por minuto del nivel de API configurado.
