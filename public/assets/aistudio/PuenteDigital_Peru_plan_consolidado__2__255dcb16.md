# PuenteDigital Perú: Documentación Técnica y Plan de Ejecución (versión consolidada)

**Evento:** Hackathon DevFest Lima 2026 (GDG Lima)
**Fecha y sede:** sábado 12 de diciembre de 2026, UNMSM
**Duración efectiva de desarrollo:** ~7 horas
**Versión:** consolidada el 11 de diciembre de 2026 (plan final + revisión de jurado + verificación de fuentes + resultados reales del ETL + stack Google AI Studio)

---

## 1. Resumen ejecutivo

**PuenteDigital Perú** es un asistente para planificar la conectividad de los colegios. Cruza datos abiertos oficiales del MINEDU y OSIPTEL y aplica criterio de ingeniería de telecomunicaciones para indicar, colegio por colegio, qué opción de conexión conviene **evaluar primero**: internet móvil, radioenlace o satélite.

**El agente es el cerebro y el mapa es la interfaz** (tal como se describió en el correo de inscripción enviado):
* **Agente (Gemini con function calling):** responde preguntas en lenguaje natural ejecutando cálculos sobre los datos oficiales, sin inventar cifras. **Gemma** redacta el resumen para funcionarios no técnicos.
* **Mapa interactivo de conectividad escolar:** cada colegio aparece con su situación actual (si tiene o no internet y electricidad) y, si no tiene internet, con la opción de conexión más prometedora según la cobertura que tiene cerca (A1/A2 internet móvil, B radioenlace, C satélite), más la marca de **fibra óptica cercana**.
* **Salidas:** ranking de distritos por alumnos sin internet y una ficha por colegio que explica la recomendación, en qué datos se basa y qué falta verificar en campo.

No reemplaza los estudios de campo. Ayuda a decidir dónde hacerlos primero, con recomendaciones trazables y basadas en evidencia. Se presenta como **segunda opinión técnica antes de contratar**, no como denuncia de sobrecostos.

> **Lenguaje:** usar términos que entienda cualquier funcionario: "opción a evaluar primero", "qué falta verificar en campo". Evitar "prefactibilidad", "determinístico", "local educativo" (decir "colegio") en el pitch y en la interfaz.

### Propuesta de valor

> "Antes de conectar 40 mil colegios, sepamos qué infraestructura ya existe alrededor de cada uno."

---

## 2. Contexto (hechos verificados)

| # | Hecho | Fuente |
| :--- | :--- | :--- |
| 1 | En septiembre de 2026 el MINEDU anunció conectividad satelital para **40 054 instituciones educativas** sin internet (73 % de ~55 000). Hoy solo **15 260 (27 %)** tienen algún tipo de cobertura. | El Peruano, 6 set 2026; Andina |
| 2 | Inversión estimada **S/ 242 millones**: **S/ 6041 por institución** con satélite, frente a **S/ 18 184** con la conectividad disponible actualmente. | Andina; La Noticia; Panamericana |
| 3 | Meta del MINEDU: **65 % a fines de 2027** y **100 % en 2028**. (Existe otro anuncio de "100 % a julio de 2027", reportado por The News Perú; usar la cifra del MINEDU.) | Andina; La Noticia |
| 4 | El MINEDU indicó que los colegios tendrán internet **incluso sin electricidad**. PuenteDigital no critica esa decisión: **cuantifica** cuántos colegios necesitarán solución de energía. *(La mención específica a "paneles solares" venía del plan original y no se verificó: no citarla sin fuente.)* | Panamericana |
| 5 | **Consulta al mercado del MINEDU** (13 nov 2026), requerimiento v2.0 del 11 nov 2026: "Servicio de conectividad a internet para locales educativos en zonas rurales y urbanas". **4 510 locales** en 3 ítems (Urbano Norte 1 419, Urbano Sur 1 257, Rural 1 834), medio de transmisión **"Terrestre (fibra óptica y/o radioenlace) o Satelital LEO"**, servicio de **36 meses**. Locales listados por **código de local** en los Anexos 02, 03 y 04. | gob.pe/MINEDU + TDR |
| 6 | Cronograma de esa consulta: consultas 16–23 nov, absolución 24 nov–1 dic, acto público 2–3 dic de 2026. **Ya cerró.** Lo siguiente es el procedimiento de selección. | TDR / SEACE |
| 7 | **Ley 32744** (2 nov 2026) autoriza a la PCM a implementar conectividad satelital en locales de Educación, Salud e Interior, incluyendo equipamiento satelital, estabilizadores y **adecuaciones eléctricas**. | El Peruano, Ley 32744 |
| 8 | OSIPTEL publica en datosabiertos.gob.pe la cobertura móvil por centro poblado, operadora y tecnología (información al 2025-IV, actualizada a mayo de 2026), separando **cobertura garantizada** (con indicadores de calidad exigibles) y **capacidad adicional de red** (desempeño variable). Es cobertura **declarada por las operadoras**, no medida en campo; Checa tu Señal muestra la misma información en un mapa. Por eso el producto dice **"4G declarado, por verificar en campo"**. | datosabiertos.gob.pe *(el informe de OSIPTEL sobre inexactitud se vio en una búsqueda, pero no se guardó el enlace: ubicarlo antes de citarlo)* |
| 9 | **Contexto de debate (no es un hecho sobre el resultado):** la prensa sectorial asoció el plan satelital del MINEDU con Starlink y reportó cuestionamientos de la industria; también hay opiniones del sector sobre riesgo de duplicidad de inversión. No se encontró un documento oficial del MINEDU que nombre a Starlink como proveedor. **Usar solo como respaldo para preguntas del jurado, nunca como afirmación en el pitch.** | TeleSemana, 11 set 2026; opinión en LinkedIn (no es fuente oficial) |
| 10 | En **Giga Maps** (UNICEF/UIT), el Perú tiene **108,5 mil colegios registrados** (puntos azules) y **todos figuran con conectividad "desconocida"**: 0 conectados, 0 no conectados. Giga ya sabe **dónde** están los colegios, pero no **si tienen internet**. *(Los 108,5 mil incluyen colegios públicos y privados y probablemente cuentan servicios educativos; no compararlos directamente con nuestros 55 473 locales públicos.)* | Verificado por Angel en maps.giga.global el 11 dic 2026 (vista "Schools", leyenda "Connectivity status"). **Usar la captura de la leyenda en la diapositiva.** |

### Lo que NO se debe decir en el pitch

* "Esta semana el Estado está recibiendo cotizaciones" o "cierre el 11 de diciembre": no hay fuente.
* "El Estado cotiza satélite para todos": el TDR de 4 510 locales admite fibra, radioenlace o LEO.
* Mezclar los dos procesos: el plan de **40 054 colegios es satelital**; la opción de **fibra, radioenlace o LEO** es del requerimiento de **4 510 locales**.
* "No existe ningún análisis así": decir "no hay un análisis público que cruce estos datos colegio por colegio".
* "Aquí hay sobrecosto / desperdicio": usar "aquí conviene evaluar primero otra alternativa".
* "El Perú está en gris en Giga Maps": los puntos son **azules** (conectividad desconocida). Decir "Giga tiene ubicados 108 mil colegios del Perú, pero no sabe si alguno tiene internet".
* "Comprar solo Starlink es perjudicial" o "el MINEDU contrató a Starlink": no hay documento oficial que lo respalde, y el TDR de 4 510 locales admite varias tecnologías.

### Por qué este proyecto es oportuno

El TDR del MINEDU ya acepta varias tecnologías, pero **no dice qué tecnología le corresponde a cada local**: esa decisión queda en manos del postor. Los datos para decidirlo existen, pero están dispersos entre el MINEDU (ESCALE), OSIPTEL y otras entidades. *(Pronatel no está en el MVP: no mencionarlo como fuente.)* PuenteDigital hace ese cruce con datos abiertos y lo deja auditable.

---

## 3. Alineación con las bases del hackathon

| Criterio | Cómo lo cumple PuenteDigital |
| :--- | :--- |
| **Tracks** | IA para Impacto Social (datos abiertos del Perú + ODS) y Agentes de IA y Automatización (function calling sobre herramientas determinísticas). |
| **ODS 4, meta 4.a** | Alineación directa: el **indicador 4.a.1** mide la proporción de escuelas con acceso a electricidad, internet con fines pedagógicos y computadoras. Es literalmente lo que calculamos. |
| **ODS 9, meta 9.c** | Complementaria: acceso universal y asequible a las TIC e internet. (La meta original habla de países menos adelantados y tenía plazo en 2020; no usarla como argumento principal.) |
| **Gemini** | Orquestador con *function calling* sobre 3 herramientas deterministas del servidor (Node.js, sobre los JSON). Interpreta resultados, **no calcula ni inventa métricas**. La app se construye con **Google AI Studio** (modo Build). |
| **Gemma** | Un solo rol visible: convertir el diagnóstico ya calculado en un **resumen ejecutivo en lenguaje sencillo** para el director de UGEL, dentro de la ficha. No modifica cifras. En producción se consume **vía API de AI Studio** (no Ollama dentro de Cloud Run). |
| **Kaggle** | Dataset procesado y notebook de validación **preparados localmente el viernes y publicados el sábado** en los primeros 20 minutos del evento. Medio de publicación, no dependencia de ejecución. |
| **GitHub** | Repo público con README, el ETL en `etl/` y el código de la app sincronizado desde AI Studio; despliegue activo en **Google Cloud Run** (botón Publish de AI Studio). |

> **Preparación previa:** las bases no dicen si se permite trabajo antes del evento. Criterio adoptado: el viernes solo se descargan y procesan datos **en local**, se escribe el notebook y se crean cuentas y credenciales. Nada se publica antes del sábado (Kaggle muestra la fecha de creación). El código de la app se escribe durante la jornada.

---

## 4. Usuarios objetivo

1. **Planificadores de UGEL y gobiernos regionales (principal):** ranking de distritos y locales por alumnos afectados y ficha técnica para sus expedientes.
2. **Ingenieros de preventa e integradores rurales:** colegios sin internet en centros poblados con 4G declarado o cerca de uno, o con fibra óptica cercana; insumo para ofertas en procesos como el de los 4 510 locales.
3. **Auditores ciudadanos, ONG y cooperación:** fiscalización de la brecha con datos públicos y trazables.

---

## 5. Arquitectura del MVP (construida con Google AI Studio)

```text
[Navegador]
    │
    ▼
[Frontend React: Leaflet (canvas, mapa base oscuro CARTO) + KPIs + chat + ficha]
    │
    ▼
[Servidor Node.js en Cloud Run]  ← generado y publicado desde Google AI Studio (modo Build)
    ├── GET  /api/mapa        → puntos [lat, lon, opción, id] de los 55 473 colegios
    ├── GET  /api/ficha/:id   → ficha del colegio + resumen de Gemma
    └── POST /api/chat        → agente Gemini (function calling)
             ├── Tool 1: calcular_brecha_territorial(departamento, provincia?, distrito?)
             ├── Tool 2: diagnosticar_ultima_milla(departamento, provincia?, distrito?, opcion?, limite?)
             └── Tool 3: generar_ficha_intervencion(id)
                      │
                      ▼
             [colegios_mapa.json + colegios_detalle.json]  (cargados en memoria al iniciar)
```

**Qué se le entrega a AI Studio:** solo `colegios_mapa.json`, `colegios_detalle.json` y el prompt de la sección 15. No el ZIP ni este documento.

**Dónde va cada cosa:**

| Material | Destino |
| :--- | :--- |
| `colegios_mapa.json`, `colegios_detalle.json` | AI Studio (la app) |
| `kaggle_dataset/` (CSV, parquet, ranking, calidad, validación) + `exploracion_brecha.ipynb` + `descripcion_kaggle.txt` | Kaggle |
| `scripts/` (ETL en Python) | GitHub, carpeta `etl/` |
| Código de la app | GitHub, sincronizado desde AI Studio (*Settings → GitHub*) |
| `cifras_pitch.md` | Diapositivas |
| `puentedigital_curado.duckdb` | **Ya no se usa** (era para la versión Python) |

**Costos:** AI Studio es gratis; Gemini y Gemma en el nivel gratuito de la API (opcional: recarga mínima de 10 USD si se choca con el límite); Cloud Run dentro del nivel gratuito, pero requiere cuenta de facturación. El crédito de 300 USD de prueba **no** cubre la Gemini API.

**Plan B si AI Studio falla:** Python + FastAPI + `gcloud run deploy --source .` con los mismos JSON.

---

## 6. Capa de datos (verificada con los archivos descargados el 11 dic 2026)

**Unidad de análisis: el local educativo público (`CODLOCAL`).** El internet y la electricidad se registran por local, no por código modular. Un mismo local agrupa inicial, primaria y secundaria; los alumnos se suman por local para no contarlos dos veces.

| Fuente | Portal | Archivo | Campos usados |
| :--- | :--- | :--- | :--- |
| MINEDU, Padrón del Censo Educativo 2025 (marco censal) | ESCALE | `00_Padron.zip` → `Padron.dbf` | `CODLOCAL`, `TALUM` (alumnos), `CODCP_INEI` (10), `NLAT_IE`, `NLONG_IE`, `GESTION` (1 y 2 = pública), `ESTADO`, `D_DPTO/D_PROV/D_DIST`, `ZFRONTERA`, `VRAEM` |
| MINEDU, Padrón web al 03-12-2026 | ESCALE | `Padron_web_20261203.zip` → `Padron_web.dbf` | Completa coordenadas y código de centro poblado faltantes; ubica colegios con fibra (cualquier gestión) |
| MINEDU, Censo Educativo 2026, Local Educativo | ESCALE | `20_Local_Cabecera.zip` → `Local_Cabecera.csv` | `P3116` internet (SI/NO) · `P319` fuente de energía (1 red pública … 4 paneles solares … 7 no tiene) · `P3116_NO_1` docentes usan datos móviles dentro del local |
| MINEDU, Censo Educativo 2026, Local Educativo | ESCALE | `24_Local_Internet.zip` → `Local_Internet.csv` | Una fila por línea: `P3116_2` activa · `P3116_4` medio (02 fibra, 03 HFC, 05 satelital, 07 módem USB, 08 radioenlace…) · `P3116_5` entidad que financia |
| OSIPTEL, cobertura móvil por centro poblado, empresa operadora y tecnología | **datosabiertos.gob.pe** | CSV + diccionario | `Ubigeo` (10 = código de centro poblado), **`Latitud`, `Longitud`**, y por operadora y tecnología: `_CG` (cobertura garantizada) y `_CG+CAR` (garantizada + capacidad adicional), como % del área del centro poblado. Información al **2025-IV, actualizada a mayo de 2026** |
| MINEDU, Listado de servicios educativos escolarizados | **datosabiertos.gob.pe** | CSV + diccionario | Fuente complementaria: **no trae** `CODLOCAL`, coordenadas ni alumnos (y su diccionario está rotulado como "programas no escolarizados"). No se usa en el cruce |

**Notas de los archivos:**
* Los nombres de columnas del Censo 2026 (`P319`, `P3116…`) difieren de los del diccionario (`LE_VAR091`, `LE_VAR131…`); la equivalencia se confirmó por número de pregunta.
* Las coordenadas del Censo 2026 vienen en cero (anonimizadas): se usan las del Padrón.
* **OSIPTEL sí trae coordenadas** de cada centro poblado: las distancias se calculan con ubicaciones reales.
* **Llave de cruce:** `CODCP_INEI` (10 dígitos = UBIGEO de 6 + 4 del centro poblado) ↔ `Ubigeo` de OSIPTEL.

**Cómo citar las fuentes (pitch, README, interfaz):** "Plataforma Nacional de Datos Abiertos (OSIPTEL) y Censo Educativo de ESCALE-MINEDU".

**Terminología de OSIPTEL:**
* **Cobertura garantizada (CG):** zona donde la operadora declara brindar el servicio cumpliendo los indicadores de calidad normados por OSIPTEL.
* **Capacidad adicional de red (CAR):** se extiende desde la zona garantizada hasta un límite de intensidad de señal; hay servicio, pero con desempeño variable.
* **Checa tu Señal** muestra en un mapa esta misma información declarada por las operadoras. **No es una medición en campo.**

### Calidad de datos (resultado real)

| Indicador | Resultado |
| :--- | :--- |
| Locales públicos activos | **55 473** (6 731 402 alumnos) |
| Coordenadas válidas | **100 %** |
| Presentes en el Censo Educativo 2026 | **98,4 %** (885 no censados: sin dato de internet) |
| Con dato de electricidad | **96,8 %** |
| Centro poblado asignado por cercanía (sin código válido o no figura en OSIPTEL) | **5 180**, de ellos **1 131** a más de 2 km (baja confianza) |

Comparación con las cifras oficiales: con internet activo **14 203 (25,6 %)** vs. 15 260 (27 %) del MINEDU; sin internet o con internet inactivo **39 508** vs. 40 054 del MINEDU.

---

## 7. Escenarios (solo locales públicos sin internet o con internet inactivo)

En la interfaz se muestran como **"opción a evaluar primero"**, no como diagnóstico definitivo.

| Escenario | Regla | Nacional | Qué falta verificar en campo |
| :--- | :--- | ---: | :--- |
| **A1. Internet móvil (4G garantizado)** | Su centro poblado tiene 4G/5G **garantizado** en ≥ 50 % del área (alguna operadora) | 8 131 | Señal real dentro del colegio, capacidad, ubicación de antena |
| **A2. Internet móvil (4G en capacidad adicional)** | 4G/5G ≥ 50 % solo sumando la **capacidad adicional de red** | 21 493 | Igual que A1; el desempeño puede ser variable |
| **B. Radioenlace** | Sin 4G propio, pero hay un centro poblado con 4G declarado a ≤ 15 km (distancia real con coordenadas de OSIPTEL) | 7 713 | Línea de vista, perfil del terreno, zona de Fresnel, altura de antenas, energía |
| **C. Satélite** | Sin 4G propio ni cercano | 2 171 | Suministro eléctrico o kit solar |

Umbral (50 %) y radio (15 km) son configurables.

**Marcas adicionales (no son escenarios):**
* **Sin electricidad:** `P319` = 7 ("no tiene"). Nacional: **4 772**. Si falta el dato: "energía sin dato".
* **Fibra óptica cercana:** un colegio vecino (cualquier gestión) tiene una línea de fibra activa (FTTH o HFC) a ≤ 3 km. No identifica operador ni capacidad. Nacional: **12 223**.
* **Evidencia de campo:** los docentes ya usan datos móviles dentro del local (`P3116_NO_1` = SÍ). Nacional: **23 367**.
* **Centro poblado asignado por cercanía:** cuando el padrón no trae un código válido, se usa el centro poblado de OSIPTEL más cercano; si está a más de 2 km, se marca como baja confianza.

**Regla de abstención:** si falta un dato esencial, la herramienta dice "requiere verificación de campo". Gemini tiene instrucción explícita de no completar datos faltantes.

### Priorización

Ranking de distritos y colegios **por alumnos sin internet**. Sin factores ponderados arbitrarios.

---

## 8. Validación de las reglas (resultado real)

**1. Evidencia de campo (métrica principal).** Entre los colegios públicos sin internet, porcentaje donde los docentes ya usan datos móviles dentro del local (Censo 2026, pregunta 3.1.16):

| A1 | A2 | B | C |
| :---: | :---: | :---: | :---: |
| **78,1 %** (n = 7 817) | 66,9 % (n = 20 859) | 36,5 % (n = 7 596) | 24,8 % (n = 2 152) |

El porcentaje baja de forma escalonada: las reglas separan bien los casos según evidencia reportada por los propios colegios.

**2. Colegios que ya tienen internet: medio de conexión vs. zona.**

| Medio activo | Locales | A1 | A2 | B | C |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Fibra óptica | 5 932 | 70,5 % | 27,2 % | 2,2 % | 0,1 % |
| Móvil (módem USB) | 289 | 59,9 % | 34,3 % | 4,8 % | 1,0 % |
| Radioenlace | 397 | 24,2 % | 65,2 % | 10,3 % | 0,3 % |
| Satelital | 3 120 | 21,6 % | 61,5 % | 13,6 % | 3,3 % |

**Lectura honesta:** la fibra está sobre todo en zonas A1 y el satélite sobre todo en zonas A2. Que haya satélite en zonas con 4G declarado puede indicar que se eligió satélite pese a la señal disponible, o que esa señal no era suficiente dentro del local. Los datos no permiten distinguirlo: **no se presenta como acierto ni como desperdicio**. *(La validación propuesta inicialmente, "los colegios con satélite deben caer en zona C", no se cumple y se descartó.)*

Detalle completo en `validacion.md` y en el notebook de Kaggle.

---

## 9. Alcance definitivo del MVP

| Elemento | Decisión |
| :--- | :--- |
| ETL MINEDU + OSIPTEL | ✅ Hecho el viernes (`scripts/etl_cruce_ubigeo.py`) |
| Reporte de calidad y validación | ✅ Hechos (`reporte_calidad.md`, `validacion.md`) |
| Ranking por alumnos sin internet | ✅ Hecho (`ranking_distritos.csv`) |
| Escenarios A1/A2/B/C + marcas + abstención | ✅ Calculados; se muestran como "opción a evaluar primero" |
| App (frontend + servidor) | Generada con Google AI Studio (modo Build) a partir del prompt de la sección 15 |
| Gemini function calling | Obligatorio (sábado) |
| Gemma (API) | Solo resumen en la ficha (sábado) |
| Kaggle | ✅ Preparado el viernes; se publica el sábado (primeros 20 min) |
| **Mapa Leaflet** | Puntos por colegio, sin polígonos. **Dos capas:** colegios **con internet** (verde; por tipo de conexión) y colegios **sin internet** coloreados por opción A1/A2/B/C. Marcas visibles de "sin electricidad" y "fibra óptica cercana". Filtro por departamento/provincia/distrito. Vista inicial: **Loreto**. |
| Ficha técnica | HTML imprimible, sin PDF |
| Fuente y fecha de corte | Visibles en cada respuesta del chat y en cada ficha |
| Cloud Run | Publicar desde AI Studio apenas la primera versión funcione |
| Anexos del TDR | Opcional (no descargados) |

**Región de la demo:** **Loreto** como principal (muestra las cuatro opciones y el problema de energía) y **Huancavelica** como contraste (casi todo se resuelve con móvil).

**Orden de sacrificio si hay atraso:** reducir la ficha a una página, simplificar el chat, reducir el mapa (sin filtros; si hace falta, solo la capa de colegios sin internet). **Nunca** quedarse sin mapa (el correo de inscripción lo promete) ni sacrificar el cruce de datos, las tools, la demo del agente con Gemini ni Cloud Run.

---

## 10. Formato de respuesta de la ficha técnica

Cada ficha muestra el **porqué** y sus límites:

```text
Recomendación preliminar: IE [nombre] (local [CODLOCAL]), [distrito], [provincia]
Alumnos: [n]
Cobertura en su centro poblado: [4G garantizado x % / 4G en capacidad adicional x % / sin 4G] ([operadoras])
Opción a evaluar primero: B. Radioenlace
  Centro poblado con 4G declarado a [x] km (distancia en línea recta)
  Electricidad en el local: [red pública / paneles solares / no tiene / sin dato]
  Fibra óptica cercana: [un colegio vecino está conectado por fibra a x km / no]
  Docentes usan datos móviles dentro del local: [sí / no / sin dato]
  [Si aplica] Centro poblado asignado por cercanía (x km)

Evidencia y limitaciones
  MINEDU: Padrón 2025 y Censo Educativo 2026 (autodeclarado; coordenadas referenciales)
  OSIPTEL: cobertura declarada por las operadoras, 2025-IV (act. mayo 2026)
  No equivale a medición de señal en campo
  Línea de vista y zona de Fresnel no comprobadas

Qué falta verificar en campo: [señal real en el colegio / línea de vista / energía]
Ver cobertura en el mapa de OSIPTEL: Checa tu Señal

Resumen para funcionarios (Gemma): [3 líneas en lenguaje sencillo]
```

---

## 11. Checklist del viernes 11 de diciembre

- [x] **Enviar la inscripción** a gdglima@gmail.com.
- [x] Descargar los datos (OSIPTEL de datosabiertos.gob.pe; Padrón 2025, Padrón web 03-12-2026 y Censo 2026 Local Educativo de ESCALE).
- [x] Confirmar las variables de internet y electricidad en el diccionario 2026.
- [x] Correr el ETL, el reporte de calidad y la validación.
- [x] Sacar las cifras de Loreto, Huancavelica y nacionales (`cifras_pitch.md`).
- [x] **Preparar Kaggle sin publicar:** `kaggle_dataset/`, notebook ejecutado y `descripcion_kaggle.txt` (en `PuenteDigital_datos_procesados.zip`).
- [x] Tomar captura de Giga Maps: leyenda "Connectivity status" con 0 conectados, 0 no conectados, 108,5 mil desconocidos.
- [ ] Crear y **verificar con teléfono** la cuenta de Kaggle.
- [ ] Crear la cuenta/proyecto de Google Cloud con facturación activa y la API key de AI Studio. *(El "Hola Mundo" de Cloud Run pasa al sábado: hoy no hay laptop y no se publica nada antes del evento.)*
- [ ] Confirmar en AI Studio el modelo Gemini Flash vigente y el acceso a Gemma vía API.
- [ ] Preparar 4 o 5 diapositivas base con las cifras reales de `cifras_pitch.md`.
- [ ] Copiar `PuenteDigital_datos_procesados.zip` a la laptop (y a un USB o Drive de respaldo).
- [ ] Tener el hotspot del celular listo como respaldo de internet.

---

## 12. Plan del sábado (horario real: hasta ~15:00; desde las 10:30 quedan ~4 h)

| Hora | Trabajo | Herramienta | Prioridad |
| :--- | :--- | :--- | :--- |
| **10:30–10:50** | Pegar el prompt (sección 15) en AI Studio con los dos JSON. Mientras genera: publicar en **Kaggle** (dataset + notebook) | AI Studio, Kaggle | Crítica |
| **10:50–11:30** | Revisar la primera versión: Loreto = 3 283 sin internet, el chat muestra la herramienta usada, la ficha trae datos reales. Corregir de a un problema | AI Studio | Crítica |
| **11:30–11:45** | ⚠️ **Primer Publish en Cloud Run** (aunque falten detalles) | AI Studio → Cloud Run | Crítica |
| **11:45–12:00** | Crear el repo en GitHub, subir `etl/` y conectar AI Studio | GitHub | Alta |
| **12:00–13:15** | Mejorar mapa (filtros, leyenda), ficha y chat. Almorzar mientras genera | AI Studio | Alta |
| **13:15–13:40** | Republicar + README (enlaces a Kaggle, validación, fuentes) | AI Studio, GitHub | Alta |
| **13:40–14:20** | Diapositivas con `cifras_pitch.md` y la captura de Giga Maps; grabar video de respaldo de 90 s; ensayar el pitch | — | Crítica |
| **14:20–15:00** | Margen y pitch | — | — |

**Reglas:** si a las 11:45 no se ha publicado, publicar igual. Si a las 13:15 algo no funciona, se recorta (ficha → filtros → chat), nunca el mapa, el agente ni Cloud Run.

---

## 13. Pitch de 3 minutos

**1. El problema (0:00 a 0:40)**
"En Loreto, **219 mil alumnos** estudian en colegios públicos sin internet. En todo el país son más de 2 millones. En septiembre, el MINEDU anunció internet satelital para más de 40 mil colegios, con 242 millones de soles. Y en noviembre abrió una consulta al mercado para conectar 4 510 locales con fibra, radioenlace o satélite LEO. Pero el requerimiento no dice qué tecnología le corresponde a cada colegio. Los datos para decidirlo existen, pero están dispersos: por eso, en el mapa mundial de conectividad escolar de UNICEF, los 108 mil colegios del Perú aparecen con conectividad desconocida."

**2. La solución (0:40 a 1:15)**
"Creamos PuenteDigital Perú, un asistente con IA para planificar la conectividad escolar. Cruzamos datos del MINEDU y OSIPTEL con criterios de ingeniería para indicar, colegio por colegio, qué opción conviene evaluar primero: internet móvil, radioenlace o satélite. Lo que ves es un mapa; lo que lo hace inteligente es un agente: Gemini responde tus preguntas haciendo cálculos sobre los datos oficiales, sin inventar cifras, y Gemma las traduce para el funcionario. No reemplazamos el estudio de campo: ayudamos a decidir dónde hacerlo primero."

**3. Demo (1:15 a 2:30)**
* Abrir el mapa de Loreto: verde = con internet; colores A1/A2/B/C = sin internet, según la opción a evaluar.
* Número estrella: "En Loreto, de **3 283** colegios públicos sin internet, **957** tienen 4G declarado en su propio pueblo, **1 165** podrían conectarse por radioenlace desde un pueblo con 4G cercano, y para **1 161** el satélite es la opción. Y **1 995** ni siquiera tienen electricidad."
* Contraste: "En Huancavelica es al revés: de 1 906 colegios sin internet, **1 687** tienen 4G declarado y solo **3** necesitarían satélite."
* Validación: "¿Cómo sabemos que funciona? El Censo 2026 pregunta si los docentes usan sus datos móviles dentro del colegio. En los colegios que clasificamos como 4G garantizado, el **78 %** dice que sí; en los de satélite, solo el **25 %**."
* Consulta en vivo: "¿Qué distritos de Loreto concentran más alumnos sin internet y qué opción conviene evaluar?"
* Clic en un colegio, generar su ficha y mostrar el recuadro de evidencia y limitaciones.
* Reporte de calidad: "Estos son los registros que tuvimos que asignar por cercanía. Lo transparentamos."

**4. Cierre (2:30 a 3:00)**
"PuenteDigital es una segunda opinión técnica antes de contratar: convierte datos públicos dispersos en información accionable para planificar la conectividad escolar, alineada al indicador 4.a.1 de los ODS. Conectar una escuela no empieza instalando una antena: empieza entendiendo qué infraestructura tiene alrededor. El código está en GitHub, los datos en Kaggle y la app corriendo en Cloud Run."

### Preguntas probables del jurado

| Pregunta | Respuesta corta |
| :--- | :--- |
| "¿Qué tan confiable es la cobertura de OSIPTEL?" | Es cobertura declarada por las operadoras. Separamos la **garantizada** (con indicadores de calidad exigibles) de la **capacidad adicional** (desempeño variable), y la contrastamos con lo que reportan los propios colegios: donde clasificamos 4G garantizado, el 78 % de los docentes ya usa datos móviles adentro. |
| "¿Y Checa tu Señal?" | Muestra la misma información declarada por las operadoras, en un mapa. Nosotros la cruzamos colegio por colegio y la enlazamos desde cada ficha. |
| "¿Por qué 15 km para radioenlace?" | Es un umbral configurable para una primera revisión; la línea de vista y el perfil del terreno se verifican después en campo. |
| "¿Por qué Loreto?" | Es donde se ven las cuatro opciones y el problema de energía: 1 995 colegios sin internet tampoco tienen electricidad. |
| "¿El MINEDU no hizo ya este análisis?" | El TDR deja el medio a criterio del postor y los datos no están publicados de forma cruzada. Nosotros lo hacemos abierto y reproducible. |
| "¿Hay satélite donde ya hay 4G?" | Los colegios conectados por satélite están mayormente en zonas de 4G en capacidad adicional. Puede ser una mala elección o que la señal no alcanzaba dentro del colegio: los datos no permiten distinguirlo, por eso no lo presentamos como desperdicio. |
| "¿Por qué Gemma si ya usan Gemini?" | Gemini orquesta y razona sobre las tools; Gemma, más liviano, redacta el resumen para el funcionario sin tocar cifras. |
| "¿Cifras inventadas por el LLM?" | Ninguna: todas salen de SQL; el LLM se abstiene si falta un dato. |
| "¿Por qué no basta con el satélite?" / "¿Qué opinan de usar Starlink para todos?" | "Hubo cuestionamientos del sector sobre depender de una sola tecnología. Nosotros no tomamos partido: el satélite es la mejor opción en muchos colegios aislados. Lo que hacemos es mostrar qué infraestructura existe alrededor de cada colegio para que la decisión se base en datos, colegio por colegio." |

---

## 14. Riesgos y planes B

| Riesgo | Plan B |
| :--- | :--- |
| Falla la API de Gemini o el Wi-Fi en la demo | Consulta de Loreto cacheada + video de respaldo de 90 s. |
| Falla el Publish de AI Studio | Vincular facturación al proyecto y reintentar; si no, exportar el código y `gcloud run deploy --source .` |
| AI Studio genera código que inventa cifras | Revisar que el chat muestre la herramienta usada y que Loreto dé 3 283; corregir con un prompt puntual |
| Límite del nivel gratuito de Gemini | Consulta de Loreto cacheada; si hace falta, recargar 10 USD en AI Studio |
| Gemma no responde | La ficha se muestra sin el recuadro de resumen; nada más depende de Gemma. |
| Wi-Fi saturado al publicar en Kaggle | Hotspot del celular; el paquete pesa ~17 MB. |
| Se pierde el ZIP de datos | Copia en USB o Drive; el ETL se puede volver a correr con los archivos originales (~2 min). |
| Pregunta sobre los 1 131 colegios con asignación de baja confianza | Están marcados en la ficha y en el reporte de calidad; se recomiendan para verificación prioritaria. |

---

## 15. Prompt para Google AI Studio (modo Build)

Subir junto con `colegios_mapa.json` y `colegios_detalle.json`, en el mismo mensaje. Verificar después: Loreto = 3 283 colegios sin internet; el chat muestra la herramienta usada; la ficha trae datos reales.

```text
Crea "PuenteDigital Perú", una app web en español para planificar la conectividad de los colegios públicos del Perú. Frontend React + servidor Node.js. Diseño limpio, apto para celular y escritorio.

DATOS (subidos como archivos; cárgalos en el SERVIDOR al iniciar):
1) colegios_mapa.json: {columnas, filas}. Columnas: id, lat, lon, op, alumnos, dpto, prov, dist, luz, fibra, doc.
   - op: OK = con internet; A1 = internet móvil (4G garantizado); A2 = internet móvil (4G en capacidad adicional); B = radioenlace; C = satélite; SD = sin dato.
   - luz: 0 = sin electricidad, 1 = con electricidad, 2 = sin dato. fibra: 1 = fibra óptica cercana (≤3 km). doc: 1 = docentes usan datos móviles dentro del colegio, 0 = no, 2 = sin dato.
2) colegios_detalle.json: {columnas, filas}, solo colegios sin internet, unir por id. Columnas: id, nombre, centro_poblado, cob_4g_garantizada_pct, cob_4g_total_pct, operadoras_4g, pueblo_4g_cercano, km_pueblo_4g, energia, km_fibra, docentes_datos, cp_asignado_por_cercania.

REGLA PRINCIPAL: toda cifra mostrada o dicha por el asistente debe salir de funciones del servidor que lean estos JSON. El modelo NUNCA inventa números. Si falta un dato, decir "requiere verificación en campo".

ENDPOINTS DEL SERVIDOR:
- GET /api/mapa → puntos compactos [lat, lon, op, id] de todos los colegios.
- GET /api/ficha/:id → ficha del colegio (datos de ambos JSON) + resumen de Gemma.
- POST /api/chat → asistente con Gemini usando function calling.

3 HERRAMIENTAS (funciones deterministas en el servidor, declaradas a Gemini para function calling):
1) calcular_brecha_territorial(departamento, provincia?, distrito?): total de colegios, con internet (op=OK), sin internet (op en A1, A2, B, C, SD), alumnos sin internet, conteo por A1/A2/B/C, sin electricidad (luz=0 entre los sin internet), con fibra cercana, y top 5 distritos por alumnos sin internet. Comparar nombres sin mayúsculas ni tildes.
2) diagnosticar_ultima_milla(departamento, provincia?, distrito?, opcion?, limite=10): colegios sin internet del lugar, opcionalmente filtrados por opción, ordenados por alumnos (descendente), con id, nombre, distrito, alumnos y opción.
3) generar_ficha_intervencion(id): todos los datos del colegio.

GEMINI (modelo Flash): system prompt "Eres un asistente de planificación de conectividad escolar. Usa siempre las herramientas para obtener cifras. Responde en español, breve, citando las cifras exactas que devuelven las herramientas, y termina con la fuente: Censo Educativo 2026 y Padrón 2025 (MINEDU), cobertura declarada por operadoras OSIPTEL 2025-IV."
GEMMA: en /api/ficha, recibe los datos ya calculados del colegio y escribe 3 líneas en lenguaje sencillo para un funcionario no técnico, sin agregar cifras nuevas.

PANTALLA:
- Arriba: título, selector de región (vista inicial: Loreto; opción "Todo el Perú") y 3 indicadores: colegios sin internet, alumnos afectados, sin electricidad (calculados con la herramienta 1).
- Mapa con Leaflet usando preferCanvas: true y mapa base oscuro de CARTO. Un círculo por colegio, colores: OK gris #8E9AA3 (pequeño), A1 azul oscuro #1E3A8A, A2 celeste #7DB3F5, B naranja #E8742A, C anillo marrón #4A1D0A con relleno blanco, SD gris claro. Leyenda con los conteos. Filtros: por opción, "solo sin electricidad", "solo fibra cercana".
- Al tocar un colegio: panel de ficha con nombre, alumnos, opción a evaluar primero, cobertura en su pueblo (garantizada y total), operadoras, pueblo con 4G más cercano y distancia, electricidad, fibra cercana, docentes usan datos móviles, "qué falta verificar en campo" (A1/A2: medir señal dentro del colegio; B: línea de vista y perfil del terreno; C: energía o kit solar), resumen de Gemma y la nota: "Cobertura declarada por las operadoras; no equivale a medición en campo".
- Panel de chat con 2 preguntas sugeridas: "¿Qué distritos de Loreto concentran más alumnos sin internet y qué opción conviene evaluar?" y "¿Cuántos colegios sin internet de Loreto no tienen electricidad?". Mostrar qué herramienta usó el asistente.

La API key va solo en el servidor.
```
