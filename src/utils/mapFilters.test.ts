import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultFilterState, filterMapPoints } from './mapFilters.ts';
import type { CompactMapaMeta, CompactMapaTuple } from '../../shared/types.ts';

test('filterMapPoints filters by department, province, district, centro poblado, electricity, combined fiber/nodo5, and option toggles', () => {
  const departamentos = ['HUANCAVELICA', 'LORETO'];
  const provincias = ['ALTO AMAZONAS', 'HUANCAVELICA', 'MAYNAS'];
  const distritos = ['ACORIA', 'BELÉN', 'IQUITOS', 'YURIMAGUAS'];
  const puntos: CompactMapaTuple[] = [
    [-3.75, -73.25, 'A1', '1'],
    [-3.76, -73.26, 'B', '2'],
    [-3.77, -73.27, 'OK', '3'],
    [-12.78, -74.97, 'A1', '4'],
    [-5.89, -76.11, 'A2', '5'],
    [-3.79, -73.29, 'SD', '6'],
  ];
  // [dptoIdx, luz, fibra, alumnos, distIdx, provIdx, nodo5, opSdIdx]
  const meta: CompactMapaMeta[] = [
    [1, 1, 1, 400, 2, 2, 0, 0], // Loreto, Maynas, Iquitos, luz=1, fibra=1, nodo5=0
    [1, 0, 0, 200, 1, 2, 0, 0], // Loreto, Maynas, Belén, luz=0, fibra=0, nodo5=0
    [1, 1, 1, 500, 2, 2, 1, 0], // Loreto, Maynas, Iquitos, luz=1, fibra=1, nodo5=1
    [0, 0, 0, 300, 0, 1, 1, 0], // Huancavelica, Huancavelica, Acoria, nodo5=1
    [1, 1, 0, 180, 3, 0, 1, 0], // Loreto, Alto Amazonas, Yurimaguas, fibra=0, nodo5=1
    [1, 1, 0, 90, 2, 2, 0, 3], // Loreto, Maynas, Iquitos, SD with op_sd=B
  ];

  const base = createDefaultFilterState('Loreto');
  const loretoAll = filterMapPoints(departamentos, provincias, distritos, puntos, meta, base);
  assert.deepEqual(loretoAll.visibleIndices, [0, 1, 2, 4, 5]);
  assert.equal(loretoAll.counts.A1, 1);
  assert.equal(loretoAll.counts.A2, 1);
  assert.equal(loretoAll.counts.B, 1);
  assert.equal(loretoAll.counts.OK, 1);
  assert.equal(loretoAll.counts.SD, 1);
  assert.ok(loretoAll.bounds !== null);

  const byProv = filterMapPoints(departamentos, provincias, distritos, puntos, meta, {
    ...base,
    provincia: 'alto amazonas',
  });
  assert.deepEqual(byProv.visibleIndices, [4]);

  const byDist = filterMapPoints(departamentos, provincias, distritos, puntos, meta, {
    ...base,
    provincia: 'maynas',
    distrito: 'belen',
  });
  assert.deepEqual(byDist.visibleIndices, [1]);

  const byCp = filterMapPoints(
    departamentos,
    provincias,
    distritos,
    puntos,
    meta,
    {
      ...base,
      centroPoblado: 'Iquitos Centro',
    },
    new Set(['1'])
  );
  assert.deepEqual(byCp.visibleIndices, [0]);

  const noLuz = filterMapPoints(departamentos, provincias, distritos, puntos, meta, {
    ...base,
    soloSinElectricidad: true,
  });
  assert.deepEqual(noLuz.visibleIndices, [1]);
  assert.equal(noLuz.counts.B, 1);
  assert.equal(noLuz.counts.A1, 0);

  // soloFibraCercana matches fibra === 1 OR nodo5 === 1 (includes index 0 and index 4)
  const fiberOnly = filterMapPoints(departamentos, provincias, distritos, puntos, meta, {
    ...base,
    opcionesActivas: { ...base.opcionesActivas, OK: false },
    soloFibraCercana: true,
  });
  assert.deepEqual(fiberOnly.visibleIndices, [0, 4]);
  assert.equal(fiberOnly.counts.OK, 1);
  assert.equal(fiberOnly.counts.A1, 1);
  assert.equal(fiberOnly.counts.A2, 1);
});
