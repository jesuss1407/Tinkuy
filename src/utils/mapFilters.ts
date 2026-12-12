import type {
  CompactMapaMeta,
  CompactMapaTuple,
  OpcionConectividad,
} from '../../shared/types.ts';

export interface MapFilterState {
  departamento: string; // 'Todo el Perú' or department name
  provincia: string; // '' = Todas las provincias
  distrito: string; // '' = Todos los distritos
  centroPoblado: string; // '' = Todos los centros poblados
  opcionesActivas: Record<OpcionConectividad, boolean>;
  soloSinElectricidad: boolean;
  soloFibraCercana: boolean;
}

export type LegendCounts = Record<OpcionConectividad, number>;

export interface FilteredMapResult {
  visibleIndices: number[];
  counts: LegendCounts;
  bounds: [[number, number], [number, number]] | null;
}

export const ALL_OPTIONS: OpcionConectividad[] = ['A1', 'A2', 'B', 'C', 'SD', 'OK'];

export function createDefaultFilterState(departamento = 'Todo el Perú'): MapFilterState {
  return {
    departamento,
    provincia: '',
    distrito: '',
    centroPoblado: '',
    opcionesActivas: {
      OK: true,
      A1: true,
      A2: true,
      B: true,
      C: true,
      SD: true,
    },
    soloSinElectricidad: false,
    soloFibraCercana: false,
  };
}

function normText(val: string): string {
  return val
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filterMapPoints(
  departamentos: string[],
  provincias: string[],
  distritos: string[],
  puntos: CompactMapaTuple[],
  meta: CompactMapaMeta[],
  filters: MapFilterState,
  centroPobladoIds?: Set<string> | null
): FilteredMapResult {
  const isAll =
    normText(filters.departamento) === '' ||
    normText(filters.departamento) === 'todo el peru';

  let targetDptoIdx = -1;
  if (!isAll) {
    const targetNorm = normText(filters.departamento);
    targetDptoIdx = departamentos.findIndex((d) => normText(d) === targetNorm);
  }

  let targetProvIdx = -1;
  const hasProvFilter = normText(filters.provincia) !== '';
  if (hasProvFilter) {
    const targetProvNorm = normText(filters.provincia);
    targetProvIdx = provincias.findIndex((p) => normText(p) === targetProvNorm);
  }

  let targetDistIdx = -1;
  const hasDistFilter = normText(filters.distrito) !== '';
  if (hasDistFilter) {
    const targetDistNorm = normText(filters.distrito);
    targetDistIdx = distritos.findIndex((d) => normText(d) === targetDistNorm);
  }

  const hasCpFilter = normText(filters.centroPoblado) !== '' && centroPobladoIds !== undefined;

  const counts: LegendCounts = {
    OK: 0,
    A1: 0,
    A2: 0,
    B: 0,
    C: 0,
    SD: 0,
  };

  const visibleIndices: number[] = [];
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLon = Infinity;
  let maxLon = -Infinity;

  for (let i = 0; i < puntos.length; i++) {
    const [lat, lon, op, id] = puntos[i];
    const [dptoIdx, luz, fibra, , distIdx, provIdx, nodo5] = meta[i];

    if (!isAll && dptoIdx !== targetDptoIdx) continue;
    if (hasProvFilter && provIdx !== targetProvIdx) continue;
    if (hasDistFilter && distIdx !== targetDistIdx) continue;
    if (hasCpFilter && (!centroPobladoIds || !centroPobladoIds.has(id))) continue;
    if (filters.soloSinElectricidad && luz !== 0) continue;
    if (filters.soloFibraCercana && fibra !== 1 && nodo5 !== 1) continue;

    // Count matches before option toggle so legend shows region/attribute totals
    counts[op] = (counts[op] ?? 0) + 1;

    if (!filters.opcionesActivas[op]) continue;

    visibleIndices.push(i);
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
  }

  const bounds: [[number, number], [number, number]] | null =
    visibleIndices.length > 0
      ? [
          [minLat, minLon],
          [maxLat, maxLon],
        ]
      : null;

  return { visibleIndices, counts, bounds };
}

export function formatNumberEs(value: number): string {
  return new Intl.NumberFormat('es-PE').format(value);
}
