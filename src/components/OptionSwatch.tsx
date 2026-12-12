import type { OpcionConectividad } from '../../shared/types.ts';

export interface OptionMetadata {
  shortLabel: string;
  fullLabel: string;
  criteriaSummary: string;
  criteriaDetail: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  radius: number;
}

export const OPTION_META: Record<OpcionConectividad, OptionMetadata> = {
  A1: {
    shortLabel: 'A1 · 4G garant.',
    fullLabel: 'A1 · Internet móvil (4G garantizado)',
    criteriaSummary: '4G garantizado ≥ 50 %',
    criteriaDetail:
      'Se evalúa internet móvil 4G directo porque el centro poblado tiene cobertura garantizada en ≥ 50 % del área; falta medir la señal real dentro del colegio.',
    fill: '#1E3A8A',
    stroke: '#60A5FA',
    strokeWidth: 1.2,
    radius: 5.5,
  },
  A2: {
    shortLabel: 'A2 · 4G adicional',
    fullLabel: 'A2 · Internet móvil (4G en capacidad adicional)',
    criteriaSummary: '4G ≥ 50 % con capacidad adicional',
    criteriaDetail:
      'Alcanza ≥ 50 % de cobertura solo al sumar capacidad adicional de red (CAR); por ser capacidad variable, requiere medición presencial en el colegio.',
    fill: '#7DB3F5',
    stroke: '#1E3A8A',
    strokeWidth: 0.9,
    radius: 5.5,
  },
  B: {
    shortLabel: 'B · Radioenlace',
    fullLabel: 'B · Radioenlace (4G cercano ≤ 15 km)',
    criteriaSummary: 'Pueblo con 4G a ≤ 15 km',
    criteriaDetail:
      'Se recomienda conexión por radioenlace porque el colegio no cuenta con 4G suficiente, pero se encuentra a ≤ 15 km de otro centro poblado con cobertura 4G; requiere verificar línea de vista y perfil del terreno.',
    fill: '#E8742A',
    stroke: '#FDBA74',
    strokeWidth: 0.9,
    radius: 5.5,
  },
  C: {
    shortLabel: 'C · Satélite',
    fullLabel: 'C · Satélite',
    criteriaSummary: 'Sin 4G propio ni a ≤ 15 km',
    criteriaDetail:
      'Se recomienda conexión satelital porque no tiene cobertura 4G suficiente ni ningún pueblo cercano con 4G dentro de 15 km; verificar suministro eléctrico o necesidad de kit solar.',
    fill: '#FFFFFF',
    stroke: '#4A1D0A',
    strokeWidth: 2.5,
    radius: 5.5,
  },
  SD: {
    shortLabel: 'SD · Por confirmar',
    fullLabel: 'SD · Por confirmar (internet sin dato)',
    criteriaSummary: 'Sin dato de internet en Censo 2026',
    criteriaDetail:
      'Colegio por confirmar si tiene internet (no se suma a "sin internet"). En el mapa aparece en gris claro con el borde del color de la opción (A1, A2, B o C) que correspondería evaluar si se confirma que no tiene internet.',
    fill: '#E2E8F0',
    stroke: '#475569',
    strokeWidth: 2,
    radius: 5.5,
  },
  OK: {
    shortLabel: 'OK · Con internet',
    fullLabel: 'OK · Con internet activo',
    criteriaSummary: 'Internet activo registrado',
    criteriaDetail:
      'El colegio aparece en verde porque ya cuenta con servicio de internet activo registrado en el Censo Educativo 2026.',
    fill: '#22C55E',
    stroke: '#052E16',
    strokeWidth: 0.9,
    radius: 3.3,
  },
};

/** Border color for SD points encoded by opSdIdx: 1=A1, 2=A2, 3=B, 4=C */
export const OP_SD_BORDER_BY_CODE: Record<number, string> = {
  1: '#1E3A8A', // A1
  2: '#7DB3F5', // A2
  3: '#E8742A', // B
  4: '#4A1D0A', // C
};

export function OptionSwatch({
  opcion,
  size = 12,
}: {
  opcion: OpcionConectividad;
  size?: number;
}) {
  const meta = OPTION_META[opcion] ?? OPTION_META.SD;
  const isRingC = opcion === 'C';

  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 rounded-full"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: meta.fill,
        border: isRingC
          ? `3px solid ${meta.stroke}`
          : meta.strokeWidth > 0
            ? `2px solid ${meta.stroke}`
            : 'none',
      }}
    />
  );
}

export function PronatelNodeSwatch({
  red,
}: {
  red: 'DORSAL' | 'REGIONAL';
}) {
  if (red === 'DORSAL') {
    return (
      <span
        aria-hidden="true"
        className="inline-block shrink-0 w-[9px] h-[9px] bg-[#16A34A] border border-[#052E16]"
      />
    );
  }
  return (
    <svg
      aria-hidden="true"
      width="10"
      height="10"
      viewBox="0 0 10 10"
      className="inline-block shrink-0"
    >
      <polygon
        points="5,1 9.2,8.8 0.8,8.8"
        fill="#86EFAC"
        stroke="#14532D"
        strokeWidth="1.2"
      />
    </svg>
  );
}
