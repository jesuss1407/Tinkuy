import type {
  BrechaTerritorialResult,
  BuscarConexionFibraResult,
  ColegioDetalleRow,
  ColegioDiagnosticoItem,
  ColegioFibraCercanaItem,
  ColegioFibraRow,
  ColegioMapaRow,
  ColegiosCercaDeFibraResult,
  DiagnosticoUltimaMillaResult,
  DistritoBrecha,
  FichaIntervencionData,
  NodoCercanoCoords,
  OpcionConectividad,
  OpcionSinInternet,
  PronatelNodoRow,
  SchoolSearchItem,
  SearchApiResponse,
  TerritoriosApiResponse,
} from '../shared/types.ts';

export const FUENTE_OFICIAL =
  'Censo Educativo 2026 y Padrón 2025 (MINEDU), cobertura declarada por operadoras OSIPTEL 2025-IV.';

export const FUENTE_PRONATEL =
  'PRONATEL/MTC (feb. 2022), vía GeoPeru.';

export const NOTA_PRONATEL =
  'Fuente: PRONATEL/MTC (feb. 2022), vía GeoPeru. Distancia en línea recta; el tendido real es mayor y la capacidad del nodo debe confirmarse.';

export const NOTA_COBERTURA =
  'Cobertura declarada por las operadoras; no equivale a medición en campo';

export const OPCION_ETIQUETAS: Record<OpcionConectividad, string> = {
  OK: 'Con internet activo',
  A1: 'A1 · Internet móvil (4G garantizado)',
  A2: 'A2 · Internet móvil (4G en capacidad adicional)',
  B: 'B · Radioenlace',
  C: 'C · Satélite',
  SD: 'Por confirmar (internet sin dato)',
};

export function isSinInternetOp(op: OpcionConectividad): op is OpcionSinInternet {
  return op === 'A1' || op === 'A2' || op === 'B' || op === 'C';
}

export function normalizeText(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function isNationalScope(departamento?: string | null): boolean {
  const norm = normalizeText(departamento);
  return (
    norm === '' ||
    norm === 'todo el peru' ||
    norm === 'peru' ||
    norm === 'nacional' ||
    norm === 'todos'
  );
}

export interface DataIndex {
  mapaRows: ColegioMapaRow[];
  detalleById: Map<string, ColegioDetalleRow>;
  mapaById: Map<string, ColegioMapaRow>;
  fibraById: Map<string, ColegioFibraRow>;
  nodos: PronatelNodoRow[];
  departamentos: string[];
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestNodeCoords(
  nodos: PronatelNodoRow[],
  lat: number | null,
  lon: number | null,
  fibraRow: ColegioFibraRow | null
): NodoCercanoCoords | null {
  if (lat === null || lon === null || nodos.length === 0) return null;

  const targetRed = fibraRow?.nodo_red?.trim().toUpperCase() || null;
  const targetLugar = normalizeText(fibraRow?.nodo_lugar);

  let bestNode: PronatelNodoRow | null = null;
  let bestScore = Infinity;

  for (const nodo of nodos) {
    const dist = haversineKm(lat, lon, nodo.lat, nodo.lon);
    let score = dist;
    if (targetRed && nodo.red !== targetRed) {
      score += 5; // slight tie-breaker penalty if network differs
    }
    if (
      targetLugar &&
      (normalizeText(nodo.localidad) === targetLugar ||
        normalizeText(nodo.distrito) === targetLugar)
    ) {
      score -= 0.15; // slight preference for exact name match at same distance
    }
    if (score < bestScore) {
      bestScore = score;
      bestNode = nodo;
    }
  }

  if (!bestNode) return null;
  return {
    lat: bestNode.lat,
    lon: bestNode.lon,
    red: bestNode.red,
    tipo_nodo: bestNode.tipo_nodo,
    localidad: bestNode.localidad,
    distrito: bestNode.distrito,
  };
}

function filterByTerritorio(
  rows: ColegioMapaRow[],
  departamento?: string,
  provincia?: string,
  distrito?: string,
  centroPoblado?: string,
  detalleById?: DataIndex['detalleById']
): ColegioMapaRow[] {
  const national = isNationalScope(departamento);
  const normDpto = normalizeText(departamento);
  const normProv = normalizeText(provincia);
  const normDist = normalizeText(distrito);
  const normCp = normalizeText(centroPoblado);

  return rows.filter((row) => {
    if (!national && normalizeText(row.dpto) !== normDpto) return false;
    if (normProv && normalizeText(row.prov) !== normProv) return false;
    if (normDist && normalizeText(row.dist) !== normDist) return false;
    if (normCp && detalleById) {
      const cp = detalleById.get(row.id)?.centro_poblado;
      if (normalizeText(cp) !== normCp) return false;
    }
    return true;
  });
}

export function calcularBrechaTerrorial(
  index: DataIndex,
  departamento: string,
  provincia?: string,
  distrito?: string,
  centroPoblado?: string
): BrechaTerritorialResult {
  const filtered = filterByTerritorio(
    index.mapaRows,
    departamento,
    provincia,
    distrito,
    centroPoblado,
    index.detalleById
  );

  let conInternet = 0;
  let sinInternet = 0;
  let porConfirmar = 0;
  let alumnosTotal = 0;
  let alumnosSinInternet = 0;
  let alumnosPorConfirmar = 0;
  let sinElectricidad = 0;
  let electricidadSinDato = 0;
  let conFibraCercana = 0;

  const porOpcion = { A1: 0, A2: 0, B: 0, C: 0, SD: 0 };
  const porConfirmarPorOpSd = { A1: 0, A2: 0, B: 0, C: 0 };
  const districtMap = new Map<string, DistritoBrecha>();

  const ensureDistEntry = (row: ColegioMapaRow): DistritoBrecha => {
    const distKey = `${normalizeText(row.dpto)}|${normalizeText(row.prov)}|${normalizeText(row.dist)}`;
    let distEntry = districtMap.get(distKey);
    if (!distEntry) {
      distEntry = {
        departamento: row.dpto,
        provincia: row.prov,
        distrito: row.dist,
        colegios_sin_internet: 0,
        alumnos_sin_internet: 0,
        por_confirmar: 0,
        por_opcion: { A1: 0, A2: 0, B: 0, C: 0, SD: 0 },
        sin_electricidad: 0,
      };
      districtMap.set(distKey, distEntry);
    }
    return distEntry;
  };

  for (const row of filtered) {
    alumnosTotal += row.alumnos;

    if (row.op === 'OK') {
      conInternet += 1;
      continue;
    }

    if (row.op === 'SD') {
      porConfirmar += 1;
      alumnosPorConfirmar += row.alumnos;
      porOpcion.SD += 1;
      if (row.op_sd) {
        porConfirmarPorOpSd[row.op_sd] += 1;
      }
      const distEntry = ensureDistEntry(row);
      distEntry.por_confirmar += 1;
      distEntry.por_opcion.SD += 1;
      continue;
    }

    // Confirmed without internet: op in A1, A2, B, C
    sinInternet += 1;
    alumnosSinInternet += row.alumnos;
    porOpcion[row.op] += 1;

    if (row.luz === 0) sinElectricidad += 1;
    if (row.luz === 2) electricidadSinDato += 1;
    if (row.fibra === 1 || row.nodo5 === 1) conFibraCercana += 1;

    const distEntry = ensureDistEntry(row);
    distEntry.colegios_sin_internet += 1;
    distEntry.alumnos_sin_internet += row.alumnos;
    distEntry.por_opcion[row.op] += 1;
    if (row.luz === 0) {
      distEntry.sin_electricidad += 1;
    }
  }

  const top5 = Array.from(districtMap.values())
    .filter((d) => d.colegios_sin_internet > 0)
    .sort(
      (a, b) =>
        b.alumnos_sin_internet - a.alumnos_sin_internet ||
        b.colegios_sin_internet - a.colegios_sin_internet
    )
    .slice(0, 5);

  return {
    ambito: {
      departamento: isNationalScope(departamento) ? 'Todo el Perú' : departamento,
      provincia: provincia?.trim() || null,
      distrito: distrito?.trim() || null,
      centro_poblado: centroPoblado?.trim() || null,
    },
    total_colegios: filtered.length,
    con_internet: conInternet,
    sin_internet: sinInternet,
    por_confirmar: porConfirmar,
    alumnos_por_confirmar: alumnosPorConfirmar,
    por_confirmar_por_op_sd: porConfirmarPorOpSd,
    alumnos_total: alumnosTotal,
    alumnos_sin_internet: alumnosSinInternet,
    por_opcion: porOpcion,
    sin_electricidad: sinElectricidad,
    electricidad_sin_dato: electricidadSinDato,
    con_fibra_cercana: conFibraCercana,
    top_5_distritos: top5,
  };
}

export function diagnosticarUltimaMilla(
  index: DataIndex,
  departamento: string,
  provincia?: string,
  distrito?: string,
  opcion?: string,
  limite = 10,
  centroPoblado?: string
): DiagnosticoUltimaMillaResult {
  const safeLimit = Math.min(Math.max(Math.floor(Number(limite) || 10), 1), 50);
  const normOp = opcion ? opcion.trim().toUpperCase() : null;

  const filtered = filterByTerritorio(
    index.mapaRows,
    departamento,
    provincia,
    distrito,
    centroPoblado,
    index.detalleById
  ).filter((row) => {
    if (row.op === 'OK') return false;
    if (normOp === 'SD') {
      return row.op === 'SD';
    }
    // Exclude SD unless explicitly requested with opcion = "SD"
    if (row.op === 'SD') return false;
    if (normOp && normOp !== 'TODAS' && row.op !== normOp) return false;
    return true;
  });

  const sorted = filtered
    .slice()
    .sort((a, b) => b.alumnos - a.alumnos || a.id.localeCompare(b.id));

  const colegios: ColegioDiagnosticoItem[] = sorted.slice(0, safeLimit).map((row) => {
    const det = index.detalleById.get(row.id);
    return {
      id: row.id,
      nombre: det?.nombre?.trim() || `IE ${row.id}`,
      departamento: row.dpto,
      provincia: row.prov,
      distrito: row.dist,
      alumnos: row.alumnos,
      opcion: row.op,
      op_sd: row.op_sd,
      luz: row.luz,
      fibra: row.fibra,
      nodo5: row.nodo5,
      doc: row.doc,
    };
  });

  return {
    ambito: {
      departamento: isNationalScope(departamento) ? 'Todo el Perú' : departamento,
      provincia: provincia?.trim() || null,
      distrito: distrito?.trim() || null,
      centro_poblado: centroPoblado?.trim() || null,
    },
    opcion_filtrada: normOp && normOp !== 'TODAS' ? normOp : null,
    total_coincidencias: filtered.length,
    colegios,
  };
}

function getQueFaltaVerificarEnCampo(
  op: OpcionConectividad,
  opSd?: OpcionSinInternet | null
): string {
  switch (op) {
    case 'A1':
      return 'Medir señal 4G real dentro del colegio, capacidad de la celda y ubicación óptima del equipo.';
    case 'A2':
      return 'Medir señal 4G real dentro del colegio; por ser capacidad adicional de red, el desempeño puede ser variable.';
    case 'B':
      return 'Verificar línea de vista, perfil del terreno, zona de Fresnel, altura de antenas y suministro eléctrico.';
    case 'C':
      return 'Verificar disponibilidad de energía eléctrica en el colegio o necesidad de kit solar.';
    case 'OK':
      return 'Colegio registrado con servicio de internet activo; verificar continuidad si se requiere ampliación.';
    case 'SD':
    default: {
      if (opSd) {
        return `Paso 1: confirmar si el colegio tiene internet. Si no tiene, ${getQueFaltaVerificarEnCampo(opSd).toLowerCase()}`;
      }
      return 'Requiere verificación en campo: confirmar conectividad actual, cobertura móvil y suministro eléctrico.';
    }
  }
}

function resolveEnergiaTexto(luz: number, detalleEnergia: string | null | undefined): string {
  const norm = normalizeText(detalleEnergia);
  if (detalleEnergia && norm !== '' && norm !== 'sd' && norm !== 'sin dato') {
    return detalleEnergia.trim();
  }
  if (luz === 0) return 'No tiene electricidad';
  if (luz === 1) return 'Con suministro eléctrico';
  return 'requiere verificación en campo';
}

function resolveDocentesDatosTexto(doc: number, detalleDoc: string | null | undefined): string {
  const norm = normalizeText(detalleDoc);
  if (detalleDoc && norm !== '' && norm !== 'sd' && norm !== 'sin dato') {
    return detalleDoc.trim();
  }
  if (doc === 1) return 'Sí, docentes usan datos móviles dentro del colegio';
  if (doc === 0) return 'No reportado';
  return 'requiere verificación en campo';
}

function isMissingString(val: string | null | undefined): boolean {
  if (!val) return true;
  const norm = normalizeText(val);
  return norm === '' || norm === 'sd' || norm === 'nan' || norm === 'sin dato';
}

export function generarFichaIntervencion(index: DataIndex, id: string): FichaIntervencionData {
  const cleanId = String(id).trim();
  const row = index.mapaById.get(cleanId);
  const det = index.detalleById.get(cleanId);
  const fibraRow = index.fibraById.get(cleanId) ?? null;

  if (!row) {
    return {
      encontrado: false,
      id: cleanId,
      nombre: 'Colegio no encontrado',
      departamento: 'requiere verificación en campo',
      provincia: 'requiere verificación en campo',
      distrito: 'requiere verificación en campo',
      lat: null,
      lon: null,
      alumnos: 0,
      opcion: 'SD',
      opcion_etiqueta: OPCION_ETIQUETAS.SD,
      op_sd: null,
      op_sd_etiqueta: null,
      estado_internet: null,
      centro_poblado: 'requiere verificación en campo',
      cob_4g_garantizada_pct: null,
      cob_4g_total_pct: null,
      operadoras_4g: 'requiere verificación en campo',
      pueblo_4g_cercano: 'requiere verificación en campo',
      km_pueblo_4g: null,
      energia: 'requiere verificación en campo',
      luz_codigo: 2,
      fibra_cercana: false,
      nodo5: false,
      km_fibra: null,
      docentes_datos: 'requiere verificación en campo',
      doc_codigo: 2,
      cp_asignado_por_cercania: null,
      fibra_pronatel: null,
      nodo_cercano_coords: null,
      que_falta_verificar_en_campo: getQueFaltaVerificarEnCampo('SD'),
      nota_cobertura: NOTA_COBERTURA,
      fuente: FUENTE_OFICIAL,
    };
  }

  let cpCercaniaText: string | null = null;
  if (
    det?.cp_asignado_por_cercania !== null &&
    det?.cp_asignado_por_cercania !== undefined &&
    det.cp_asignado_por_cercania !== false &&
    String(det.cp_asignado_por_cercania).trim() !== '' &&
    String(det.cp_asignado_por_cercania).trim() !== '0' &&
    normalizeText(String(det.cp_asignado_por_cercania)) !== 'no' &&
    normalizeText(String(det.cp_asignado_por_cercania)) !== 'false'
  ) {
    cpCercaniaText =
      det.cp_asignado_por_cercania === true || String(det.cp_asignado_por_cercania) === '1'
        ? 'Sí (asignado por cercanía; verificar ubicación en campo)'
        : String(det.cp_asignado_por_cercania);
  }

  const nodoCercanoCoords = findNearestNodeCoords(
    index.nodos,
    row.lat,
    row.lon,
    fibraRow
  );

  return {
    encontrado: true,
    id: row.id,
    nombre: !isMissingString(det?.nombre) ? det!.nombre.trim() : `IE ${row.id}`,
    departamento: row.dpto,
    provincia: row.prov,
    distrito: row.dist,
    lat: row.lat,
    lon: row.lon,
    alumnos: row.alumnos,
    opcion: row.op,
    opcion_etiqueta: OPCION_ETIQUETAS[row.op] ?? OPCION_ETIQUETAS.SD,
    op_sd: row.op_sd,
    op_sd_etiqueta: row.op_sd ? OPCION_ETIQUETAS[row.op_sd] : null,
    estado_internet: det?.estado_internet ?? null,
    centro_poblado: !isMissingString(det?.centro_poblado)
      ? det!.centro_poblado!.trim()
      : 'requiere verificación en campo',
    cob_4g_garantizada_pct:
      det?.cob_4g_garantizada_pct !== null && det?.cob_4g_garantizada_pct !== undefined
        ? Number(det.cob_4g_garantizada_pct)
        : null,
    cob_4g_total_pct:
      det?.cob_4g_total_pct !== null && det?.cob_4g_total_pct !== undefined
        ? Number(det.cob_4g_total_pct)
        : null,
    operadoras_4g: !isMissingString(det?.operadoras_4g)
      ? det!.operadoras_4g!.trim()
      : 'Sin operadoras 4G declaradas (requiere verificación en campo)',
    pueblo_4g_cercano: !isMissingString(det?.pueblo_4g_cercano)
      ? det!.pueblo_4g_cercano!.trim()
      : 'requiere verificación en campo',
    km_pueblo_4g:
      det?.km_pueblo_4g !== null && det?.km_pueblo_4g !== undefined
        ? Number(det.km_pueblo_4g)
        : null,
    energia: resolveEnergiaTexto(row.luz, det?.energia),
    luz_codigo: row.luz,
    fibra_cercana: row.fibra === 1,
    nodo5: row.nodo5 === 1,
    km_fibra:
      det?.km_fibra !== null && det?.km_fibra !== undefined ? Number(det.km_fibra) : null,
    docentes_datos: resolveDocentesDatosTexto(row.doc, det?.docentes_datos),
    doc_codigo: row.doc,
    cp_asignado_por_cercania: cpCercaniaText,
    fibra_pronatel: fibraRow,
    nodo_cercano_coords: nodoCercanoCoords,
    que_falta_verificar_en_campo: getQueFaltaVerificarEnCampo(row.op, row.op_sd),
    nota_cobertura: NOTA_COBERTURA,
    fuente: FUENTE_OFICIAL,
  };
}

export function categorizarDistanciaNodo(km: number | null): string {
  if (km === null || !Number.isFinite(km)) {
    return 'Sin dato de distancia al nodo';
  }
  if (km <= 5) return 'Nodo a 5 km o menos';
  if (km <= 20) return 'Nodo entre 5 y 20 km';
  return 'Nodo a más de 20 km';
}

export function buscarConexionFibra(
  index: DataIndex,
  id: string
): BuscarConexionFibraResult {
  const cleanId = String(id).trim();
  const row = index.mapaById.get(cleanId);
  const det = index.detalleById.get(cleanId);
  const fibraRow = index.fibraById.get(cleanId) ?? null;

  if (!row) {
    return {
      encontrado: false,
      id: cleanId,
      nombre: 'Colegio no encontrado',
      departamento: 'requiere verificación en campo',
      provincia: 'requiere verificación en campo',
      distrito: 'requiere verificación en campo',
      opcion: 'SD',
      categoria_distancia: 'Sin dato de distancia al nodo',
      datos_fibra: null,
      nota: NOTA_PRONATEL,
      fuente: FUENTE_PRONATEL,
    };
  }

  return {
    encontrado: true,
    id: row.id,
    nombre: !isMissingString(det?.nombre) ? det!.nombre.trim() : `IE ${row.id}`,
    departamento: row.dpto,
    provincia: row.prov,
    distrito: row.dist,
    opcion: row.op,
    categoria_distancia: categorizarDistanciaNodo(fibraRow?.km_nodo_fibra ?? null),
    datos_fibra: fibraRow,
    nota: NOTA_PRONATEL,
    fuente: FUENTE_PRONATEL,
  };
}

export function colegiosCercaDeFibra(
  index: DataIndex,
  departamento: string,
  provincia?: string,
  distrito?: string,
  kmMax = 5,
  limite = 10
): ColegiosCercaDeFibraResult {
  const safeKmMax =
    Number.isFinite(Number(kmMax)) && Number(kmMax) > 0 ? Number(kmMax) : 5;
  const safeLimit = Math.min(Math.max(Math.floor(Number(limite) || 10), 1), 50);

  const sinInternetRows = filterByTerritorio(
    index.mapaRows,
    departamento,
    provincia,
    distrito
  ).filter((row) => isSinInternetOp(row.op));

  let conNodoHastaKmMax = 0;
  let conNodoDorsalHastaKmMax = 0;
  let conNodoRegionalHastaKmMax = 0;
  let alumnosConNodoHastaKmMax = 0;
  let entre5y20 = 0;
  let masDe20 = 0;
  let enProyectoOperativo = 0;

  const withinKmMax: ColegioFibraCercanaItem[] = [];
  const allWithDist: ColegioFibraCercanaItem[] = [];

  for (const row of sinInternetRows) {
    const fib = index.fibraById.get(row.id) ?? null;
    const km = fib?.km_nodo_fibra ?? null;
    const redUpper = fib?.nodo_red ? fib.nodo_red.trim().toUpperCase() : null;
    const estadoUpper = fib?.pronatel_estado
      ? fib.pronatel_estado.trim().toUpperCase()
      : null;

    if (estadoUpper === 'OPERATIVO') {
      enProyectoOperativo += 1;
    }

    if (km !== null) {
      if (km > 5 && km <= 20) entre5y20 += 1;
      if (km > 20) masDe20 += 1;

      const det = index.detalleById.get(row.id);
      const item: ColegioFibraCercanaItem = {
        id: row.id,
        nombre: !isMissingString(det?.nombre) ? det!.nombre.trim() : `IE ${row.id}`,
        departamento: row.dpto,
        provincia: row.prov,
        distrito: row.dist,
        alumnos: row.alumnos,
        opcion: row.op,
        nodo_red: fib?.nodo_red ?? null,
        nodo_tipo: fib?.nodo_tipo ?? null,
        nodo_lugar: fib?.nodo_lugar ?? null,
        km_nodo_fibra: km,
        pronatel_estado: fib?.pronatel_estado ?? null,
        pronatel_proyecto: fib?.pronatel_proyecto ?? null,
      };
      allWithDist.push(item);

      if (km <= safeKmMax) {
        conNodoHastaKmMax += 1;
        alumnosConNodoHastaKmMax += row.alumnos;
        if (redUpper === 'DORSAL') conNodoDorsalHastaKmMax += 1;
        if (redUpper === 'REGIONAL') conNodoRegionalHastaKmMax += 1;
        withinKmMax.push(item);
      }
    }
  }

  const listSource =
    withinKmMax.length > 0
      ? withinKmMax
          .slice()
          .sort(
            (a, b) =>
              b.alumnos - a.alumnos ||
              (a.km_nodo_fibra ?? Infinity) - (b.km_nodo_fibra ?? Infinity) ||
              a.id.localeCompare(b.id)
          )
      : allWithDist
          .slice()
          .sort(
            (a, b) =>
              (a.km_nodo_fibra ?? Infinity) - (b.km_nodo_fibra ?? Infinity) ||
              b.alumnos - a.alumnos
          );

  return {
    ambito: {
      departamento: isNationalScope(departamento) ? 'Todo el Perú' : departamento,
      provincia: provincia?.trim() || null,
      distrito: distrito?.trim() || null,
    },
    km_max: safeKmMax,
    colegios_sin_internet: sinInternetRows.length,
    con_nodo_hasta_km_max: conNodoHastaKmMax,
    con_nodo_dorsal_hasta_km_max: conNodoDorsalHastaKmMax,
    con_nodo_regional_hasta_km_max: conNodoRegionalHastaKmMax,
    alumnos_con_nodo_hasta_km_max: alumnosConNodoHastaKmMax,
    entre_5_y_20_km: entre5y20,
    mas_de_20_km: masDe20,
    en_proyecto_pronatel_operativo: enProyectoOperativo,
    colegios_mas_cercanos: listSource.slice(0, safeLimit),
    nota: NOTA_PRONATEL,
    fuente: FUENTE_PRONATEL,
  };
}

export function listarTerritorios(
  index: DataIndex,
  departamento?: string,
  provincia?: string,
  distrito?: string,
  centroPoblado?: string
): TerritoriosApiResponse {
  const national = isNationalScope(departamento);
  const inDept = filterByTerritorio(index.mapaRows, departamento);

  const provSet = new Set<string>();
  if (!national) {
    for (const row of inDept) {
      if (row.prov) provSet.add(row.prov);
    }
  }
  const provincias = Array.from(provSet).sort((a, b) =>
    a.localeCompare(b, 'es')
  );

  const inProv = provincia
    ? filterByTerritorio(index.mapaRows, departamento, provincia)
    : inDept;

  const distSet = new Set<string>();
  for (const row of inProv) {
    if (row.dist) distSet.add(row.dist);
  }
  const distritos = Array.from(distSet).sort((a, b) => a.localeCompare(b, 'es'));

  const inDist = distrito
    ? filterByTerritorio(index.mapaRows, departamento, provincia, distrito)
    : inProv;

  const cpSet = new Set<string>();
  const normCpTarget = normalizeText(centroPoblado);
  const matchedIds: string[] = [];

  for (const row of inDist) {
    const cp = index.detalleById.get(row.id)?.centro_poblado;
    if (!isMissingString(cp)) {
      const cleanCp = cp!.trim();
      cpSet.add(cleanCp);
      if (normCpTarget && normalizeText(cleanCp) === normCpTarget) {
        matchedIds.push(row.id);
      }
    }
  }

  const centrosPoblados = Array.from(cpSet).sort((a, b) =>
    a.localeCompare(b, 'es')
  );

  return {
    provincias,
    distritos,
    centrosPoblados,
    matchedIds: normCpTarget ? matchedIds : null,
  };
}

export function buscarColegios(
  index: DataIndex,
  query: string,
  departamento?: string,
  provincia?: string,
  distrito?: string,
  limite = 10
): SearchApiResponse {
  const trimmed = String(query ?? '').trim();
  const normQ = normalizeText(trimmed);
  if (!normQ) {
    return { query: trimmed, total: 0, resultados: [] };
  }

  const safeLimit = Math.min(Math.max(Math.floor(Number(limite) || 10), 1), 25);
  const tokens = normQ.split(' ').filter(Boolean);
  const candidates = filterByTerritorio(
    index.mapaRows,
    departamento,
    provincia,
    distrito
  );

  const scored: { score: number; item: SchoolSearchItem }[] = [];

  for (const row of candidates) {
    const det = index.detalleById.get(row.id);
    const rawNombre = !isMissingString(det?.nombre)
      ? det!.nombre.trim()
      : `IE ${row.id}`;
    const rawCp = !isMissingString(det?.centro_poblado)
      ? det!.centro_poblado!.trim()
      : null;

    const normId = normalizeText(row.id);
    const normNombre = normalizeText(rawNombre);
    const normCp = normalizeText(rawCp);
    const normDist = normalizeText(row.dist);

    let score = 0;
    if (normId === normQ) {
      score = 1000;
    } else if (normId.startsWith(normQ)) {
      score = 850;
    } else if (normNombre.startsWith(normQ)) {
      score = 700;
    } else if (normNombre.includes(normQ)) {
      score = 550;
    } else if (tokens.every((t) => normNombre.includes(t))) {
      score = 420;
    } else if (normCp && normCp.includes(normQ)) {
      score = 320;
    } else if (normCp && tokens.every((t) => normCp.includes(t))) {
      score = 260;
    } else if (normDist.includes(normQ) || tokens.every((t) => normDist.includes(t))) {
      score = 180;
    } else if (
      tokens.every(
        (t) =>
          normId.includes(t) ||
          normNombre.includes(t) ||
          normCp.includes(t) ||
          normDist.includes(t)
      )
    ) {
      score = 120;
    }

    if (score > 0) {
      scored.push({
        score,
        item: {
          id: row.id,
          nombre: rawNombre,
          centro_poblado: rawCp,
          departamento: row.dpto,
          provincia: row.prov,
          distrito: row.dist,
          alumnos: row.alumnos,
          opcion: row.op,
          lat: row.lat,
          lon: row.lon,
        },
      });
    }
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      b.item.alumnos - a.item.alumnos ||
      a.item.id.localeCompare(b.item.id)
  );

  return {
    query: trimmed,
    total: scored.length,
    resultados: scored.slice(0, safeLimit).map((s) => s.item),
  };
}
