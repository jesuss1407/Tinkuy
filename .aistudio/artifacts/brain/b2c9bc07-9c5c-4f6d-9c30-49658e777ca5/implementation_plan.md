# Plan de Trabajo: Calles en el Mapa, Cascada Completa de Territorio y Dirección en Ficha

Este plan responde tus tres consultas y detalla las modificaciones propuestas para **PuenteDigital Perú**: (1) mostrar avenidas, calles y vías de referencia en el mapa, (2) corregir el filtro territorial a la jerarquía oficial **Departamento → Provincia → Distrito → Centro poblado**, y (3) mostrar en la ficha del colegio su **dirección referencial según el mapa** junto con sus coordenadas y acercamiento a nivel de calle. No se modificará código hasta que apruebes este plan.

---

### Revisión del Usuario y Respuestas a tus Consultas

> [!IMPORTANT]
> **Respuestas directas a tus tres preguntas antes de implementar**:
> 1. **¿Se pueden ver avenidas y calles en Leaflet?** **Sí.** Actualmente la capa *Normal* usa un servicio que omite muchas vías locales del Perú y el zoom llegaba hasta nivel 17. Al cambiar *Normal* a **OpenStreetMap** (hasta zoom 19), agregar una capa superpuesta de **vías y carreteras** en *Satélite*, y elevar el zoom máximo, podrás ver avenidas, jirones, calles y referencias urbanas al acercarte.
> 2. **¿Puedes corregir el filtro a Departamento, Provincia, Distrito y Centro poblado?** **Sí.** Los datos cargados ya incluyen **25 departamentos/prov. constitucionales**, **196 provincias** (`100 %` de los colegios), **1,890 distritos** (`100 %`) y **26,627 centros poblados** (en los 39,508 colegios sin internet con ficha detallada).
> 3. **¿Se puede mostrar la dirección del colegio según el mapa o necesitas más información?** **Sí se puede sin archivos nuevos**, usando **geocodificación inversa** a partir de las coordenadas (`lat, lon`) que ya tienen los 55,471 colegios georreferenciados (consultando OpenStreetMap / ArcGIS en el servidor). **Alcance real**: en zonas urbanas devuelve la calle/avenida más cercana (por ejemplo, *"Jirón Echenique, Iquitos, Maynas, Loreto"*); en escuelas rurales o de selva profunda sin calles mapeadas devolverá la referencia del centro poblado/distrito y sus coordenadas GPS. *(Solo si necesitaras la dirección administrativa exacta del Padrón MINEDU —por ejemplo, manzana/lote o kilómetro de carretera no mapeado— haría falta agregar la columna `direccion` al archivo de detalle).*

---

### 1. Visión General y Objetivo

- **Qué resuelve**: Permite ubicar cualquier colegio con precisión vial sobre el mapa, filtrar exactamente por los 4 niveles administrativos del Perú (*Departamento → Provincia → Distrito → Centro poblado*) con indicadores actualizados en cada nivel, y consultar en la ficha técnica la calle o vía referencial más cercana junto con un botón para acercar el mapa a nivel de calle.
- **Público objetivo**: Equipos de campo, planificadores regionales/UGEL y funcionarios que necesitan localizar escuelas en campo y referenciar vías de acceso reales.
- **Valor principal**: Navegación territorial fiel a la estructura geográfica del Perú y referencia callejera inmediata sin requerir carga manual de nuevos archivos.

---

### 2. Experiencia de Usuario y Diseño Visual

#### Flujos de Uso Actualizados

1. **Referencias viales (avenidas y calles) en el mapa**:
   - **Capa `Normal` (OpenStreetMap)**: Muestra calles, avenidas, jirones, plazas, ríos y edificios públicos con zoom hasta nivel **19** (detalle a nivel de manzana).
   - **Capa `Satélite`**: Combina imagen satelital con capa de **vías/carreteras** y nombres de localidades para ubicar accesos y trochas sobre el terreno real.
   - **Capas `Geografía` y `Oscuro`**: Conservan su estética limpia y elevan el rango de zoom usable para mantener consistencia al inspeccionar zonas urbanas o rurales.

2. **Filtro territorial completo en el menú flotante izquierdo**:
   - Se cambia la etiqueta `"Región"` por **`Departamento`** (`Loreto` inicial o `Todo el Perú`).
   - Dentro de **`Filtro avanzado`**, la cascada funciona estrictamente en orden jerárquico:
     1. **Provincia**: Lista únicamente las provincias del departamento elegido (cuando se selecciona `Todo el Perú`, indica elegir primero un departamento para evitar mezclar provincias homónimas).
     2. **Distrito**: Lista los distritos de la provincia elegida (o de todo el departamento si no se eligió provincia).
     3. **Centro poblado**: Lista los centros poblados registrados dentro del distrito/provincia elegido.
   - Cada cambio en **Departamento, Provincia, Distrito o Centro poblado** recalcula automáticamente los **3 indicadores superiores**, el **Ranking territorial**, la **Leyenda**, el alcance del **Buscador** y reencuadra el mapa en el territorio filtrado.

3. **Dirección según el mapa en la Ficha del colegio**:
   - Al seleccionar un colegio en el mapa, ranking o buscador, su ficha muestra:
     - **Dirección referencial (mapa)**: vía/calle/avenida obtenida por geocodificación inversa desde sus coordenadas `[lat, lon]` (o indicación transparente *"Sin vía nominal en mapa (zona rural); usar coordenadas"* cuando el punto esté en área sin calles registradas).
     - **Coordenadas GPS (`lat, lon`)** en formato tabular preciso y un botón **`Acercar en mapa`** (que lleva el mapa a zoom de calle ~17 centrado en el colegio).

---

### 3. Decisiones Clave y Alternativas Evaluadas

- **Decisión 1 — Geocodificación inversa bajo demanda en el servidor con caché en memoria**:
  - *Enfoque elegido*: Consultar desde el servidor (OpenStreetMap Nominatim con respaldo automático de ArcGIS Reverse Geocode y timeout corto de ~2.5 s) solo cuando se abre la ficha de un colegio puntual, guardando el resultado en caché por `id`.
  - *Por qué*: Hay 55,471 colegios; precalcular todas las direcciones bloquearía el arranque y violaría límites de uso externos, mientras que consultar bajo demanda tarda fracciones de segundo y solo se ejecuta para el colegio consultado. Además protege contra bloqueos de CORS y mantiene un fallback claro si una zona rural no tiene calle asignada.
  - *Alternativa descartada*: Pedir primero un nuevo JSON con direcciones del Padrón MINEDU o hacer llamadas directas desde el navegador.

- **Decisión 2 — OpenStreetMap para vista callejera + capa de transporte en Satélite**:
  - *Enfoque elegido*: Usar mosaicos de **OpenStreetMap** en la capa `Normal` (verificado `200 OK`) y añadir la capa de referencia vial sobre `Satélite`.
  - *Por qué*: OpenStreetMap tiene la cartografía más completa de jirones, avenidas, carreteras y pasajes en ciudades y pueblos del Perú, solucionando la falta de referencias de calles al acercar el mapa.
  - *Alternativa descartada*: Mantener únicamente el mapa vial genérico actual, que omite nombres de vías secundarias en provincias.

- **Decisión 3 — Diccionario de provincias en la carga inicial del mapa**:
  - *Enfoque elegido*: Incluir el índice de las **196 provincias** junto al de departamentos y distritos en el payload compacto inicial del mapa.
  - *Por qué*: Ocupa menos de ~3 KB adicionales y permite que filtrar por provincia en el mapa sea instantáneo en el navegador sin esperas de red, sincronizado con los cálculos exactos del servidor.

---

### 4. Arquitectura y Flujo de Datos *(Referencia Técnica)*

```
┌────────────────────────────────────────────────────────────────────────────┐
│ CABECERA: PuenteDigital Perú  ·  Dpto. → Prov. → Dist. → CC.PP. activo     │
│ KPIs DETERMINISTAS: Colegios sin internet | Alumnos | Sin electricidad     │
├──────────────────────────────────────┬─────────────────────────────────────┤
│ MAPA LEAFLET (Zoom hasta nivel 19)   │ PANEL DERECHO                       │
│                                      │ ┌─────────────────────────────────┐ │
│ ┌──────────────────────┐   ┌───┐     │ │ Buscador de colegios            │ │
│ │ Menú Flotante Izq.   │   │ + │     │ ├─────────────────────────────────┤ │
│ │  ├─ Departamento     │   │ − │     │ │ Asistente IA | Ficha | Ranking  │ │
│ │  ├─ [Filtro avanzado]│   └───┘     │ ├─────────────────────────────────┤ │
│ │  │   ├─ Provincia    │             │ │ Ficha del Colegio               │ │
│ │  │   ├─ Distrito     │             │ │  ├─ Dirección referencial (mapa)│ │
│ │  │   └─ C. Poblado   │ ┌─────────┐ │ │  ├─ Coordenadas + [Acercar mapa]│ │
│ │  ├─ Opciones y attr. │ │ Tooltip │ │ │  ├─ Cobertura, energía, fibra   │ │
│ │  └─ Tipo de mapa:    │ ├─────────┤ │ │  └─ Qué verificar en campo      │ │
│ │     Normal (Calles)  │ │ Leyenda │ │ └─────────────────────────────────┘ │
│ └──────────────────────┘ └─────────┘ │                                     │
└──────────────┬───────────────────────┴──────────────┬──────────────────────┘
               │                                      │
               ▼                                      ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                          SERVIDOR NODE / EXPRESS                           │
│  ├─ Mapa compacto con diccionarios de Departamentos, Provincias, Distritos │
│  ├─ Catálogo territorial en cascada: Dpto → Provincia → Distrito → CC.PP.  │
│  ├─ Brecha, Ranking y Buscador filtrados por los 4 niveles                 │
│  └─ Ficha + Geocodificación inversa en caché (Nominatim -> ArcGIS fallback)│
└────────────────────────────────────────────────────────────────────────────┘
```

#### Comportamiento de Estado e Interacciones

- **Cascada territorial**: Cambiar **Departamento** limpia Provincia, Distrito y Centro poblado; cambiar **Provincia** limpia Distrito y Centro poblado; cambiar **Distrito** limpia Centro poblado. El catálogo territorial del servidor devuelve exactamente las opciones válidas para cada nivel.
- **Dirección en Ficha**: Al abrir una ficha, el servidor devuelve primero los datos deterministas y adjunta `direccion_mapa` obtenida de las coordenadas `[lat, lon]` (o caché previa). Si un colegio rural no tiene vía mapeada o falla la red externa, muestra el centro poblado/distrito y coordenadas exactas sin bloquear la ficha.
- **Acercar desde Ficha**: El botón `Acercar en mapa` enfoca el punto exacto a nivel de calle (`zoom 17`) para visualizar la avenida o acceso circundante en la capa `Normal` o `Satélite`.
