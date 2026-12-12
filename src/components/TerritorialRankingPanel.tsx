import type {
  BrechaTerritorialResult,
  DiagnosticoUltimaMillaResult,
} from '../../shared/types.ts';
import { formatNumberEs } from '../utils/mapFilters.ts';
import { OptionSwatch } from './OptionSwatch.tsx';

interface TerritorialRankingPanelProps {
  brecha: BrechaTerritorialResult | null;
  diagnostico: DiagnosticoUltimaMillaResult | null;
  selectedSchoolId: string | null;
  loading: boolean;
  onSelectSchool: (id: string) => void;
}

export function TerritorialRankingPanel({
  brecha,
  diagnostico,
  selectedSchoolId,
  loading,
  onSelectSchool,
}: TerritorialRankingPanelProps) {
  if (loading && !brecha) {
    return (
      <div className="p-5 space-y-3">
        <div className="h-5 w-1/2 bg-slate-800 rounded animate-pulse" />
        <div className="h-24 bg-slate-800/60 rounded animate-pulse" />
        <div className="h-40 bg-slate-800/60 rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 overflow-y-auto h-full">
      {/* Option breakdown */}
      {brecha && (
        <section aria-labelledby="heading-opciones">
          <h2
            id="heading-opciones"
            className="text-xs font-semibold text-slate-300 mb-2.5"
          >
            Distribución de colegios sin internet ·{' '}
            {brecha.ambito.centro_poblado ||
              brecha.ambito.distrito ||
              brecha.ambito.provincia ||
              brecha.ambito.departamento}
          </h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-y border-white/10 py-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <OptionSwatch opcion="A1" size={9} />
                <span>A1 · 4G garant.</span>
              </span>
              <span className="font-mono-tabular text-slate-100">
                {formatNumberEs(brecha.por_opcion.A1)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <OptionSwatch opcion="A2" size={9} />
                <span>A2 · 4G adic.</span>
              </span>
              <span className="font-mono-tabular text-slate-100">
                {formatNumberEs(brecha.por_opcion.A2)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <OptionSwatch opcion="B" size={9} />
                <span>B · Radioenlace</span>
              </span>
              <span className="font-mono-tabular text-slate-100">
                {formatNumberEs(brecha.por_opcion.B)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <OptionSwatch opcion="C" size={9} />
                <span>C · Satélite</span>
              </span>
              <span className="font-mono-tabular text-slate-100">
                {formatNumberEs(brecha.por_opcion.C)}
              </span>
            </div>
            <div className="col-span-2 pt-1.5 mt-0.5 border-t border-white/10 flex items-center justify-between gap-2">
              <span className="text-slate-400">
                Fibra cercana (colegio ≤ 3 km o nodo ≤ 5 km)
              </span>
              <span className="font-mono-tabular text-sky-300 shrink-0">
                {formatNumberEs(brecha.con_fibra_cercana)}
              </span>
            </div>
          </div>

          <div className="mt-2.5 border border-white/10 bg-slate-900/50 rounded-lg px-3 py-2.5 text-xs space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-slate-200 font-medium">
                <OptionSwatch opcion="SD" size={9} />
                <span>Por confirmar (internet sin dato)</span>
              </span>
              <span
                data-testid="ranking-por-confirmar"
                className="font-mono-tabular font-semibold text-slate-100"
              >
                {formatNumberEs(brecha.por_confirmar)}
              </span>
            </div>
            {brecha.por_confirmar > 0 && (
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Opción estimada si no tienen internet: A1{' '}
                <span className="font-mono-tabular text-slate-300">
                  {formatNumberEs(brecha.por_confirmar_por_op_sd.A1)}
                </span>
                {' · '}A2{' '}
                <span className="font-mono-tabular text-slate-300">
                  {formatNumberEs(brecha.por_confirmar_por_op_sd.A2)}
                </span>
                {' · '}B{' '}
                <span className="font-mono-tabular text-slate-300">
                  {formatNumberEs(brecha.por_confirmar_por_op_sd.B)}
                </span>
                {' · '}C{' '}
                <span className="font-mono-tabular text-slate-300">
                  {formatNumberEs(brecha.por_confirmar_por_op_sd.C)}
                </span>
              </p>
            )}
          </div>
        </section>
      )}

      {/* Top 5 districts */}
      {brecha && brecha.top_5_distritos.length > 0 && (
        <section aria-labelledby="heading-distritos">
          <h2
            id="heading-distritos"
            className="text-xs font-semibold text-slate-300 mb-2"
          >
            Top 5 distritos por alumnos sin internet
          </h2>
          <div className="border border-white/10 rounded-lg overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-slate-900/80 text-slate-400 border-b border-white/10">
                <tr>
                  <th className="text-left font-medium px-3 py-2">Distrito</th>
                  <th className="text-right font-medium px-2 py-2">Colegios</th>
                  <th className="text-right font-medium px-3 py-2">Alumnos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {brecha.top_5_distritos.map((d) => (
                  <tr
                    key={`${d.departamento}-${d.provincia}-${d.distrito}`}
                    className="hover:bg-white/[0.03]"
                  >
                    <td className="px-3 py-2 text-slate-200">
                      <span className="font-medium block truncate max-w-[160px]">
                        {d.distrito}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {d.provincia}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-right font-mono-tabular text-slate-300">
                      {formatNumberEs(d.colegios_sin_internet)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono-tabular font-medium text-white">
                      {formatNumberEs(d.alumnos_sin_internet)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Prioritized Schools List */}
      {diagnostico && (
        <section aria-labelledby="heading-colegios-prio">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2
              id="heading-colegios-prio"
              className="text-xs font-semibold text-slate-300"
            >
              Colegios prioritarios sin internet
            </h2>
            <span className="text-[11px] text-slate-400 font-mono-tabular">
              Top {diagnostico.colegios.length}
            </span>
          </div>

          {diagnostico.colegios.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">
              No se registran colegios sin internet en este territorio.
            </p>
          ) : (
            <div className="divide-y divide-white/10 border border-white/10 rounded-lg overflow-hidden">
              {diagnostico.colegios.map((col) => {
                const isSelected = selectedSchoolId === col.id;
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => onSelectSchool(col.id)}
                    className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-500/15 text-white'
                        : 'hover:bg-white/[0.04] text-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <OptionSwatch opcion={col.opcion} size={9} />
                        <span className="text-xs font-medium truncate">
                          {col.nombre}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {col.distrito} · {col.opcion}
                        {col.luz === 0 ? ' · Sin electricidad' : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-mono-tabular font-medium text-white">
                        {formatNumberEs(col.alumnos)}
                      </span>
                      <span className="block text-[10px] text-slate-400">
                        alumnos
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
