import { useCallback, useEffect, useMemo, useState } from 'react';
import { Map as MapIcon, MessageSquare, FileText, BarChart3 } from 'lucide-react';
import type {
  BrechaTerritorialResult,
  CompactNodoTuple,
  DiagnosticoUltimaMillaResult,
  FichaApiResponse,
  MapaApiResponse,
  SchoolSearchItem,
  TerritoriosApiResponse,
} from '../shared/types.ts';
import {
  createDefaultFilterState,
  formatNumberEs,
  type MapFilterState,
} from './utils/mapFilters.ts';
import { parseApiJsonResponse } from './utils/chatResponse.ts';
import {
  PeruConnectivityMap,
  type MapFocusTarget,
  type SelectedSchoolFiberLink,
} from './components/PeruConnectivityMap.tsx';
import { SchoolFichaPanel } from './components/SchoolFichaPanel.tsx';
import { ChatPanel } from './components/ChatPanel.tsx';
import { TerritorialRankingPanel } from './components/TerritorialRankingPanel.tsx';
import { SchoolSearchBar } from './components/SchoolSearchBar.tsx';

type PanelTab = 'chat' | 'ficha' | 'ranking';

function formatRegionValue(dpto: string): string {
  const upper = dpto.trim().toUpperCase();
  if (upper === 'LORETO') return 'Loreto';
  return dpto;
}

export default function App() {
  const [mapaData, setMapaData] = useState<MapaApiResponse | null>(null);
  const [nodos, setNodos] = useState<CompactNodoTuple[]>([]);
  const [mapaLoading, setMapaLoading] = useState(true);
  const [mapaError, setMapaError] = useState<string | null>(null);

  const [filters, setFilters] = useState<MapFilterState>(() =>
    createDefaultFilterState('Todo el Perú')
  );
  const selectedRegion = filters.departamento;

  const [availableProvincias, setAvailableProvincias] = useState<string[]>([]);
  const [availableDistritos, setAvailableDistritos] = useState<string[]>([]);
  const [availableCentrosPoblados, setAvailableCentrosPoblados] = useState<
    string[]
  >([]);
  const [centroPobladoIds, setCentroPobladoIds] = useState<Set<string> | null>(
    null
  );

  const [brecha, setBrecha] = useState<BrechaTerritorialResult | null>(null);
  const [diagnostico, setDiagnostico] =
    useState<DiagnosticoUltimaMillaResult | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null);
  const [ficha, setFicha] = useState<FichaApiResponse | null>(null);
  const [fichaLoading, setFichaLoading] = useState(false);
  const [fichaError, setFichaError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<PanelTab>('chat');
  const [mobileShowPanel, setMobileShowPanel] = useState(false);

  // Load compact map points and PRONATEL fiber nodes on initial mount
  useEffect(() => {
    let cancelled = false;
    setMapaLoading(true);
    fetch('/api/mapa')
      .then((res) => parseApiJsonResponse<MapaApiResponse>(res))
      .then((data) => {
        if (cancelled) return;
        setMapaData(data);
        setMapaError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setMapaError(err instanceof Error ? err.message : 'Error de conexión');
      })
      .finally(() => {
        if (!cancelled) setMapaLoading(false);
      });

    fetch('/api/nodos')
      .then((res) => parseApiJsonResponse<CompactNodoTuple[]>(res))
      .then((data) => {
        if (cancelled) return;
        setNodos(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (cancelled) return;
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Load cascading province / district / centro poblado options + matched IDs when territorial scope changes
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      departamento: filters.departamento,
    });
    if (filters.provincia) params.set('provincia', filters.provincia);
    if (filters.distrito) params.set('distrito', filters.distrito);
    if (filters.centroPoblado) params.set('centroPoblado', filters.centroPoblado);

    fetch(`/api/territorios?${params.toString()}`)
      .then((res) => parseApiJsonResponse<TerritoriosApiResponse>(res))
      .then((data) => {
        if (cancelled) return;
        setAvailableProvincias(data.provincias);
        setAvailableDistritos(data.distritos);
        setAvailableCentrosPoblados(data.centrosPoblados);
        setCentroPobladoIds(
          data.matchedIds ? new Set(data.matchedIds) : null
        );
      })
      .catch(() => {
        if (cancelled) return;
      });

    return () => {
      cancelled = true;
    };
  }, [
    filters.departamento,
    filters.provincia,
    filters.distrito,
    filters.centroPoblado,
  ]);

  // Load deterministic KPIs (Tool 1) & Top schools (Tool 2) when territorial scope changes
  useEffect(() => {
    let cancelled = false;
    setStatsLoading(true);

    const params = new URLSearchParams({
      departamento: filters.departamento,
    });
    if (filters.provincia) params.set('provincia', filters.provincia);
    if (filters.distrito) params.set('distrito', filters.distrito);
    if (filters.centroPoblado) params.set('centroPoblado', filters.centroPoblado);

    const diagParams = new URLSearchParams(params);
    diagParams.set('limite', '15');

    Promise.all([
      fetch(`/api/brecha?${params.toString()}`).then((r) =>
        parseApiJsonResponse<BrechaTerritorialResult>(r)
      ),
      fetch(`/api/diagnostico?${diagParams.toString()}`).then((r) =>
        parseApiJsonResponse<DiagnosticoUltimaMillaResult>(r)
      ),
    ])
      .then(([brechaRes, diagRes]) => {
        if (cancelled) return;
        setBrecha(brechaRes);
        setDiagnostico(diagRes);
      })
      .catch(() => {
        if (cancelled) return;
      })
      .finally(() => {
        if (!cancelled) setStatsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    filters.departamento,
    filters.provincia,
    filters.distrito,
    filters.centroPoblado,
  ]);

  const handleRegionChange = useCallback((nextRegion: string) => {
    setFilters((prev) => ({
      ...prev,
      departamento: nextRegion,
      provincia: '',
      distrito: '',
      centroPoblado: '',
    }));
  }, []);

  const handleSelectSchool = useCallback((id: string) => {
    setSelectedSchoolId(id);
    setActiveTab('ficha');
    setMobileShowPanel(true);
    setFichaLoading(true);
    setFichaError(null);

    fetch(`/api/ficha/${encodeURIComponent(id)}`)
      .then((res) => parseApiJsonResponse<FichaApiResponse>(res))
      .then((data) => {
        setFicha(data);
      })
      .catch((err) => {
        setFichaError(
          err instanceof Error ? err.message : 'Error al cargar la ficha'
        );
      })
      .finally(() => {
        setFichaLoading(false);
      });
  }, []);

  const handleSelectSearchResult = useCallback(
    (item: SchoolSearchItem) => {
      const targetRegion = formatRegionValue(item.departamento);
      setFilters((prev) => {
        const sameRegion =
          prev.departamento.toUpperCase() === item.departamento.toUpperCase() ||
          prev.departamento === 'Todo el Perú';
        return {
          ...prev,
          departamento: sameRegion ? prev.departamento : targetRegion,
          provincia: '',
          distrito: '',
          centroPoblado: '',
          opcionesActivas: {
            ...prev.opcionesActivas,
            [item.opcion]: true,
          },
          soloSinElectricidad: false,
          soloFibraCercana: false,
        };
      });
      setFocusTarget((prev) => ({
        id: item.id,
        lat: item.lat,
        lon: item.lon,
        zoom: 15,
        seq: (prev?.seq ?? 0) + 1,
      }));
      handleSelectSchool(item.id);
    },
    [handleSelectSchool]
  );

  const handleZoomToSchool = useCallback((targetFicha: FichaApiResponse) => {
    if (targetFicha.lat === null || targetFicha.lon === null) return;
    setFilters((prev) => ({
      ...prev,
      opcionesActivas: {
        ...prev.opcionesActivas,
        [targetFicha.opcion]: true,
      },
    }));
    setFocusTarget((prev) => ({
      id: targetFicha.id,
      lat: targetFicha.lat,
      lon: targetFicha.lon,
      zoom: 17,
      seq: (prev?.seq ?? 0) + 1,
    }));
    setMobileShowPanel(false);
  }, []);

  const selectedSchoolFiberLink = useMemo<SelectedSchoolFiberLink | null>(() => {
    if (
      !ficha ||
      ficha.id !== selectedSchoolId ||
      ficha.lat === null ||
      ficha.lon === null ||
      !ficha.nodo_cercano_coords
    ) {
      return null;
    }
    return {
      schoolLat: ficha.lat,
      schoolLon: ficha.lon,
      nodeLat: ficha.nodo_cercano_coords.lat,
      nodeLon: ficha.nodo_cercano_coords.lon,
      nodeRed: ficha.nodo_cercano_coords.red,
      nodeLabel:
        ficha.nodo_cercano_coords.localidad ||
        ficha.nodo_cercano_coords.distrito,
      km: ficha.fibra_pronatel?.km_nodo_fibra ?? null,
    };
  }, [ficha, selectedSchoolId]);

  const scopeBreadcrumb = [
    selectedRegion,
    filters.provincia ? `Prov.: ${filters.provincia}` : null,
    filters.distrito ? `Dist.: ${filters.distrito}` : null,
    filters.centroPoblado ? `CC.PP.: ${filters.centroPoblado}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="h-dvh flex flex-col bg-[#0B111E] text-slate-100 overflow-hidden">
      {/* Clean Top Bar (Region control moved to floating left menu) */}
      <header className="no-print shrink-0 border-b border-white/10 bg-[#0B111E] px-4 lg:px-6 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            Tinkuy
          </h1>
          <span className="hidden md:inline text-xs text-slate-400 truncate">
            Planificación de conectividad escolar · MINEDU y OSIPTEL
          </span>
        </div>

        <p
          data-testid="active-scope-label"
          className="text-xs font-medium text-sky-300 truncate max-w-[55vw] text-right"
        >
          {scopeBreadcrumb}
        </p>
      </header>

      {/* 4 Territorial KPI Indicators (from Tool 1) */}
      <section
        aria-label="Indicadores territoriales"
        className="no-print shrink-0 border-b border-white/10 bg-[#0F172A]/85 px-4 lg:px-6 py-2.5"
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs text-slate-400 leading-tight">
              Colegios sin internet
            </p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span
                data-testid="kpi-sin-internet"
                className="text-lg sm:text-2xl font-semibold font-mono-tabular text-white"
              >
                {statsLoading && !brecha
                  ? '—'
                  : formatNumberEs(brecha?.sin_internet ?? 0)}
              </span>
              {brecha && (
                <span className="hidden xl:inline text-xs text-slate-400 font-mono-tabular">
                  de {formatNumberEs(brecha.total_colegios)} locales
                </span>
              )}
            </div>
          </div>

          <div className="min-w-0 border-l border-white/10 pl-3 sm:pl-5">
            <p className="text-[11px] sm:text-xs text-slate-400 leading-tight">
              Por confirmar
            </p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span
                data-testid="kpi-por-confirmar"
                className="text-lg sm:text-2xl font-semibold font-mono-tabular text-slate-200"
              >
                {statsLoading && !brecha
                  ? '—'
                  : formatNumberEs(brecha?.por_confirmar ?? 0)}
              </span>
              <span className="hidden lg:inline text-xs text-slate-400">
                internet sin dato
              </span>
            </div>
          </div>

          <div className="min-w-0 sm:border-l border-white/10 sm:pl-5">
            <p className="text-[11px] sm:text-xs text-slate-400 leading-tight">
              Alumnos afectados
            </p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span
                data-testid="kpi-alumnos"
                className="text-lg sm:text-2xl font-semibold font-mono-tabular text-sky-300"
              >
                {statsLoading && !brecha
                  ? '—'
                  : formatNumberEs(brecha?.alumnos_sin_internet ?? 0)}
              </span>
              <span className="hidden lg:inline text-xs text-slate-400">
                sin internet
              </span>
            </div>
          </div>

          <div className="min-w-0 border-l border-white/10 pl-3 sm:pl-5">
            <p className="text-[11px] sm:text-xs text-slate-400 leading-tight">
              Sin electricidad
            </p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span
                data-testid="kpi-sin-luz"
                className="text-lg sm:text-2xl font-semibold font-mono-tabular text-amber-300"
              >
                {statsLoading && !brecha
                  ? '—'
                  : formatNumberEs(brecha?.sin_electricidad ?? 0)}
              </span>
              <span className="hidden xl:inline text-xs text-slate-400">
                entre colegios sin internet
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Workspace */}
      <main className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* Map Column */}
        <div
          className={`flex-1 min-h-0 flex-col ${
            !mobileShowPanel ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {mapaError ? (
            <div className="flex-1 flex items-center justify-center p-6 text-sm text-red-300">
              {mapaError}
            </div>
          ) : (
            <PeruConnectivityMap
              departamentos={mapaData?.departamentos ?? []}
              provincias={mapaData?.provincias ?? []}
              distritos={mapaData?.distritos ?? []}
              puntos={mapaData?.puntos ?? []}
              meta={mapaData?.meta ?? []}
              nodos={nodos}
              loading={mapaLoading}
              filters={filters}
              availableProvincias={availableProvincias}
              availableDistritos={availableDistritos}
              availableCentrosPoblados={availableCentrosPoblados}
              centroPobladoIds={centroPobladoIds}
              selectedSchoolId={selectedSchoolId}
              selectedSchoolFiberLink={selectedSchoolFiberLink}
              focusTarget={focusTarget}
              onChangeRegion={handleRegionChange}
              onChangeFilters={setFilters}
              onSelectSchool={handleSelectSchool}
            />
          )}
        </div>

        {/* Right Panel: Desktop Sidebar / Mobile Full Panel */}
        <aside
          aria-label="Panel de planificación y detalle"
          className={`w-full lg:w-[430px] xl:w-[460px] shrink-0 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#111827] flex-col min-h-0 ${
            mobileShowPanel ? 'flex flex-1 lg:flex-none' : 'hidden lg:flex'
          }`}
        >
          {/* School Search Bar Directly Above Panel Tabs */}
          <SchoolSearchBar
            selectedRegion={selectedRegion}
            selectedProvincia={filters.provincia}
            selectedDistrito={filters.distrito}
            onSelectSchoolResult={handleSelectSearchResult}
          />

          {/* Desktop Panel Tabs */}
          <nav
            aria-label="Secciones del panel"
            className="no-print hidden lg:grid grid-cols-3 border-b border-white/10 bg-[#0B111E] shrink-0"
          >
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'chat'
                  ? 'border-sky-400 text-white bg-[#111827]'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Asistente IA</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ficha')}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'ficha'
                  ? 'border-sky-400 text-white bg-[#111827]'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ficha del colegio</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ranking')}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'ranking'
                  ? 'border-sky-400 text-white bg-[#111827]'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ranking</span>
            </button>
          </nav>

          {/* Active Panel Body */}
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div
              className={`h-full min-h-0 flex-col ${
                activeTab === 'chat' ? 'flex' : 'hidden'
              }`}
            >
              <ChatPanel selectedRegion={scopeBreadcrumb} />
            </div>

            <div
              className={`h-full min-h-0 overflow-y-auto ${
                activeTab === 'ficha' ? 'block' : 'hidden'
              }`}
            >
              <SchoolFichaPanel
                ficha={ficha}
                loading={fichaLoading}
                error={fichaError}
                onSelectExampleSchool={
                  diagnostico?.colegios?.[0]
                    ? () => handleSelectSchool(diagnostico.colegios[0].id)
                    : undefined
                }
                onZoomToSchool={handleZoomToSchool}
              />
            </div>

            <div
              className={`h-full min-h-0 overflow-y-auto ${
                activeTab === 'ranking' ? 'block' : 'hidden'
              }`}
            >
              <TerritorialRankingPanel
                brecha={brecha}
                diagnostico={diagnostico}
                selectedSchoolId={selectedSchoolId}
                loading={statsLoading}
                onSelectSchool={handleSelectSchool}
              />
            </div>
          </div>
        </aside>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navegación móvil"
        className="no-print lg:hidden shrink-0 grid grid-cols-4 border-t border-white/10 bg-[#0B111E]"
      >
        <button
          type="button"
          onClick={() => setMobileShowPanel(false)}
          className={`flex flex-col items-center justify-center py-2.5 text-[11px] font-medium gap-1 cursor-pointer ${
            !mobileShowPanel ? 'text-sky-400' : 'text-slate-400'
          }`}
        >
          <MapIcon className="w-4 h-4" aria-hidden="true" />
          <span>Mapa</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('chat');
            setMobileShowPanel(true);
          }}
          className={`flex flex-col items-center justify-center py-2.5 text-[11px] font-medium gap-1 cursor-pointer ${
            mobileShowPanel && activeTab === 'chat'
              ? 'text-sky-400'
              : 'text-slate-400'
          }`}
        >
          <MessageSquare className="w-4 h-4" aria-hidden="true" />
          <span>Asistente</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('ficha');
            setMobileShowPanel(true);
          }}
          className={`flex flex-col items-center justify-center py-2.5 text-[11px] font-medium gap-1 cursor-pointer ${
            mobileShowPanel && activeTab === 'ficha'
              ? 'text-sky-400'
              : 'text-slate-400'
          }`}
        >
          <FileText className="w-4 h-4" aria-hidden="true" />
          <span>Ficha</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('ranking');
            setMobileShowPanel(true);
          }}
          className={`flex flex-col items-center justify-center py-2.5 text-[11px] font-medium gap-1 cursor-pointer ${
            mobileShowPanel && activeTab === 'ranking'
              ? 'text-sky-400'
              : 'text-slate-400'
          }`}
        >
          <BarChart3 className="w-4 h-4" aria-hidden="true" />
          <span>Ranking</span>
        </button>
      </nav>
    </div>
  );
}
