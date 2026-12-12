import { useEffect, useRef, useState } from 'react';
import { Search, X, Globe, MapPin } from 'lucide-react';
import type { SchoolSearchItem, SearchApiResponse } from '../../shared/types.ts';
import { parseApiJsonResponse } from '../utils/chatResponse.ts';
import { formatNumberEs } from '../utils/mapFilters.ts';
import { OptionSwatch } from './OptionSwatch.tsx';

interface SchoolSearchBarProps {
  selectedRegion: string;
  selectedProvincia: string;
  selectedDistrito: string;
  onSelectSchoolResult: (item: SchoolSearchItem) => void;
}

export function SchoolSearchBar({
  selectedRegion,
  selectedProvincia,
  selectedDistrito,
  onSelectSchoolResult,
}: SchoolSearchBarProps) {
  const [query, setQuery] = useState('');
  const [searchNational, setSearchNational] = useState(
    selectedRegion === 'Todo el Perú'
  );
  const [results, setResults] = useState<SchoolSearchItem[]>([]);
  const [totalMatches, setTotalMatches] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (selectedRegion === 'Todo el Perú') {
      setSearchNational(true);
    }
  }, [selectedRegion]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setTotalMatches(0);
      setError(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          q: trimmed,
          limite: '10',
        });
        if (!searchNational && selectedRegion !== 'Todo el Perú') {
          params.set('departamento', selectedRegion);
          if (selectedProvincia) {
            params.set('provincia', selectedProvincia);
          }
          if (selectedDistrito) {
            params.set('distrito', selectedDistrito);
          }
        } else {
          params.set('departamento', 'Todo el Perú');
        }

        const res = await fetch(`/api/buscar?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = await parseApiJsonResponse<SearchApiResponse>(res);
        setResults(data.resultados);
        setTotalMatches(data.total);
        setOpen(true);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error ? err.message : 'No se pudo completar la búsqueda.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 180);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, searchNational, selectedRegion, selectedProvincia, selectedDistrito]);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        containerRef.current &&
        target &&
        !containerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handlePick = (item: SchoolSearchItem) => {
    setOpen(false);
    onSelectSchoolResult(item);
  };

  const scopeLabel =
    searchNational || selectedRegion === 'Todo el Perú'
      ? 'Todo el Perú'
      : selectedDistrito || selectedProvincia || selectedRegion;

  return (
    <div
      ref={containerRef}
      className="no-print relative p-3 border-b border-white/10 bg-[#0B111E] shrink-0 z-30"
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label
          htmlFor="school-search-input"
          className="text-[11px] font-medium text-slate-300"
        >
          Buscador de colegios
        </label>
        {selectedRegion !== 'Todo el Perú' && (
          <button
            type="button"
            onClick={() => setSearchNational((v) => !v)}
            aria-pressed={searchNational}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-300 hover:text-sky-200 cursor-pointer whitespace-nowrap"
            title="Alternar entre buscar solo en el territorio seleccionado o en todo el Perú"
          >
            <Globe className="w-3 h-3" aria-hidden="true" />
            <span>
              {searchNational
                ? 'Buscando en todo el Perú'
                : `Solo en ${scopeLabel}`}
            </span>
          </button>
        )}
      </div>

      <div className="relative flex items-center">
        <Search
          className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id="school-search-input"
          type="text"
          role="searchbox"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim().length >= 2) {
              setOpen(true);
            }
          }}
          onFocus={() => {
            if (query.trim().length >= 2) setOpen(true);
          }}
          placeholder="Nombre, código local, pueblo o distrito..."
          autoComplete="off"
          className="w-full bg-slate-900 border border-white/15 rounded-lg pl-9 pr-8 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              setTotalMatches(0);
              setOpen(false);
            }}
            aria-label="Limpiar búsqueda de colegio"
            className="absolute right-2 p-1 text-slate-400 hover:text-white rounded cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Results Dropdown */}
      {open && query.trim().length >= 2 && (
        <div
          role="region"
          aria-label="Resultados de búsqueda de colegios"
          data-testid="search-results-dropdown"
          className="absolute left-3 right-3 top-full mt-1 max-h-[320px] overflow-y-auto bg-[#0F172A] border border-sky-400/30 rounded-lg shadow-2xl divide-y divide-white/10 z-50"
        >
          {loading ? (
            <div className="px-3 py-3 text-xs text-slate-300">
              Buscando colegios...
            </div>
          ) : error ? (
            <div className="px-3 py-3 text-xs text-red-300">{error}</div>
          ) : results.length === 0 ? (
            <div className="px-3 py-3 text-xs text-slate-300 space-y-2">
              <p>
                No se encontraron colegios para &ldquo;{query.trim()}&rdquo; en{' '}
                {scopeLabel}.
              </p>
              {!searchNational && selectedRegion !== 'Todo el Perú' && (
                <button
                  type="button"
                  onClick={() => setSearchNational(true)}
                  className="text-sky-300 hover:text-sky-200 font-medium cursor-pointer"
                >
                  Buscar en todo el Perú
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="px-3 py-1.5 bg-slate-900/80 text-[11px] text-slate-400 flex items-center justify-between">
                <span>
                  Mostrando {results.length} de {formatNumberEs(totalMatches)}{' '}
                  coincidencias
                </span>
                <span>{scopeLabel}</span>
              </div>
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handlePick(item)}
                  className="w-full text-left px-3 py-2.5 hover:bg-sky-500/15 transition-colors flex items-start justify-between gap-2.5 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <OptionSwatch opcion={item.opcion} size={9} />
                      <span className="text-xs font-medium text-slate-100 truncate">
                        {item.nombre}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 shrink-0 text-slate-500" aria-hidden="true" />
                      <span className="truncate">
                        Local {item.id} ·{' '}
                        {item.centro_poblado ? `${item.centro_poblado}, ` : ''}
                        {item.distrito} ({item.departamento})
                      </span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-mono-tabular text-slate-200 font-medium">
                      {formatNumberEs(item.alumnos)}
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      alumnos
                    </span>
                  </div>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
