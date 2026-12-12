import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buscarColegios,
  buscarConexionFibra,
  calcularBrechaTerrorial,
  colegiosCercaDeFibra,
  diagnosticarUltimaMilla,
  generarFichaIntervencion,
  listarTerritorios,
  normalizeText,
  type DataIndex,
} from './tools.ts';
import { parseCsvLine, parseJsonWithNaN } from './dataStore.ts';
import type {
  ColegioDetalleRow,
  ColegioFibraRow,
  ColegioMapaRow,
  PronatelNodoRow,
} from '../shared/types.ts';

test('parseJsonWithNaN converts bare NaN and Infinity tokens while keeping string values intact', () => {
  const sample = '{"filas":[["867459",NaN,-Infinity,"SD",101,"NaN_LABEL"]]}';
  const parsed = parseJsonWithNaN<{ filas: unknown[][] }>(sample);
  assert.equal(parsed.filas[0][0], '867459');
  assert.equal(parsed.filas[0][1], null);
  assert.equal(parsed.filas[0][2], null);
  assert.equal(parsed.filas[0][5], 'NaN_LABEL');
});

test('parseCsvLine preserves quoted fields containing commas', () => {
  const line =
    'REGIONAL,NOD-1,"Núcleo, agregación y distribución",HUANCAVELICA,ACOBAMBA,ACOBAMBA,Acobamba,090201,-12.84,-74.57';
  const fields = parseCsvLine(line);
  assert.equal(fields.length, 10);
  assert.equal(fields[2], 'Núcleo, agregación y distribución');
  assert.equal(fields[8], '-12.84');
});

function buildFixtureIndex(): DataIndex {
  const mapaRows: ColegioMapaRow[] = [
    {
      id: '1001',
      lat: -3.75,
      lon: -73.25,
      op: 'OK',
      alumnos: 500,
      dpto: 'LORETO',
      prov: 'MAYNAS',
      dist: 'IQUITOS',
      luz: 1,
      fibra: 1,
      doc: 1,
      op_sd: null,
      nodo5: 1,
    },
    {
      id: '1002',
      lat: -3.76,
      lon: -73.26,
      op: 'A1',
      alumnos: 400,
      dpto: 'LORETO',
      prov: 'MAYNAS',
      dist: 'IQUITOS',
      luz: 1,
      fibra: 1,
      doc: 1,
      op_sd: null,
      nodo5: 1,
    },
    {
      id: '1003',
      lat: -3.77,
      lon: -73.27,
      op: 'B',
      alumnos: 250,
      dpto: 'LORETO',
      prov: 'MAYNAS',
      dist: 'BELÉN',
      luz: 0,
      fibra: 0,
      doc: 0,
      op_sd: null,
      nodo5: 0,
    },
    {
      id: '1004',
      lat: -3.78,
      lon: -73.28,
      op: 'C',
      alumnos: 120,
      dpto: 'LORETO',
      prov: 'MAYNAS',
      dist: 'BELÉN',
      luz: 0,
      fibra: 0,
      doc: 0,
      op_sd: null,
      nodo5: 1,
    },
    {
      id: '1005',
      lat: -6.48,
      lon: -76.36,
      op: 'A2',
      alumnos: 300,
      dpto: 'SAN MARTÍN',
      prov: 'SAN MARTÍN',
      dist: 'TARAPOTO',
      luz: 2,
      fibra: 0,
      doc: 2,
      op_sd: null,
      nodo5: 0,
    },
    {
      id: '1006',
      lat: -3.79,
      lon: -73.29,
      op: 'SD',
      alumnos: 95,
      dpto: 'LORETO',
      prov: 'MAYNAS',
      dist: 'IQUITOS',
      luz: 1,
      fibra: 0,
      doc: 2,
      op_sd: 'A1',
      nodo5: 0,
    },
  ];

  const detalleRows: ColegioDetalleRow[] = [
    {
      id: '1002',
      nombre: 'IE 60050 Iquitos',
      centro_poblado: 'IQUITOS',
      cob_4g_garantizada_pct: 80,
      cob_4g_total_pct: 95,
      operadoras_4g: 'Movistar, Claro',
      pueblo_4g_cercano: 'IQUITOS',
      km_pueblo_4g: 0,
      energia: 'Red pública',
      km_fibra: 1.2,
      docentes_datos: 'Sí',
      cp_asignado_por_cercania: 0,
      estado_internet: 'Sin internet',
    },
    {
      id: '1003',
      nombre: 'IE 60123 Belén Rural',
      centro_poblado: 'BELÉN RURAL',
      cob_4g_garantizada_pct: 0,
      cob_4g_total_pct: 10,
      operadoras_4g: null,
      pueblo_4g_cercano: 'BELÉN',
      km_pueblo_4g: 6.5,
      energia: 'No tiene',
      km_fibra: null,
      docentes_datos: 'No',
      cp_asignado_por_cercania: 'Asignado por cercanía (1.4 km)',
      estado_internet: 'Sin internet',
    },
    {
      id: '1004',
      nombre: 'IE 60444 Belén Sur',
      centro_poblado: 'BELÉN SUR',
      cob_4g_garantizada_pct: 0,
      cob_4g_total_pct: 0,
      operadoras_4g: null,
      pueblo_4g_cercano: null,
      km_pueblo_4g: null,
      energia: 'No tiene',
      km_fibra: null,
      docentes_datos: 'No',
      cp_asignado_por_cercania: 0,
      estado_internet: 'Internet inactivo',
    },
    {
      id: '1005',
      nombre: 'IE 001 Tarapoto',
      centro_poblado: null,
      cob_4g_garantizada_pct: null,
      cob_4g_total_pct: null,
      operadoras_4g: null,
      pueblo_4g_cercano: null,
      km_pueblo_4g: null,
      energia: null,
      km_fibra: null,
      docentes_datos: null,
      cp_asignado_por_cercania: null,
      estado_internet: 'Sin internet',
    },
    {
      id: '1006',
      nombre: 'IE 60999 Sin Dato',
      centro_poblado: 'IQUITOS NORTE',
      cob_4g_garantizada_pct: 70,
      cob_4g_total_pct: 80,
      operadoras_4g: 'Claro',
      pueblo_4g_cercano: 'IQUITOS',
      km_pueblo_4g: 0.5,
      energia: 'Red pública',
      km_fibra: null,
      docentes_datos: null,
      cp_asignado_por_cercania: 0,
      estado_internet: 'Sin dato en el Censo 2026',
    },
  ];

  const fibraRows: ColegioFibraRow[] = [
    {
      id: '1002',
      nodo_red: 'DORSAL',
      nodo_tipo: 'Nodo Dorsal',
      nodo_lugar: 'Iquitos',
      km_nodo_fibra: 2.1,
      km_nodo_dorsal: 2.1,
      nodo_dorsal_lugar: 'Iquitos',
      pronatel_estado: 'OPERATIVO',
      pronatel_proyecto: 'Proyecto Regional Loreto',
    },
    {
      id: '1003',
      nodo_red: 'REGIONAL',
      nodo_tipo: 'Distribución',
      nodo_lugar: 'Belén',
      km_nodo_fibra: 12.4,
      km_nodo_dorsal: 28.5,
      nodo_dorsal_lugar: 'Iquitos',
      pronatel_estado: null,
      pronatel_proyecto: null,
    },
    {
      id: '1004',
      nodo_red: 'REGIONAL',
      nodo_tipo: 'Acceso',
      nodo_lugar: 'Belén Sur',
      km_nodo_fibra: 4.5,
      km_nodo_dorsal: 30.0,
      nodo_dorsal_lugar: 'Iquitos',
      pronatel_estado: 'NO OPERATIVO',
      pronatel_proyecto: 'Proyecto Regional Loreto',
    },
  ];

  const nodos: PronatelNodoRow[] = [
    {
      red: 'DORSAL',
      id_nodo: 'D-1',
      tipo_nodo: 'Nodo Dorsal',
      departamento: 'LORETO',
      provincia: 'MAYNAS',
      distrito: 'IQUITOS',
      localidad: 'Iquitos',
      ubigeo_distrito: '160101',
      lat: -3.745,
      lon: -73.255,
    },
    {
      red: 'REGIONAL',
      id_nodo: 'R-1',
      tipo_nodo: 'Acceso',
      departamento: 'LORETO',
      provincia: 'MAYNAS',
      distrito: 'BELÉN',
      localidad: 'Belén Sur',
      ubigeo_distrito: '160112',
      lat: -3.782,
      lon: -73.281,
    },
  ];

  const mapaById = new Map(mapaRows.map((r) => [r.id, r]));
  const detalleById = new Map(detalleRows.map((r) => [r.id, r]));
  const fibraById = new Map(fibraRows.map((r) => [r.id, r]));
  return {
    mapaRows,
    mapaById,
    detalleById,
    fibraById,
    nodos,
    departamentos: ['LORETO', 'SAN MARTÍN'],
  };
}

test('normalizeText strips accents, case, and extra spaces', () => {
  assert.equal(normalizeText('  San   Martín '), 'san martin');
  assert.equal(normalizeText('BELÉN'), 'belen');
});

test('calcularBrechaTerrorial excludes SD from sin_internet and counts por_confirmar separately', () => {
  const idx = buildFixtureIndex();
  const res = calcularBrechaTerrorial(idx, 'loreto', 'maynas');

  assert.equal(res.total_colegios, 5);
  assert.equal(res.con_internet, 1);
  assert.equal(res.sin_internet, 3); // A1 + B + C only (excludes SD)
  assert.equal(res.por_confirmar, 1);
  assert.equal(res.alumnos_por_confirmar, 95);
  assert.equal(res.por_confirmar_por_op_sd.A1, 1);
  assert.equal(res.alumnos_sin_internet, 770); // excludes SD 95 alumnos
  assert.equal(res.por_opcion.A1, 1);
  assert.equal(res.por_opcion.B, 1);
  assert.equal(res.por_opcion.C, 1);
  assert.equal(res.por_opcion.SD, 1);
  assert.equal(res.sin_electricidad, 2);
  assert.equal(res.con_fibra_cercana, 2); // 1002 (fibra=1,nodo5=1) + 1004 (nodo5=1)
  assert.equal(res.top_5_distritos[0].distrito, 'IQUITOS');
  assert.equal(res.top_5_distritos[0].alumnos_sin_internet, 400);
  assert.equal(res.top_5_distritos[1].distrito, 'BELÉN');
  assert.equal(res.top_5_distritos[1].alumnos_sin_internet, 370);
});

test('calcularBrechaTerrorial supports Todo el Perú national scope and distrito accent matching', () => {
  const idx = buildFixtureIndex();
  const nac = calcularBrechaTerrorial(idx, 'Todo el Perú');
  assert.equal(nac.total_colegios, 6);
  assert.equal(nac.sin_internet, 4);
  assert.equal(nac.por_confirmar, 1);

  const distRes = calcularBrechaTerrorial(idx, 'loreto', undefined, 'belen');
  assert.equal(distRes.total_colegios, 2);
  assert.equal(distRes.alumnos_sin_internet, 370);
});

test('diagnosticarUltimaMilla excludes SD unless opcion = SD is requested', () => {
  const idx = buildFixtureIndex();
  const allLoreto = diagnosticarUltimaMilla(idx, 'loreto');
  assert.equal(allLoreto.total_coincidencias, 3);
  assert.deepEqual(
    allLoreto.colegios.map((c) => c.id),
    ['1002', '1003', '1004']
  );

  const onlySD = diagnosticarUltimaMilla(idx, 'loreto', undefined, undefined, 'SD', 5);
  assert.equal(onlySD.total_coincidencias, 1);
  assert.equal(onlySD.colegios[0].id, '1006');
  assert.equal(onlySD.colegios[0].op_sd, 'A1');

  const onlyB = diagnosticarUltimaMilla(idx, 'loreto', undefined, undefined, 'B', 5);
  assert.equal(onlyB.total_coincidencias, 1);
  assert.equal(onlyB.colegios[0].nombre, 'IE 60123 Belén Rural');
});

test('generarFichaIntervencion includes SD metadata and PRONATEL data without altering opcion', () => {
  const idx = buildFixtureIndex();
  const fichaB = generarFichaIntervencion(idx, '1003');
  assert.equal(fichaB.encontrado, true);
  assert.equal(fichaB.opcion, 'B');
  assert.match(fichaB.que_falta_verificar_en_campo, /línea de vista/i);
  assert.equal(fichaB.cp_asignado_por_cercania, 'Asignado por cercanía (1.4 km)');
  assert.equal(fichaB.fibra_pronatel?.km_nodo_fibra, 12.4);

  const fichaC = generarFichaIntervencion(idx, '1004');
  assert.equal(fichaC.opcion, 'C');
  assert.equal(fichaC.fibra_pronatel?.km_nodo_fibra, 4.5);
  assert.ok(fichaC.nodo_cercano_coords !== null);

  const fichaSD = generarFichaIntervencion(idx, '1006');
  assert.equal(fichaSD.opcion, 'SD');
  assert.equal(fichaSD.op_sd, 'A1');
  assert.equal(fichaSD.estado_internet, 'Sin dato en el Censo 2026');
  assert.match(fichaSD.op_sd_etiqueta ?? '', /A1/);

  const fichaMissing = generarFichaIntervencion(idx, '1005');
  assert.equal(fichaMissing.encontrado, true);
  assert.equal(fichaMissing.centro_poblado, 'requiere verificación en campo');
  assert.equal(fichaMissing.energia, 'requiere verificación en campo');
  assert.equal(fichaMissing.docentes_datos, 'requiere verificación en campo');
});

test('buscarConexionFibra and colegiosCercaDeFibra compute deterministic PRONATEL stats', () => {
  const idx = buildFixtureIndex();

  const fib = buscarConexionFibra(idx, '1002');
  assert.equal(fib.encontrado, true);
  assert.equal(fib.datos_fibra?.nodo_red, 'DORSAL');
  assert.equal(fib.datos_fibra?.km_nodo_fibra, 2.1);
  assert.match(fib.categoria_distancia, /5 km/);

  const near = colegiosCercaDeFibra(idx, 'Loreto', undefined, undefined, 5, 10);
  assert.equal(near.colegios_sin_internet, 3);
  assert.equal(near.con_nodo_hasta_km_max, 2); // 1002 (2.1 km) and 1004 (4.5 km)
  assert.equal(near.con_nodo_dorsal_hasta_km_max, 1);
  assert.equal(near.con_nodo_regional_hasta_km_max, 1);
  assert.equal(near.entre_5_y_20_km, 1); // 1003 (12.4 km)
  assert.equal(near.en_proyecto_pronatel_operativo, 1); // 1002
  assert.deepEqual(
    near.colegios_mas_cercanos.map((c) => c.id),
    ['1002', '1004']
  );
});

test('listarTerritorios y filtro provincia/distrito/centroPoblado funcionan en cascada', () => {
  const idx = buildFixtureIndex();
  const terr = listarTerritorios(idx, 'Loreto', 'maynas', 'belen', 'belen rural');
  assert.deepEqual(terr.provincias, ['MAYNAS']);
  assert.deepEqual(terr.distritos, ['BELÉN', 'IQUITOS']);
  assert.deepEqual(terr.centrosPoblados, ['BELÉN RURAL', 'BELÉN SUR']);
  assert.deepEqual(terr.matchedIds, ['1003']);

  const nationalTerr = listarTerritorios(idx, 'Todo el Perú');
  assert.deepEqual(nationalTerr.provincias, []);
  assert.deepEqual(nationalTerr.distritos, ['BELÉN', 'IQUITOS', 'TARAPOTO']);

  const brechaCp = calcularBrechaTerrorial(idx, 'Loreto', 'maynas', 'BELÉN', 'belen rural');
  assert.equal(brechaCp.total_colegios, 1);
  assert.equal(brechaCp.alumnos_sin_internet, 250);
});

test('buscarColegios prioriza código exacto, luego nombre y luego centro poblado o distrito', () => {
  const idx = buildFixtureIndex();

  const byId = buscarColegios(idx, '1003', 'Todo el Perú');
  assert.equal(byId.resultados[0].id, '1003');

  const byName = buscarColegios(idx, '60050', 'Loreto', 'MAYNAS');
  assert.equal(byName.resultados[0].id, '1002');
  assert.equal(byName.resultados[0].nombre, 'IE 60050 Iquitos');

  const byCp = buscarColegios(idx, 'belen rural', 'Loreto', 'MAYNAS', 'BELÉN');
  assert.equal(byCp.resultados[0].id, '1003');
});

import { formatArcGisAddress, formatNominatimAddress } from './reverseGeocode.ts';

test('reverseGeocode formatters extract street references and return null when rural/unmapped', () => {
  const urban = formatNominatimAddress({
    address: {
      road: 'Jirón Echenique',
      house_number: '412',
      city: 'Iquitos',
      county: 'Maynas',
      state: 'Loreto',
    },
  });
  assert.equal(urban, 'Jirón Echenique 412, Iquitos, Maynas, Loreto');

  const ruralNoRoad = formatNominatimAddress({
    address: {
      village: 'Santa Clotilde',
      county: 'Maynas',
      state: 'Loreto',
    },
  });
  assert.equal(ruralNoRoad, null);

  const arcgis = formatArcGisAddress({
    address: {
      Address: 'Av. La Marina 1200',
      City: 'Iquitos',
      Subregion: 'Maynas',
      Region: 'Loreto',
    },
  });
  assert.equal(arcgis, 'Av. La Marina 1200, Iquitos, Maynas, Loreto');
});

