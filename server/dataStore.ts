import fs from 'fs';
import path from 'path';
import type {
  ColegioDetalleRow,
  ColegioFibraRow,
  ColegioMapaRow,
  OpcionConectividad,
  OpcionSinInternet,
  PronatelNodoRow,
  PronatelRed,
  RawTableJson,
} from '../shared/types.ts';
import type { DataIndex } from './tools.ts';

/**
 * Safely parses JSON files exported by Python/pandas that may contain bare
 * NaN, Infinity, or -Infinity tokens outside string literals.
 */
export function parseJsonWithNaN<T = unknown>(raw: string): T {
  let out = '';
  let inString = false;
  let escaped = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }

    const prev = i > 0 ? raw[i - 1] : '';
    const isWordBoundaryBefore = !/[a-zA-Z0-9_]/.test(prev);

    if (isWordBoundaryBefore) {
      if (
        raw.startsWith('NaN', i) &&
        !/[a-zA-Z0-9_]/.test(raw[i + 3] ?? '')
      ) {
        out += 'null';
        i += 2;
        continue;
      }
      if (
        raw.startsWith('-Infinity', i) &&
        !/[a-zA-Z0-9_]/.test(raw[i + 9] ?? '')
      ) {
        out += 'null';
        i += 8;
        continue;
      }
      if (
        raw.startsWith('Infinity', i) &&
        !/[a-zA-Z0-9_]/.test(raw[i + 8] ?? '')
      ) {
        out += 'null';
        i += 7;
        continue;
      }
    }

    out += ch;
  }

  return JSON.parse(out) as T;
}

/**
 * RFC-4180 compliant CSV row parser supporting quoted fields containing commas.
 */
export function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

function findDataFile(baseName: string, extension: '.json' | '.csv'): string | null {
  const cwd = process.cwd();
  const candidates = [
    path.join(cwd, 'data', `${baseName}${extension}`),
    path.join(cwd, `${baseName}${extension}`),
    path.join(cwd, 'public', 'data', `${baseName}${extension}`),
    path.join(cwd, 'public', `${baseName}${extension}`),
    path.join(cwd, 'public', 'assets', 'aistudio', `${baseName}${extension}`),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  // Check public/assets/aistudio (and dist/assets/aistudio in Cloud Run builds) for AI Studio
  // hashed attachment filenames, preferring highest __N__ version first, then newest mtimeMs
  const attachmentDirs = [
    path.join(cwd, 'public', 'assets', 'aistudio'),
    path.join(cwd, 'dist', 'assets', 'aistudio'),
  ];
  const versionRegex = /__(\d+)__/;

  for (const dir of attachmentDirs) {
    if (!fs.existsSync(dir)) continue;
    const matches = fs
      .readdirSync(dir)
      .filter(
        (f) => f.startsWith(baseName) && f.toLowerCase().endsWith(extension)
      )
      .map((f) => {
        const full = path.join(dir, f);
        const verMatch = f.match(versionRegex);
        const version = verMatch ? Number(verMatch[1]) : 0;
        return { full, version, mtimeMs: fs.statSync(full).mtimeMs };
      })
      .sort((a, b) => b.version - a.version || b.mtimeMs - a.mtimeMs);

    if (matches.length > 0) {
      return matches[0].full;
    }
  }

  if (extension === '.json') {
    const samplePath = path.join(cwd, 'data', `${baseName}.sample.json`);
    if (fs.existsSync(samplePath)) {
      return samplePath;
    }
  }

  return null;
}

function normalizeOp(raw: unknown): OpcionConectividad {
  const val = String(raw ?? '').trim().toUpperCase();
  if (
    val === 'OK' ||
    val === 'A1' ||
    val === 'A2' ||
    val === 'B' ||
    val === 'C' ||
    val === 'SD'
  ) {
    return val;
  }
  return 'SD';
}

function normalizeOpSd(raw: unknown): OpcionSinInternet | null {
  const val = String(raw ?? '').trim().toUpperCase();
  if (val === 'A1' || val === 'A2' || val === 'B' || val === 'C') {
    return val;
  }
  return null;
}

function toNumOrNull(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function toStrOrNull(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const str = String(val).trim();
  return str === '' ? null : str;
}

export function loadPronatelNodosFromCsv(csvText: string): PronatelNodoRow[] {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '');
  if (lines.length < 2) return [];

  const header = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idx = {
    red: header.indexOf('red'),
    id_nodo: header.indexOf('id_nodo'),
    tipo_nodo: header.indexOf('tipo_nodo'),
    departamento: header.indexOf('departamento'),
    provincia: header.indexOf('provincia'),
    distrito: header.indexOf('distrito'),
    localidad: header.indexOf('localidad'),
    ubigeo_distrito: header.indexOf('ubigeo_distrito'),
    lat: header.indexOf('lat'),
    lon: header.indexOf('lon'),
  };

  const nodos: PronatelNodoRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const lat = toNumOrNull(cols[idx.lat]);
    const lon = toNumOrNull(cols[idx.lon]);
    if (lat === null || lon === null) continue;

    const rawRed = String(cols[idx.red] ?? '').trim().toUpperCase();
    const red: PronatelRed = rawRed === 'DORSAL' ? 'DORSAL' : 'REGIONAL';

    nodos.push({
      red,
      id_nodo: String(cols[idx.id_nodo] ?? '').trim(),
      tipo_nodo: String(cols[idx.tipo_nodo] ?? '').trim(),
      departamento: String(cols[idx.departamento] ?? '').trim(),
      provincia: String(cols[idx.provincia] ?? '').trim(),
      distrito: String(cols[idx.distrito] ?? '').trim(),
      localidad: String(cols[idx.localidad] ?? '').trim(),
      ubigeo_distrito: String(cols[idx.ubigeo_distrito] ?? '').trim(),
      lat,
      lon,
    });
  }

  return nodos;
}

export interface LoadedStore {
  index: DataIndex;
  isSampleData: boolean;
  mapaSourcePath: string;
  detalleSourcePath: string;
  fibraSourcePath: string | null;
  nodosSourcePath: string | null;
}

export function loadDataStore(): LoadedStore {
  const mapaPath = findDataFile('colegios_mapa', '.json');
  const detallePath = findDataFile('colegios_detalle', '.json');
  const fibraPath = findDataFile('colegios_fibra', '.json');
  const nodosPath = findDataFile('pronatel_nodos_fibra_dorsal_regional', '.csv');

  if (!mapaPath || !detallePath) {
    throw new Error(
      'No se encontraron los archivos colegios_mapa.json ni colegios_detalle.json.'
    );
  }

  const isSampleData =
    mapaPath.endsWith('.sample.json') || detallePath.endsWith('.sample.json');

  const rawMapa = parseJsonWithNaN<RawTableJson>(
    fs.readFileSync(mapaPath, 'utf-8')
  );
  const rawDetalle = parseJsonWithNaN<RawTableJson>(
    fs.readFileSync(detallePath, 'utf-8')
  );

  const mapaCols = rawMapa.columnas;
  const idxM = {
    id: mapaCols.indexOf('id'),
    lat: mapaCols.indexOf('lat'),
    lon: mapaCols.indexOf('lon'),
    op: mapaCols.indexOf('op'),
    alumnos: mapaCols.indexOf('alumnos'),
    dpto: mapaCols.indexOf('dpto'),
    prov: mapaCols.indexOf('prov'),
    dist: mapaCols.indexOf('dist'),
    luz: mapaCols.indexOf('luz'),
    fibra: mapaCols.indexOf('fibra'),
    doc: mapaCols.indexOf('doc'),
    op_sd: mapaCols.indexOf('op_sd'),
    nodo5: mapaCols.indexOf('nodo5'),
  };

  const mapaRows: ColegioMapaRow[] = [];
  const mapaById = new Map<string, ColegioMapaRow>();
  const dptoSet = new Set<string>();

  for (const row of rawMapa.filas) {
    const id = String(row[idxM.id] ?? '').trim();
    if (!id) continue;

    const latRaw = toNumOrNull(row[idxM.lat]);
    const lonRaw = toNumOrNull(row[idxM.lon]);

    const dpto = String(row[idxM.dpto] ?? '').trim();
    const prov = String(row[idxM.prov] ?? '').trim();
    const dist = String(row[idxM.dist] ?? '').trim();
    if (dpto) dptoSet.add(dpto);

    const op = normalizeOp(row[idxM.op]);
    const parsed: ColegioMapaRow = {
      id,
      lat: latRaw,
      lon: lonRaw,
      op,
      alumnos: Math.max(0, Number(row[idxM.alumnos]) || 0),
      dpto,
      prov,
      dist,
      luz: Number.isFinite(Number(row[idxM.luz])) ? Number(row[idxM.luz]) : 2,
      fibra: Number(row[idxM.fibra]) === 1 ? 1 : 0,
      doc: Number.isFinite(Number(row[idxM.doc])) ? Number(row[idxM.doc]) : 2,
      op_sd:
        op === 'SD' && idxM.op_sd >= 0 ? normalizeOpSd(row[idxM.op_sd]) : null,
      nodo5: idxM.nodo5 >= 0 && Number(row[idxM.nodo5]) === 1 ? 1 : 0,
    };

    mapaRows.push(parsed);
    mapaById.set(id, parsed);
  }

  const detCols = rawDetalle.columnas;
  const idxD = {
    id: detCols.indexOf('id'),
    nombre: detCols.indexOf('nombre'),
    centro_poblado: detCols.indexOf('centro_poblado'),
    cob_4g_garantizada_pct: detCols.indexOf('cob_4g_garantizada_pct'),
    cob_4g_total_pct: detCols.indexOf('cob_4g_total_pct'),
    operadoras_4g: detCols.indexOf('operadoras_4g'),
    pueblo_4g_cercano: detCols.indexOf('pueblo_4g_cercano'),
    km_pueblo_4g: detCols.indexOf('km_pueblo_4g'),
    energia: detCols.indexOf('energia'),
    km_fibra: detCols.indexOf('km_fibra'),
    docentes_datos: detCols.indexOf('docentes_datos'),
    cp_asignado_por_cercania: detCols.indexOf('cp_asignado_por_cercania'),
    estado_internet: detCols.indexOf('estado_internet'),
  };

  const detalleById = new Map<string, ColegioDetalleRow>();
  for (const row of rawDetalle.filas) {
    const id = String(row[idxD.id] ?? '').trim();
    if (!id) continue;

    detalleById.set(id, {
      id,
      nombre: String(row[idxD.nombre] ?? `IE ${id}`).trim(),
      centro_poblado: toStrOrNull(row[idxD.centro_poblado]),
      cob_4g_garantizada_pct: toNumOrNull(row[idxD.cob_4g_garantizada_pct]),
      cob_4g_total_pct: toNumOrNull(row[idxD.cob_4g_total_pct]),
      operadoras_4g: toStrOrNull(row[idxD.operadoras_4g]),
      pueblo_4g_cercano: toStrOrNull(row[idxD.pueblo_4g_cercano]),
      km_pueblo_4g: toNumOrNull(row[idxD.km_pueblo_4g]),
      energia: toStrOrNull(row[idxD.energia]),
      km_fibra: toNumOrNull(row[idxD.km_fibra]),
      docentes_datos: toStrOrNull(row[idxD.docentes_datos]),
      cp_asignado_por_cercania:
        idxD.cp_asignado_por_cercania >= 0
          ? (row[idxD.cp_asignado_por_cercania] as
              | string
              | number
              | boolean
              | null)
          : null,
      estado_internet:
        idxD.estado_internet >= 0
          ? toStrOrNull(row[idxD.estado_internet])
          : null,
    });
  }

  const fibraById = new Map<string, ColegioFibraRow>();
  if (fibraPath) {
    const rawFibra = parseJsonWithNaN<RawTableJson>(
      fs.readFileSync(fibraPath, 'utf-8')
    );
    const fCols = rawFibra.columnas;
    const idxF = {
      id: fCols.indexOf('id'),
      nodo_red: fCols.indexOf('nodo_red'),
      nodo_tipo: fCols.indexOf('nodo_tipo'),
      nodo_lugar: fCols.indexOf('nodo_lugar'),
      km_nodo_fibra: fCols.indexOf('km_nodo_fibra'),
      km_nodo_dorsal: fCols.indexOf('km_nodo_dorsal'),
      nodo_dorsal_lugar: fCols.indexOf('nodo_dorsal_lugar'),
      pronatel_estado: fCols.indexOf('pronatel_estado'),
      pronatel_proyecto: fCols.indexOf('pronatel_proyecto'),
    };

    for (const row of rawFibra.filas) {
      const id = String(row[idxF.id] ?? '').trim();
      if (!id) continue;

      fibraById.set(id, {
        id,
        nodo_red: toStrOrNull(row[idxF.nodo_red]),
        nodo_tipo: toStrOrNull(row[idxF.nodo_tipo]),
        nodo_lugar: toStrOrNull(row[idxF.nodo_lugar]),
        km_nodo_fibra: toNumOrNull(row[idxF.km_nodo_fibra]),
        km_nodo_dorsal: toNumOrNull(row[idxF.km_nodo_dorsal]),
        nodo_dorsal_lugar: toStrOrNull(row[idxF.nodo_dorsal_lugar]),
        pronatel_estado: toStrOrNull(row[idxF.pronatel_estado]),
        pronatel_proyecto: toStrOrNull(row[idxF.pronatel_proyecto]),
      });
    }
  }

  const nodos: PronatelNodoRow[] = nodosPath
    ? loadPronatelNodosFromCsv(fs.readFileSync(nodosPath, 'utf-8'))
    : [];

  const departamentos = Array.from(dptoSet).sort((a, b) =>
    a.localeCompare(b, 'es')
  );

  return {
    index: {
      mapaRows,
      detalleById,
      mapaById,
      fibraById,
      nodos,
      departamentos,
    },
    isSampleData,
    mapaSourcePath: mapaPath,
    detalleSourcePath: detallePath,
    fibraSourcePath: fibraPath,
    nodosSourcePath: nodosPath,
  };
}
