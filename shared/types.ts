export type OpcionConectividad = 'OK' | 'A1' | 'A2' | 'B' | 'C' | 'SD';
export type OpcionSinInternet = 'A1' | 'A2' | 'B' | 'C';
export type PronatelRed = 'DORSAL' | 'REGIONAL';

export interface ColegioMapaRow {
  id: string;
  lat: number | null;
  lon: number | null;
  op: OpcionConectividad;
  alumnos: number;
  dpto: string;
  prov: string;
  dist: string;
  luz: number; // 0 = sin electricidad, 1 = con electricidad, 2 = sin dato
  fibra: number; // 1 = fibra cercana (<= 3 km de colegio vecino), 0 = no
  doc: number; // 1 = docentes usan datos móviles, 0 = no, 2 = sin dato
  op_sd: OpcionSinInternet | null; // opción que correspondería si op === 'SD'
  nodo5: number; // 1 = nodo de fibra del Estado (PRONATEL) a <= 5 km, 0 = no
}

export interface ColegioDetalleRow {
  id: string;
  nombre: string;
  centro_poblado: string | null;
  cob_4g_garantizada_pct: number | null;
  cob_4g_total_pct: number | null;
  operadoras_4g: string | null;
  pueblo_4g_cercano: string | null;
  km_pueblo_4g: number | null;
  energia: string | null;
  km_fibra: number | null;
  docentes_datos: string | null;
  cp_asignado_por_cercania: string | number | boolean | null;
  estado_internet: string | null;
}

export interface ColegioFibraRow {
  id: string;
  nodo_red: PronatelRed | string | null;
  nodo_tipo: string | null;
  nodo_lugar: string | null;
  km_nodo_fibra: number | null;
  km_nodo_dorsal: number | null;
  nodo_dorsal_lugar: string | null;
  pronatel_estado: string | null; // 'OPERATIVO' | 'NO OPERATIVO' | null
  pronatel_proyecto: string | null;
}

export interface PronatelNodoRow {
  red: PronatelRed;
  id_nodo: string;
  tipo_nodo: string;
  departamento: string;
  provincia: string;
  distrito: string;
  localidad: string;
  ubigeo_distrito: string;
  lat: number;
  lon: number;
}

/** [lat, lon, red, tipo_nodo, localidad, distrito] */
export type CompactNodoTuple = [
  number,
  number,
  PronatelRed,
  string,
  string,
  string,
];

export interface RawTableJson {
  columnas: string[];
  fuente?: string;
  filas: unknown[][];
}

export interface DistritoBrecha {
  departamento: string;
  provincia: string;
  distrito: string;
  colegios_sin_internet: number;
  alumnos_sin_internet: number;
  por_confirmar: number;
  por_opcion: {
    A1: number;
    A2: number;
    B: number;
    C: number;
    SD: number;
  };
  sin_electricidad: number;
}

export interface BrechaTerritorialResult {
  ambito: {
    departamento: string;
    provincia: string | null;
    distrito: string | null;
    centro_poblado?: string | null;
  };
  total_colegios: number;
  con_internet: number;
  /** Solo op en A1, A2, B, C (excluye SD) */
  sin_internet: number;
  /** Colegios SD ("Por confirmar (internet sin dato)") */
  por_confirmar: number;
  alumnos_por_confirmar: number;
  por_confirmar_por_op_sd: {
    A1: number;
    A2: number;
    B: number;
    C: number;
  };
  alumnos_total: number;
  /** Alumnos de colegios sin internet (A1, A2, B, C; excluye SD) */
  alumnos_sin_internet: number;
  por_opcion: {
    A1: number;
    A2: number;
    B: number;
    C: number;
    SD: number;
  };
  sin_electricidad: number;
  electricidad_sin_dato: number;
  /** Colegios sin internet con fibra = 1 o nodo5 = 1 */
  con_fibra_cercana: number;
  top_5_distritos: DistritoBrecha[];
}

export interface ColegioDiagnosticoItem {
  id: string;
  nombre: string;
  departamento: string;
  provincia: string;
  distrito: string;
  alumnos: number;
  opcion: OpcionConectividad;
  op_sd?: OpcionSinInternet | null;
  luz: number;
  fibra: number;
  nodo5: number;
  doc: number;
}

export interface DiagnosticoUltimaMillaResult {
  ambito: {
    departamento: string;
    provincia: string | null;
    distrito: string | null;
    centro_poblado?: string | null;
  };
  opcion_filtrada: string | null;
  total_coincidencias: number;
  colegios: ColegioDiagnosticoItem[];
}

export interface NodoCercanoCoords {
  lat: number;
  lon: number;
  red: PronatelRed;
  tipo_nodo: string;
  localidad: string;
  distrito: string;
}

export interface FichaIntervencionData {
  encontrado: boolean;
  id: string;
  nombre: string;
  departamento: string;
  provincia: string;
  distrito: string;
  lat: number | null;
  lon: number | null;
  alumnos: number;
  opcion: OpcionConectividad;
  opcion_etiqueta: string;
  op_sd: OpcionSinInternet | null;
  op_sd_etiqueta: string | null;
  estado_internet: string | null;
  centro_poblado: string;
  cob_4g_garantizada_pct: number | null;
  cob_4g_total_pct: number | null;
  operadoras_4g: string;
  pueblo_4g_cercano: string;
  km_pueblo_4g: number | null;
  energia: string;
  luz_codigo: number;
  fibra_cercana: boolean;
  nodo5: boolean;
  km_fibra: number | null;
  docentes_datos: string;
  doc_codigo: number;
  cp_asignado_por_cercania: string | null;
  fibra_pronatel: ColegioFibraRow | null;
  nodo_cercano_coords: NodoCercanoCoords | null;
  que_falta_verificar_en_campo: string;
  nota_cobertura: string;
  fuente: string;
}

export interface FichaApiResponse extends FichaIntervencionData {
  resumen_gemma: string | null;
  gemma_disponible: boolean;
  direccion_mapa: string | null;
  direccion_fuente: string | null;
}

export interface BuscarConexionFibraResult {
  encontrado: boolean;
  id: string;
  nombre: string;
  departamento: string;
  provincia: string;
  distrito: string;
  opcion: OpcionConectividad;
  categoria_distancia: string;
  datos_fibra: ColegioFibraRow | null;
  nota: string;
  fuente: string;
}

export interface ColegioFibraCercanaItem {
  id: string;
  nombre: string;
  departamento: string;
  provincia: string;
  distrito: string;
  alumnos: number;
  opcion: OpcionConectividad;
  nodo_red: string | null;
  nodo_tipo: string | null;
  nodo_lugar: string | null;
  km_nodo_fibra: number | null;
  pronatel_estado: string | null;
  pronatel_proyecto: string | null;
}

export interface ColegiosCercaDeFibraResult {
  ambito: {
    departamento: string;
    provincia: string | null;
    distrito: string | null;
  };
  km_max: number;
  colegios_sin_internet: number;
  con_nodo_hasta_km_max: number;
  con_nodo_dorsal_hasta_km_max: number;
  con_nodo_regional_hasta_km_max: number;
  alumnos_con_nodo_hasta_km_max: number;
  entre_5_y_20_km: number;
  mas_de_20_km: number;
  en_proyecto_pronatel_operativo: number;
  colegios_mas_cercanos: ColegioFibraCercanaItem[];
  nota: string;
  fuente: string;
}

export interface ToolCallTrace {
  name: string;
  args: Record<string, unknown>;
}

export interface ChatApiResponse {
  reply: string;
  toolsUsed: ToolCallTrace[];
}

export type CompactMapaTuple = [number, number, OpcionConectividad, string];

/** [dptoIdx, luz, fibra, alumnos, distIdx, provIdx, nodo5, opSdIdx] (opSdIdx: 0=none, 1=A1, 2=A2, 3=B, 4=C) */
export type CompactMapaMeta = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export interface MapaApiResponse {
  departamentos: string[];
  provincias: string[];
  distritos: string[];
  puntos: CompactMapaTuple[];
  meta: CompactMapaMeta[];
}

export interface TerritoriosApiResponse {
  provincias: string[];
  distritos: string[];
  centrosPoblados: string[];
  matchedIds: string[] | null;
}

export interface SchoolSearchItem {
  id: string;
  nombre: string;
  centro_poblado: string | null;
  departamento: string;
  provincia: string;
  distrito: string;
  alumnos: number;
  opcion: OpcionConectividad;
  lat: number | null;
  lon: number | null;
}

export interface SearchApiResponse {
  query: string;
  total: number;
  resultados: SchoolSearchItem[];
}
