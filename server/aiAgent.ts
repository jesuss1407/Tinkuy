import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Content,
  type FunctionDeclaration,
  type Part,
} from '@google/genai';
import type {
  ChatApiResponse,
  FichaIntervencionData,
  ToolCallTrace,
} from '../shared/types.ts';
import {
  buscarConexionFibra,
  calcularBrechaTerrorial,
  colegiosCercaDeFibra,
  diagnosticarUltimaMilla,
  generarFichaIntervencion,
  type DataIndex,
} from './tools.ts';

const GEMINI_SYSTEM_PROMPT =
  'Eres un asistente de planificación de conectividad escolar. Usa siempre las herramientas para obtener cifras. Responde en español, breve, citando las cifras exactas que devuelven las herramientas, y termina con la fuente: Censo Educativo 2026 y Padrón 2025 (MINEDU), cobertura declarada por operadoras OSIPTEL 2025-IV. Nunca inventes números; si falta un dato, indica "requiere verificación en campo". Recuerda que los colegios SD ("Por confirmar") se reportan aparte y no se suman a "sin internet" (A1, A2, B, C). Para preguntas sobre fibra, Red Dorsal, redes regionales o PRONATEL, usa estas herramientas. Es información complementaria: no cambia la opción a evaluar primero. No inventes cifras. Menciona que la distancia es en línea recta y que los datos de PRONATEL son de febrero de 2022.';

const FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'calcular_brecha_territorial',
    description:
      'Calcula cifras exactas de brecha de conectividad escolar para un departamento (o "Todo el Perú"), provincia o distrito: total de colegios, con internet, sin internet (solo A1, A2, B, C), por confirmar (SD y su desglose por op_sd), alumnos afectados, conteo por opción, sin electricidad, con fibra cercana y top 5 distritos por alumnos sin internet.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        departamento: {
          type: Type.STRING,
          description:
            'Nombre del departamento del Perú (ej. "Loreto", "Huancavelica") o "Todo el Perú" para alcance nacional.',
        },
        provincia: {
          type: Type.STRING,
          description: 'Nombre opcional de la provincia.',
        },
        distrito: {
          type: Type.STRING,
          description: 'Nombre opcional del distrito.',
        },
      },
      required: ['departamento'],
    },
  },
  {
    name: 'diagnosticar_ultima_milla',
    description:
      'Lista colegios sin internet de un territorio ordenados por cantidad de alumnos de mayor a menor, opcionalmente filtrados por opción de conectividad (A1, A2, B, C, SD).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        departamento: {
          type: Type.STRING,
          description:
            'Nombre del departamento (ej. "Loreto") o "Todo el Perú".',
        },
        provincia: {
          type: Type.STRING,
          description: 'Nombre opcional de la provincia.',
        },
        distrito: {
          type: Type.STRING,
          description: 'Nombre opcional del distrito.',
        },
        opcion: {
          type: Type.STRING,
          description:
            'Filtro opcional por opción tecnológica: A1, A2, B, C o SD.',
        },
        limite: {
          type: Type.NUMBER,
          description: 'Cantidad máxima de colegios a devolver (por defecto 10).',
        },
      },
      required: ['departamento'],
    },
  },
  {
    name: 'generar_ficha_intervencion',
    description:
      'Obtiene todos los datos disponibles de un colegio específico por su código local (id), incluyendo cobertura 4G, operadoras, pueblo 4G cercano, energía, fibra cercana, estado de internet, fibra óptica del Estado (PRONATEL), uso de datos por docentes y qué falta verificar en campo.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: {
          type: Type.STRING,
          description: 'Código local (id) del colegio.',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'buscar_conexion_fibra',
    description:
      'Consulta los datos de fibra óptica del Estado (PRONATEL/MTC feb. 2022) para un colegio por su código local (id): nodo de fibra más cercano, Red Dorsal más cercana, estado de proyecto regional PRONATEL y categoría de distancia en línea recta ("Nodo a 5 km o menos", "Nodo entre 5 y 20 km", "Nodo a más de 20 km").',
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: {
          type: Type.STRING,
          description: 'Código local (id) del colegio.',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'colegios_cerca_de_fibra',
    description:
      'Calcula para un departamento (o "Todo el Perú"), provincia o distrito cuántos colegios sin internet (A1, A2, B, C) tienen un nodo de fibra del Estado (PRONATEL) a <= km_max (desglosado en DORSAL y REGIONAL), sus alumnos, cuántos están entre 5 y 20 km, cuántos a más de 20 km, cuántos figuran OPERATIVO en proyectos regionales PRONATEL, y lista los más cercanos ordenados por alumnos.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        departamento: {
          type: Type.STRING,
          description:
            'Nombre del departamento del Perú (ej. "Huancavelica", "Loreto") o "Todo el Perú".',
        },
        provincia: {
          type: Type.STRING,
          description: 'Nombre opcional de la provincia.',
        },
        distrito: {
          type: Type.STRING,
          description: 'Nombre opcional del distrito.',
        },
        km_max: {
          type: Type.NUMBER,
          description:
            'Distancia máxima en km en línea recta al nodo de fibra del Estado (por defecto 5).',
        },
        limite: {
          type: Type.NUMBER,
          description:
            'Cantidad máxima de colegios a listar ordenados por alumnos (por defecto 10).',
        },
      },
      required: ['departamento'],
    },
  },
];

function createAiClient(explicitKey?: string): GoogleGenAI {
  const apiKey = explicitKey ?? process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'No se encontró GEMINI_API_KEY configurada en el servidor.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function executeTool(
  index: DataIndex,
  name: string,
  args: Record<string, unknown>
): unknown {
  switch (name) {
    case 'calcular_brecha_territorial':
      return calcularBrechaTerrorial(
        index,
        String(args.departamento ?? 'Todo el Perú'),
        args.provincia ? String(args.provincia) : undefined,
        args.distrito ? String(args.distrito) : undefined
      );
    case 'diagnosticar_ultima_milla':
      return diagnosticarUltimaMilla(
        index,
        String(args.departamento ?? 'Todo el Perú'),
        args.provincia ? String(args.provincia) : undefined,
        args.distrito ? String(args.distrito) : undefined,
        args.opcion ? String(args.opcion) : undefined,
        args.limite !== undefined ? Number(args.limite) : 10
      );
    case 'generar_ficha_intervencion':
      return generarFichaIntervencion(index, String(args.id ?? ''));
    case 'buscar_conexion_fibra':
      return buscarConexionFibra(index, String(args.id ?? ''));
    case 'colegios_cerca_de_fibra':
      return colegiosCercaDeFibra(
        index,
        String(args.departamento ?? 'Todo el Perú'),
        args.provincia ? String(args.provincia) : undefined,
        args.distrito ? String(args.distrito) : undefined,
        args.km_max !== undefined ? Number(args.km_max) : 5,
        args.limite !== undefined ? Number(args.limite) : 10
      );
    default:
      return { error: `Herramienta desconocida: ${name}` };
  }
}

export interface IncomingHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

let hydrogenCooldownUntil = 0;
const chatCache = new Map<string, ChatApiResponse>();

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  contents: Content[]
) {
  const models: string[] =
    Date.now() < hydrogenCooldownUntil
      ? ['gemini-3.5-flash-lite']
      : ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];

  let sawQuotaError = false;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const config: {
          systemInstruction: string;
          tools: { functionDeclarations: FunctionDeclaration[] }[];
          thinkingConfig?: { thinkingLevel: ThinkingLevel };
        } = {
          systemInstruction: GEMINI_SYSTEM_PROMPT,
          tools: [{ functionDeclarations: FUNCTION_DECLARATIONS }],
        };
        if (model === 'gemini-4-hydrogen') {
          config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }

        return await ai.models.generateContent({
          model,
          contents,
          config,
        });
      } catch (err) {
        const raw = err instanceof Error ? err.message : String(err);
        const isQuota =
          raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED');
        const isTransient =
          raw.includes('503') ||
          raw.includes('UNAVAILABLE') ||
          raw.includes('high demand') ||
          raw.includes('overloaded') ||
          raw.includes('500') ||
          raw.includes('INTERNAL');

        if (isQuota || isTransient) {
          if (isQuota) sawQuotaError = true;
          if (model === 'gemini-4-hydrogen') {
            console.warn(
              `[Tinkuy] ${isQuota ? 'Cuota alcanzada' : 'Alta demanda/503'} en gemini-4-hydrogen; cambiando a gemini-3.5-flash-lite por 60 s.`
            );
            hydrogenCooldownUntil = Date.now() + 60_000;
            break;
          }
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 1500));
            continue;
          }
          break;
        }

        if (
          raw.includes('403') ||
          raw.includes('PERMISSION_DENIED') ||
          raw.includes('API_KEY_INVALID')
        ) {
          throw new Error(
            'La clave de API de Gemini no es válida o no tiene permisos. Verifica GEMINI_API_KEY en la configuración del servidor.'
          );
        }
        throw err;
      }
    }
  }

  // Optional secondary API key fallback (e.g. separate backup key on flash-lite)
  const fallbackKey = process.env.GEMINI_FALLBACK_API_KEY?.trim();
  if (fallbackKey && fallbackKey !== process.env.GEMINI_API_KEY) {
    try {
      console.warn(
        '[Tinkuy] Usando GEMINI_FALLBACK_API_KEY con gemini-3.5-flash-lite.'
      );
      const fallbackAi = createAiClient(fallbackKey);
      return await fallbackAi.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents,
        config: {
          systemInstruction: GEMINI_SYSTEM_PROMPT,
          tools: [{ functionDeclarations: FUNCTION_DECLARATIONS }],
        },
      });
    } catch {
      // Fall through to clean message below
    }
  }

  if (sawQuotaError) {
    throw new Error(
      'Se alcanzó el límite de cuota de Gemini API. Espera unos segundos o verifica que la clave GEMINI_API_KEY tenga facturación activa en GCP.'
    );
  }

  throw new Error(
    'El servicio de Gemini presenta alta demanda temporal. Espera unos segundos y vuelve a intentar.'
  );
}

export async function runChatAgent(
  index: DataIndex,
  message: string,
  history: IncomingHistoryItem[] = [],
  regionContext?: string
): Promise<ChatApiResponse> {
  const cleanHistory = history
    .slice(-8)
    .filter((h) => h.text && h.text.trim() !== '');

  const cacheKey =
    cleanHistory.length === 0
      ? `${(regionContext ?? '').trim().toLowerCase()}::${message.trim().toLowerCase()}`
      : null;

  if (cacheKey) {
    const cached = chatCache.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const ai = createAiClient();

  const contents: Content[] = cleanHistory.map((h) => ({
    role: h.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: h.text }],
  }));

  const contextualMessage = regionContext
    ? `${message}\n\n(Contexto de vista actual en el mapa: ${regionContext})`
    : message;

  contents.push({
    role: 'user',
    parts: [{ text: contextualMessage }],
  });

  const toolsUsed: ToolCallTrace[] = [];

  for (let step = 0; step < 5; step++) {
    const response = await callGeminiWithRetry(ai, contents);

    const modelContent = response.candidates?.[0]?.content;
    const functionCalls = response.functionCalls;

    if (functionCalls && functionCalls.length > 0 && modelContent) {
      contents.push(modelContent);

      const responseParts: Part[] = functionCalls.map((fc) => {
        const toolName = fc.name ?? '';
        const toolArgs = (fc.args ?? {}) as Record<string, unknown>;
        toolsUsed.push({ name: toolName, args: toolArgs });
        const result = executeTool(index, toolName, toolArgs);

        return {
          functionResponse: {
            id: fc.id,
            name: toolName,
            response: { result },
          },
        };
      });

      contents.push({
        role: 'user',
        parts: responseParts,
      });
      continue;
    }

    const finalText = response.text?.trim();
    if (!finalText) {
      throw new Error('El modelo no devolvió una respuesta de texto.');
    }

    const resultPayload: ChatApiResponse = {
      reply: finalText,
      toolsUsed,
    };

    if (cacheKey) {
      if (chatCache.size >= 50) {
        const oldestKey = chatCache.keys().next().value;
        if (oldestKey) chatCache.delete(oldestKey);
      }
      chatCache.set(cacheKey, resultPayload);
    }

    return resultPayload;
  }

  throw new Error('Se excedió el límite de llamadas a herramientas para esta consulta.');
}

const gemmaCache = new Map<string, string>();

export async function generarResumenGemma(
  ficha: FichaIntervencionData
): Promise<{ resumen: string | null; disponible: boolean }> {
  if (!ficha.encontrado) {
    return { resumen: null, disponible: false };
  }

  const cached = gemmaCache.get(ficha.id);
  if (cached) {
    return { resumen: cached, disponible: true };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return { resumen: null, disponible: false };
  }

  const payload = {
    nombre: ficha.nombre,
    ubicacion: `${ficha.distrito}, ${ficha.provincia}, ${ficha.departamento}`,
    alumnos: ficha.alumnos,
    opcion_a_evaluar_primero: ficha.opcion_etiqueta,
    cobertura_4g_garantizada_pct: ficha.cob_4g_garantizada_pct,
    cobertura_4g_total_pct: ficha.cob_4g_total_pct,
    pueblo_4g_cercano: ficha.pueblo_4g_cercano,
    km_pueblo_4g: ficha.km_pueblo_4g,
    electricidad: ficha.energia,
    fibra_cercana: ficha.fibra_cercana,
    docentes_usan_datos: ficha.docentes_datos,
    verificar_en_campo: ficha.que_falta_verificar_en_campo,
  };

  const prompt = [
    'Eres un redactor técnico para funcionarios no técnicos de educación en el Perú.',
    'Con base ÚNICAMENTE en estos datos ya calculados de un colegio, escribe exactamente 3 líneas cortas en español sencillo explicando la situación actual, qué opción conviene evaluar primero y qué falta verificar.',
    'Reglas estrictas: no agregues ni inventes ninguna cifra nueva, no uses viñetas ni formato markdown, y si falta algún dato di "requiere verificación en campo".',
    '',
    `Datos del colegio: ${JSON.stringify(payload)}`,
  ].join('\n');

  const gemmaModels = [
    'gemma-3-27b-it',
    'gemma-3-12b-it',
    'gemma-3-4b-it',
    'gemini-3.5-flash-lite',
  ];
  const ai = createAiClient();

  for (const model of gemmaModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
      });
      const text = response.text?.trim();
      if (text) {
        gemmaCache.set(ficha.id, text);
        return { resumen: text, disponible: true };
      }
    } catch {
      // Try next Gemma model fallback; if all fail, caller shows ficha without Gemma box.
    }
  }

  return { resumen: null, disponible: false };
}
