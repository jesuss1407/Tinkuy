import {
  Printer,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  LocateFixed,
  Cable,
} from 'lucide-react';
import type { FichaApiResponse } from '../../shared/types.ts';
import { formatNumberEs } from '../utils/mapFilters.ts';
import { OPTION_META, OptionSwatch } from './OptionSwatch.tsx';

interface SchoolFichaPanelProps {
  ficha: FichaApiResponse | null;
  loading: boolean;
  error: string | null;
  onSelectExampleSchool?: () => void;
  onZoomToSchool?: (ficha: FichaApiResponse) => void;
}

export function SchoolFichaPanel({
  ficha,
  loading,
  error,
  onSelectExampleSchool,
  onZoomToSchool,
}: SchoolFichaPanelProps) {
  if (loading) {
    return (
      <div className="p-5 space-y-4">
        <div className="h-5 w-3/4 bg-slate-800 rounded animate-pulse" />
        <div className="h-4 w-1/2 bg-slate-800/80 rounded animate-pulse" />
        <div className="space-y-2.5 pt-3 border-t border-white/10">
          <div className="h-10 bg-slate-800/60 rounded animate-pulse" />
          <div className="h-10 bg-slate-800/60 rounded animate-pulse" />
          <div className="h-10 bg-slate-800/60 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-5">
        <div className="border border-red-500/30 bg-red-950/30 rounded-lg p-4 text-sm text-red-200">
          <p className="font-medium">No se pudo cargar la ficha</p>
          <p className="text-xs text-red-300 mt-1">{error}</p>
        </div>
      </div>
    );
  }

  if (!ficha) {
    return (
      <div className="p-6 flex flex-col items-start justify-center h-full text-left space-y-4">
        <div className="w-10 h-10 rounded-lg bg-slate-800/80 border border-white/10 flex items-center justify-center text-sky-400">
          <MapPin className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Selecciona un colegio en el mapa
          </h2>
          <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
            Toca cualquier punto del mapa o elige un colegio del ranking territorial para ver la opción a evaluar primero, su cobertura declarada, energía y lo que falta verificar en campo.
          </p>
        </div>
        {onSelectExampleSchool && (
          <button
            type="button"
            onClick={onSelectExampleSchool}
            className="px-4 py-2 text-xs font-medium bg-sky-500 text-slate-950 rounded-lg hover:bg-sky-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Ver colegio prioritario de la región
          </button>
        )}
      </div>
    );
  }

  const cobGarant =
    ficha.cob_4g_garantizada_pct !== null
      ? `${ficha.cob_4g_garantizada_pct.toFixed(1)} %`
      : 'requiere verificación en campo';

  const cobTotal =
    ficha.cob_4g_total_pct !== null
      ? `${ficha.cob_4g_total_pct.toFixed(1)} %`
      : 'requiere verificación en campo';

  const km4gTexto =
    ficha.km_pueblo_4g !== null
      ? `${ficha.km_pueblo_4g.toFixed(1)} km`
      : 'requiere verificación en campo';

  const fibraTexto = ficha.fibra_cercana
    ? ficha.km_fibra !== null
      ? `Sí (a ${ficha.km_fibra.toFixed(1)} km, ≤ 3 km)`
      : 'Sí (a ≤ 3 km)'
    : 'No reportada a ≤ 3 km';

  const pronatel = ficha.fibra_pronatel;
  const nodoCercanoTexto =
    pronatel && pronatel.km_nodo_fibra !== null
      ? `${pronatel.nodo_lugar ?? 'Sin localidad'} (${[pronatel.nodo_red, pronatel.nodo_tipo].filter(Boolean).join(', ') || 'Sin dato'}) a ${pronatel.km_nodo_fibra.toFixed(1)} km`
      : 'Sin dato';
  const nodoDorsalTexto =
    pronatel && pronatel.km_nodo_dorsal !== null
      ? `${pronatel.nodo_dorsal_lugar ?? 'Sin localidad'} a ${pronatel.km_nodo_dorsal.toFixed(1)} km`
      : 'Sin dato';
  const proyectoPronatelTexto =
    pronatel && (pronatel.pronatel_proyecto || pronatel.pronatel_estado)
      ? `${pronatel.pronatel_proyecto ?? 'Proyecto regional'} – ${pronatel.pronatel_estado ?? 'Sin estado'}`
      : 'No figura';
  const esSinInternetConfirmado =
    ficha.opcion === 'A1' ||
    ficha.opcion === 'A2' ||
    ficha.opcion === 'B' ||
    ficha.opcion === 'C';
  const alertaPronatelOperativo =
    esSinInternetConfirmado &&
    pronatel?.pronatel_estado?.trim().toUpperCase() === 'OPERATIVO';

  return (
    <div className="print-only-ficha p-5 space-y-5 overflow-y-auto">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-slate-400">
            Local <span className="font-mono-tabular text-slate-300">{ficha.id}</span> ·{' '}
            {ficha.distrito}, {ficha.provincia} · {ficha.departamento}
          </p>
          <h2 className="text-lg font-semibold text-white mt-1 leading-snug">
            {ficha.nombre}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 border border-white/10 rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Imprimir ficha técnica"
        >
          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Imprimir</span>
        </button>
      </div>

      {/* Primary Recommendation & Students */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-y border-white/10 py-3.5">
        <div className="sm:col-span-2">
          <p className="text-xs text-slate-400">Opción a evaluar primero</p>
          <div className="mt-1 flex items-center gap-2 text-sm font-semibold text-white">
            <OptionSwatch opcion={ficha.opcion} size={12} />
            <span>{ficha.opcion_etiqueta}</span>
          </div>
          <p className="mt-1 text-xs text-slate-400 leading-relaxed">
            {ficha.opcion === 'B' && ficha.km_pueblo_4g !== null
              ? `Pueblo con 4G a ${ficha.km_pueblo_4g.toFixed(1)} km (≤ 15 km): ${OPTION_META.B.criteriaDetail}`
              : (OPTION_META[ficha.opcion] ?? OPTION_META.SD).criteriaDetail}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Alumnos matriculados</p>
          <p className="mt-1 text-lg font-semibold font-mono-tabular text-white">
            {formatNumberEs(ficha.alumnos)}
          </p>
        </div>
      </div>

      {/* SD ("Por confirmar") guidance banner */}
      {ficha.opcion === 'SD' && (
        <div
          data-testid="ficha-sd-callout"
          className="flex items-start gap-2.5 border border-slate-400/35 bg-slate-800/70 rounded-lg p-3 text-xs text-slate-100 leading-relaxed"
        >
          <AlertTriangle
            className="w-4 h-4 text-slate-300 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p>
            <span className="font-semibold">Estado de internet:</span>{' '}
            {ficha.estado_internet ?? 'Sin dato en el Censo 2026'}. Paso 1:
            confirmar si el colegio tiene internet. Si no tiene, la opción a
            evaluar sería{' '}
            <span className="font-semibold text-white">
              {ficha.op_sd_etiqueta ?? 'requiere verificación en campo'}
            </span>
            .
          </p>
        </div>
      )}

      {/* Proximity assignment notice if applicable */}
      {ficha.cp_asignado_por_cercania && (
        <div className="flex items-start gap-2.5 border border-amber-500/30 bg-amber-950/20 rounded-lg p-3 text-xs text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-medium">Centro poblado asignado por cercanía</p>
            <p className="text-amber-200/80 mt-0.5">{ficha.cp_asignado_por_cercania}</p>
          </div>
        </div>
      )}

      {/* Map Street Reference & Coordinates */}
      <div className="border border-white/10 bg-[#0F172A]/85 rounded-lg p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-400">
              Dirección referencial (mapa)
            </p>
            {ficha.direccion_mapa ? (
              <>
                <p
                  data-testid="ficha-direccion-mapa"
                  className="text-sm font-medium text-slate-100 mt-0.5 leading-snug"
                >
                  {ficha.direccion_mapa}
                </p>
                {ficha.direccion_fuente && (
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {ficha.direccion_fuente}
                  </p>
                )}
              </>
            ) : (
              <p
                data-testid="ficha-direccion-mapa"
                className="text-xs text-slate-300 mt-0.5 leading-relaxed"
              >
                {ficha.lat !== null && ficha.lon !== null
                  ? 'Sin vía nominal registrada en el mapa (zona rural o sin calles mapeadas); usar centro poblado y coordenadas GPS.'
                  : 'Sin coordenadas geográficas registradas; requiere verificación en campo.'}
              </p>
            )}
          </div>

          {ficha.lat !== null &&
            ficha.lon !== null &&
            onZoomToSchool && (
              <button
                type="button"
                onClick={() => onZoomToSchool(ficha)}
                className="no-print inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-sky-500/15 text-sky-200 border border-sky-400/35 rounded-lg hover:bg-sky-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Acercar colegio en el mapa"
              >
                <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Acercar en mapa</span>
              </button>
            )}
        </div>

        <div className="pt-1.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
          <span className="text-slate-400">Coordenadas GPS</span>
          <span className="font-mono-tabular text-slate-300">
            {ficha.lat !== null && ficha.lon !== null
              ? `${ficha.lat.toFixed(5)}, ${ficha.lon.toFixed(5)}`
              : 'requiere verificación en campo'}
          </span>
        </div>
      </div>

      {/* Structured Technical Attributes */}
      <dl className="divide-y divide-white/10 text-sm">
        <div className="py-2.5 flex items-baseline justify-between gap-4">
          <dt className="text-xs text-slate-400 shrink-0">Centro poblado</dt>
          <dd className="text-right text-slate-100">{ficha.centro_poblado}</dd>
        </div>
        <div className="py-2.5 flex items-baseline justify-between gap-4">
          <dt className="text-xs text-slate-400 shrink-0">Cobertura 4G garantizada</dt>
          <dd className="text-right font-mono-tabular text-slate-100">{cobGarant}</dd>
        </div>
        <div className="py-2.5 flex items-baseline justify-between gap-4">
          <dt className="text-xs text-slate-400 shrink-0">Cobertura 4G total (CG+CAR)</dt>
          <dd className="text-right font-mono-tabular text-slate-100">{cobTotal}</dd>
        </div>
        <div className="py-2.5 flex items-baseline justify-between gap-4">
          <dt className="text-xs text-slate-400 shrink-0">Operadoras 4G</dt>
          <dd className="text-right text-slate-100">{ficha.operadoras_4g}</dd>
        </div>
        <div className="py-2.5 flex items-baseline justify-between gap-4">
          <dt className="text-xs text-slate-400 shrink-0">Pueblo 4G más cercano</dt>
          <dd className="text-right text-slate-100">
            {ficha.pueblo_4g_cercano}
            {ficha.km_pueblo_4g !== null && (
              <span className="font-mono-tabular text-slate-400"> ({km4gTexto})</span>
            )}
          </dd>
        </div>
        <div className="py-2.5 flex items-baseline justify-between gap-4">
          <dt className="text-xs text-slate-400 shrink-0">Electricidad</dt>
          <dd className="text-right text-slate-100">{ficha.energia}</dd>
        </div>
        <div className="py-2.5 flex items-baseline justify-between gap-4">
          <dt className="text-xs text-slate-400 shrink-0">Fibra óptica cercana</dt>
          <dd className="text-right text-slate-100">{fibraTexto}</dd>
        </div>
        <div className="py-2.5 flex items-baseline justify-between gap-4">
          <dt className="text-xs text-slate-400 shrink-0">Docentes usan datos móviles</dt>
          <dd className="text-right text-slate-100">{ficha.docentes_datos}</dd>
        </div>
      </dl>

      {/* State Fiber Optics (PRONATEL) — Informative only */}
      <section
        aria-labelledby="heading-fibra-pronatel"
        data-testid="ficha-fibra-pronatel"
        className="border border-emerald-500/25 bg-emerald-950/20 rounded-lg p-3.5 space-y-2.5"
      >
        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
          <Cable className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <h3 id="heading-fibra-pronatel">
            Fibra óptica del Estado (PRONATEL)
          </h3>
        </div>

        <dl className="divide-y divide-white/10 text-xs">
          <div className="py-2 flex items-baseline justify-between gap-3">
            <dt className="text-slate-400 shrink-0">Nodo de fibra más cercano</dt>
            <dd
              data-testid="pronatel-nodo-cercano"
              className="text-right text-slate-100"
            >
              {nodoCercanoTexto}
            </dd>
          </div>
          <div className="py-2 flex items-baseline justify-between gap-3">
            <dt className="text-slate-400 shrink-0">
              Nodo de la Red Dorsal más cercano
            </dt>
            <dd className="text-right text-slate-100">{nodoDorsalTexto}</dd>
          </div>
          <div className="py-2 flex items-baseline justify-between gap-3">
            <dt className="text-slate-400 shrink-0">
              Proyecto regional PRONATEL
            </dt>
            <dd className="text-right text-slate-100">
              {proyectoPronatelTexto}
            </dd>
          </div>
        </dl>

        {alertaPronatelOperativo && (
          <div
            data-testid="pronatel-operativo-warning"
            className="flex items-start gap-2 border border-amber-500/35 bg-amber-950/30 rounded-md p-2.5 text-xs text-amber-200 leading-relaxed"
          >
            <AlertTriangle
              className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Figura en un proyecto PRONATEL operativo, pero el Censo 2026 indica
              que no tiene internet.
            </span>
          </div>
        )}

        <p className="text-[11px] text-slate-400 leading-relaxed">
          Fuente: PRONATEL/MTC (feb. 2022), vía GeoPeru. Distancia en línea recta;
          el tendido real es mayor y la capacidad del nodo debe confirmarse.
        </p>
      </section>

      {/* Field verification required */}
      <div className="border border-white/10 bg-slate-900/60 rounded-lg p-3.5 space-y-1.5">
        <p className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Qué falta verificar en campo</span>
        </p>
        <p className="text-sm text-slate-200 leading-relaxed">
          {ficha.que_falta_verificar_en_campo}
        </p>
      </div>

      {/* Gemma executive summary */}
      <div className="border border-white/10 bg-[#0F172A] rounded-lg p-3.5 space-y-1.5">
        <p className="text-xs font-semibold text-slate-300">
          Resumen para funcionarios (Gemma)
        </p>
        {ficha.resumen_gemma ? (
          <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
            {ficha.resumen_gemma}
          </p>
        ) : (
          <p className="text-xs text-slate-400 leading-relaxed">
            Resumen automático no disponible en este momento; todos los datos verificados de la ficha se muestran arriba.
          </p>
        )}
      </div>

      {/* Mandatory disclaimer & source */}
      <div className="pt-2 border-t border-white/10 space-y-1 text-xs text-slate-400">
        <p className="text-slate-300 font-medium">{ficha.nota_cobertura}</p>
        <p>Fuente: {ficha.fuente}</p>
      </div>
    </div>
  );
}
