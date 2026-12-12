import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import type {
  CompactMapaMeta,
  CompactMapaTuple,
  CompactNodoTuple,
  FichaApiResponse,
  MapaApiResponse,
  OpcionSinInternet,
} from './shared/types.ts';
import { loadDataStore } from './server/dataStore.ts';
import {
  buscarColegios,
  calcularBrechaTerrorial,
  diagnosticarUltimaMilla,
  generarFichaIntervencion,
  listarTerritorios,
} from './server/tools.ts';
import {
  generarResumenGemma,
  runChatAgent,
  type IncomingHistoryItem,
} from './server/aiAgent.ts';
import { reverseGeocodeCoords } from './server/reverseGeocode.ts';

async function startServer() {
  const store = loadDataStore();
  const { index } = store;

  console.log(
    `[Tinkuy] Datos cargados (${store.isSampleData ? 'muestra inicial' : 'archivos completos'}): ${index.mapaRows.length} colegios en mapa, ${index.detalleById.size} fichas de detalle, ${index.fibraById.size} registros de fibra PRONATEL, ${index.nodos.length} nodos.`
  );

  // Precompute compact map payload once in memory
  const dptoIndexMap = new Map<string, number>();
  index.departamentos.forEach((d, idx) => dptoIndexMap.set(d, idx));

  const provSet = new Set<string>();
  const distSet = new Set<string>();
  for (const row of index.mapaRows) {
    if (row.prov) provSet.add(row.prov);
    if (row.dist) distSet.add(row.dist);
  }
  const provincias = Array.from(provSet).sort((a, b) =>
    a.localeCompare(b, 'es')
  );
  const provIndexMap = new Map<string, number>();
  provincias.forEach((p, idx) => provIndexMap.set(p, idx));

  const distritos = Array.from(distSet).sort((a, b) =>
    a.localeCompare(b, 'es')
  );
  const distIndexMap = new Map<string, number>();
  distritos.forEach((d, idx) => distIndexMap.set(d, idx));

  const opSdToCode = (opSd: OpcionSinInternet | null): number => {
    switch (opSd) {
      case 'A1':
        return 1;
      case 'A2':
        return 2;
      case 'B':
        return 3;
      case 'C':
        return 4;
      default:
        return 0;
    }
  };

  const puntos: CompactMapaTuple[] = [];
  const meta: CompactMapaMeta[] = [];

  for (const row of index.mapaRows) {
    if (row.lat === null || row.lon === null) continue;
    puntos.push([row.lat, row.lon, row.op, row.id]);
    meta.push([
      dptoIndexMap.get(row.dpto) ?? -1,
      row.luz,
      row.fibra,
      row.alumnos,
      distIndexMap.get(row.dist) ?? -1,
      provIndexMap.get(row.prov) ?? -1,
      row.nodo5,
      opSdToCode(row.op_sd),
    ]);
  }

  const mapaPayload: MapaApiResponse = {
    departamentos: index.departamentos,
    provincias,
    distritos,
    puntos,
    meta,
  };

  const nodosPayload: CompactNodoTuple[] = index.nodos.map((n) => [
    n.lat,
    n.lon,
    n.red,
    n.tipo_nodo,
    n.localidad,
    n.distrito,
  ]);

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/mapa', (_req, res) => {
    res.json(mapaPayload);
  });

  app.get('/api/nodos', (_req, res) => {
    res.json(nodosPayload);
  });

  app.get('/api/brecha', (req, res) => {
    const departamento = String(req.query.departamento ?? 'Todo el Perú');
    const provincia = req.query.provincia
      ? String(req.query.provincia)
      : undefined;
    const distrito = req.query.distrito
      ? String(req.query.distrito)
      : undefined;
    const centroPoblado = req.query.centroPoblado
      ? String(req.query.centroPoblado)
      : undefined;

    const result = calcularBrechaTerrorial(
      index,
      departamento,
      provincia,
      distrito,
      centroPoblado
    );
    res.json(result);
  });

  app.get('/api/diagnostico', (req, res) => {
    const departamento = String(req.query.departamento ?? 'Todo el Perú');
    const provincia = req.query.provincia
      ? String(req.query.provincia)
      : undefined;
    const distrito = req.query.distrito
      ? String(req.query.distrito)
      : undefined;
    const centroPoblado = req.query.centroPoblado
      ? String(req.query.centroPoblado)
      : undefined;
    const opcion = req.query.opcion ? String(req.query.opcion) : undefined;
    const limite = req.query.limite ? Number(req.query.limite) : 10;

    const result = diagnosticarUltimaMilla(
      index,
      departamento,
      provincia,
      distrito,
      opcion,
      limite,
      centroPoblado
    );
    res.json(result);
  });

  app.get('/api/territorios', (req, res) => {
    const departamento = req.query.departamento
      ? String(req.query.departamento)
      : undefined;
    const provincia = req.query.provincia
      ? String(req.query.provincia)
      : undefined;
    const distrito = req.query.distrito
      ? String(req.query.distrito)
      : undefined;
    const centroPoblado = req.query.centroPoblado
      ? String(req.query.centroPoblado)
      : undefined;

    res.json(
      listarTerritorios(index, departamento, provincia, distrito, centroPoblado)
    );
  });

  app.get('/api/buscar', (req, res) => {
    const q = req.query.q ? String(req.query.q) : '';
    const departamento = req.query.departamento
      ? String(req.query.departamento)
      : undefined;
    const provincia = req.query.provincia
      ? String(req.query.provincia)
      : undefined;
    const distrito = req.query.distrito
      ? String(req.query.distrito)
      : undefined;
    const limite = req.query.limite ? Number(req.query.limite) : 10;

    res.json(buscarColegios(index, q, departamento, provincia, distrito, limite));
  });

  app.get('/api/ficha/:id', async (req, res) => {
    const id = String(req.params.id ?? '').trim();
    const ficha = generarFichaIntervencion(index, id);
    if (!ficha.encontrado) {
      res.status(404).json({
        ...ficha,
        resumen_gemma: null,
        gemma_disponible: false,
        direccion_mapa: null,
        direccion_fuente: null,
      } satisfies FichaApiResponse);
      return;
    }

    const [gemma, geo] = await Promise.all([
      generarResumenGemma(ficha),
      reverseGeocodeCoords(ficha.id, ficha.lat, ficha.lon),
    ]);
    res.json({
      ...ficha,
      resumen_gemma: gemma.resumen,
      gemma_disponible: gemma.disponible,
      direccion_mapa: geo.direccion_mapa,
      direccion_fuente: geo.direccion_fuente,
    } satisfies FichaApiResponse);
  });

  app.post('/api/chat', async (req, res) => {
    const body = req.body as {
      message?: unknown;
      history?: IncomingHistoryItem[];
      regionContext?: string;
    };

    const message = typeof body?.message === 'string' ? body.message.trim() : '';
    if (!message) {
      res.status(400).json({ error: 'La consulta no puede estar vacía.' });
      return;
    }

    try {
      const result = await runChatAgent(
        index,
        message,
        Array.isArray(body.history) ? body.history : [],
        typeof body.regionContext === 'string' ? body.regionContext : undefined
      );
      res.json(result);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Error al consultar al asistente de Gemini.';
      const status = msg.includes('GEMINI_API_KEY') ? 503 : 502;
      res.status(status).json({ error: msg });
    }
  });

  // Ensure unmatched /api/* routes and /api body-parse/runtime errors always respond with JSON, never HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Ruta de API no encontrada.' });
  });

  app.use(
    '/api',
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      const msg =
        err instanceof Error
          ? err.message
          : 'Error interno al procesar la solicitud de API.';
      res.status(400).json({ error: msg });
    }
  );

  // Vite dev middleware vs static production serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build no encontrado.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`[Tinkuy] Servidor activo en http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('[Tinkuy] Error fatal al iniciar el servidor:', err);
  process.exit(1);
});
