import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Filter,
  Layers,
  ZapOff,
  Cable,
  RotateCcw,
  Info,
  X,
  Map as MapIcon,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type {
  CompactMapaMeta,
  CompactMapaTuple,
  CompactNodoTuple,
  OpcionConectividad,
} from '../../shared/types.ts';
import {
  ALL_OPTIONS,
  filterMapPoints,
  formatNumberEs,
  type MapFilterState,
} from '../utils/mapFilters.ts';
import {
  OP_SD_BORDER_BY_CODE,
  OPTION_META,
  OptionSwatch,
  PronatelNodeSwatch,
} from './OptionSwatch.tsx';

export type BasemapId = 'oscuro' | 'normal' | 'geografia' | 'satelite';

export const BASEMAP_OPTIONS: {
  id: BasemapId;
  label: string;
  description: string;
  isDarkSurface: boolean;
}[] = [
  {
    id: 'oscuro',
    label: 'Oscuro',
    description: 'Mapa base oscuro para resaltar prioridades',
    isDarkSurface: true,
  },
  {
    id: 'normal',
    label: 'Normal',
    description: 'Calles, avenidas y referencias urbanas (OpenStreetMap)',
    isDarkSurface: false,
  },
  {
    id: 'geografia',
    label: 'Geografía',
    description: 'Relieve, ríos y topografía del terreno',
    isDarkSurface: false,
  },
  {
    id: 'satelite',
    label: 'Satélite',
    description: 'Imagen satelital con vías y nombres de localidades',
    isDarkSurface: true,
  },
];

export interface MapFocusTarget {
  id: string;
  lat: number | null;
  lon: number | null;
  zoom?: number;
  seq: number;
}

export interface SelectedSchoolFiberLink {
  schoolLat: number;
  schoolLon: number;
  nodeLat: number;
  nodeLon: number;
  nodeRed: 'DORSAL' | 'REGIONAL';
  nodeLabel: string;
  km: number | null;
}

interface PeruConnectivityMapProps {
  departamentos: string[];
  provincias: string[];
  distritos: string[];
  puntos: CompactMapaTuple[];
  meta: CompactMapaMeta[];
  nodos: CompactNodoTuple[];
  loading: boolean;
  filters: MapFilterState;
  availableProvincias: string[];
  availableDistritos: string[];
  availableCentrosPoblados: string[];
  centroPobladoIds: Set<string> | null;
  selectedSchoolId: string | null;
  selectedSchoolFiberLink: SelectedSchoolFiberLink | null;
  focusTarget: MapFocusTarget | null;
  onChangeRegion: (nextRegion: string) => void;
  onChangeFilters: (next: MapFilterState) => void;
  onSelectSchool: (id: string) => void;
}

interface DrawnPoint {
  x: number;
  y: number;
  id: string;
  hitRadius: number;
}

interface DrawnNode {
  x: number;
  y: number;
  nodo: CompactNodoTuple;
  hitRadius: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function mountBasemapLayers(
  basemapGroup: L.LayerGroup,
  basemap: BasemapId,
  cartoDarkAvailable: boolean
) {
  basemapGroup.clearLayers();

  if (basemap === 'normal') {
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxNativeZoom: 19,
      maxZoom: 19,
    }).addTo(basemapGroup);
    return;
  }

  if (basemap === 'geografia') {
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '&copy; Esri, TomTom, Garmin, FAO, NOAA, USGS',
        maxNativeZoom: 17,
        maxZoom: 19,
      }
    ).addTo(basemapGroup);
    return;
  }

  if (basemap === 'satelite') {
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '&copy; Esri, Maxar, Earthstar Geographics',
        maxNativeZoom: 17,
        maxZoom: 19,
      }
    ).addTo(basemapGroup);
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 17,
        maxZoom: 19,
      }
    ).addTo(basemapGroup);
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 17,
        maxZoom: 19,
      }
    ).addTo(basemapGroup);
    return;
  }

  if (cartoDarkAvailable) {
    L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxNativeZoom: 19,
        maxZoom: 19,
      }
    ).addTo(basemapGroup);
  } else {
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap contributors',
        maxNativeZoom: 16,
        maxZoom: 19,
      }
    ).addTo(basemapGroup);
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 16,
        maxZoom: 19,
      }
    ).addTo(basemapGroup);
  }
}

export function PeruConnectivityMap({
  departamentos,
  provincias,
  distritos,
  puntos,
  meta,
  nodos,
  loading,
  filters,
  availableProvincias,
  availableDistritos,
  availableCentrosPoblados,
  centroPobladoIds,
  selectedSchoolId,
  selectedSchoolFiberLink,
  focusTarget,
  onChangeRegion,
  onChangeFilters,
  onSelectSchool,
}: PeruConnectivityMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const basemapGroupRef = useRef<L.LayerGroup | null>(null);
  const cartoDarkOkRef = useRef<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawnPointsRef = useRef<DrawnPoint[]>([]);
  const drawnNodesRef = useRef<DrawnNode[]>([]);
  const lastTerritorioKeyRef = useRef<string>('');
  const lastFocusSeqRef = useRef<number>(0);
  const legendWrapperRef = useRef<HTMLDivElement | null>(null);

  const [basemap, setBasemap] = useState<BasemapId>('oscuro');
  const [showDorsalNodes, setShowDorsalNodes] = useState(true);
  const [showRegionalNodes, setShowRegionalNodes] = useState(true);
  const [menuOpen, setMenuOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [legendExpanded, setLegendExpanded] = useState(true);
  const [hoveredOption, setHoveredOption] = useState<OpcionConectividad | null>(
    null
  );
  const [pinnedTooltip, setPinnedTooltip] = useState<
    OpcionConectividad | 'ALL' | null
  >(null);

  const activeTooltip = pinnedTooltip ?? hoveredOption;

  const onSelectSchoolRef = useRef(onSelectSchool);
  onSelectSchoolRef.current = onSelectSchool;

  const { dorsalCount, regionalCount } = useMemo(() => {
    let d = 0;
    let r = 0;
    for (let i = 0; i < nodos.length; i++) {
      if (nodos[i][2] === 'DORSAL') d += 1;
      else r += 1;
    }
    return { dorsalCount: d, regionalCount: r };
  }, [nodos]);

  const filtered = useMemo(
    () =>
      filterMapPoints(
        departamentos,
        provincias,
        distritos,
        puntos,
        meta,
        filters,
        filters.centroPoblado ? centroPobladoIds : undefined
      ),
    [departamentos, provincias, distritos, puntos, meta, filters, centroPobladoIds]
  );

  const renderStateRef = useRef({
    puntos,
    meta,
    nodos,
    visibleIndices: filtered.visibleIndices,
    selectedSchoolId,
    selectedSchoolFiberLink,
    showDorsalNodes,
    showRegionalNodes,
    basemap,
  });
  renderStateRef.current = {
    puntos,
    meta,
    nodos,
    visibleIndices: filtered.visibleIndices,
    selectedSchoolId,
    selectedSchoolFiberLink,
    showDorsalNodes,
    showRegionalNodes,
    basemap,
  };

  const drawPointsRef = useRef<() => void>(() => {});
  drawPointsRef.current = () => {
    const map = mapRef.current;
    const canvas = canvasRef.current;
    if (!map || !canvas) return;

    const size = map.getSize();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(1, Math.floor(size.x * dpr));
    const targetH = Math.max(1, Math.floor(size.y * dpr));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      canvas.style.width = `${size.x}px`;
      canvas.style.height = `${size.y}px`;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.x, size.y);

    const {
      puntos: pts,
      meta: metaList,
      nodos: nodeList,
      visibleIndices,
      selectedSchoolId: selId,
      selectedSchoolFiberLink: fiberLink,
      showDorsalNodes: drawDorsal,
      showRegionalNodes: drawRegional,
      basemap: currentBasemap,
    } = renderStateRef.current;

    const isSatellite = currentBasemap === 'satelite';
    const isLightMap =
      currentBasemap === 'normal' || currentBasemap === 'geografia';

    const okIndices: number[] = [];
    const priorityIndices: number[] = [];
    for (let k = 0; k < visibleIndices.length; k++) {
      const idx = visibleIndices[k];
      if (pts[idx][2] === 'OK') {
        okIndices.push(idx);
      } else {
        priorityIndices.push(idx);
      }
    }

    const zoom = map.getZoom();
    const zoomScale = zoom <= 6 ? 0.78 : zoom <= 8 ? 0.92 : 1;

    const drawn: DrawnPoint[] = [];
    const drawnNodes: DrawnNode[] = [];
    const pad = 16;
    const maxW = size.x + pad;
    const maxH = size.y + pad;

    let selectedPt: { x: number; y: number } | null = null;

    const drawBatch = (batch: number[], isOkBatch: boolean) => {
      for (let i = 0; i < batch.length; i++) {
        const idx = batch[i];
        const [lat, lon, op, id] = pts[idx];
        const pt = map.latLngToContainerPoint([lat, lon]);
        const x = pt.x;
        const y = pt.y;

        if (id === selId) {
          selectedPt = { x, y };
        }

        if (x < -pad || y < -pad || x > maxW || y > maxH) continue;

        const style = OPTION_META[op] ?? OPTION_META.SD;
        const r = Math.max(2.2, style.radius * zoomScale);

        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);

        if (isOkBatch) {
          ctx.fillStyle = isLightMap
            ? 'rgba(22, 163, 74, 0.84)'
            : 'rgba(34, 197, 94, 0.85)';
          ctx.fill();
          ctx.lineWidth = Math.max(0.8, 0.9 * zoomScale);
          ctx.strokeStyle = isSatellite
            ? 'rgba(240, 253, 244, 0.9)'
            : 'rgba(5, 46, 22, 0.78)';
          ctx.stroke();
        } else if (op === 'SD') {
          const opSdCode = metaList[idx]?.[7] ?? 0;
          const borderColor = OP_SD_BORDER_BY_CODE[opSdCode] ?? style.stroke;
          ctx.fillStyle = '#E2E8F0';
          ctx.fill();
          ctx.lineWidth = Math.max(1.5, 2 * zoomScale);
          ctx.strokeStyle = borderColor;
          ctx.stroke();
        } else if (op === 'C') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.lineWidth = Math.max(1.5, style.strokeWidth * zoomScale);
          ctx.strokeStyle = style.stroke;
          ctx.stroke();
        } else {
          ctx.fillStyle = style.fill;
          ctx.globalAlpha = 0.94;
          ctx.fill();
          ctx.globalAlpha = 1;
          if (style.strokeWidth > 0 || isLightMap || isSatellite) {
            ctx.lineWidth = Math.max(
              isLightMap || isSatellite ? 1.1 : 0.8,
              style.strokeWidth * zoomScale
            );
            ctx.strokeStyle = isSatellite ? '#FFFFFF' : style.stroke;
            ctx.stroke();
          }
        }

        drawn.push({
          x,
          y,
          id,
          hitRadius: Math.max(r + 6, 11),
        });
      }
    };

    drawBatch(okIndices, true);
    drawBatch(priorityIndices, false);

    // Draw PRONATEL nodes ON TOP of schools: Regional (6 px light-green triangle), then Dorsal (7 px dark-green square)
    if (drawRegional && nodeList.length > 0) {
      const triSize = 6;
      const half = triSize / 2;
      const h = triSize;
      for (let i = 0; i < nodeList.length; i++) {
        const nodo = nodeList[i];
        if (nodo[2] !== 'REGIONAL') continue;
        const pt = map.latLngToContainerPoint([nodo[0], nodo[1]]);
        if (pt.x < -pad || pt.y < -pad || pt.x > maxW || pt.y > maxH) continue;

        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - h * 0.58);
        ctx.lineTo(pt.x + half, pt.y + h * 0.42);
        ctx.lineTo(pt.x - half, pt.y + h * 0.42);
        ctx.closePath();
        ctx.fillStyle = '#86EFAC';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#14532D';
        ctx.stroke();

        drawnNodes.push({ x: pt.x, y: pt.y, nodo, hitRadius: 9 });
      }
    }

    if (drawDorsal && nodeList.length > 0) {
      const sqSize = 7;
      const half = sqSize / 2;
      for (let i = 0; i < nodeList.length; i++) {
        const nodo = nodeList[i];
        if (nodo[2] !== 'DORSAL') continue;
        const pt = map.latLngToContainerPoint([nodo[0], nodo[1]]);
        if (pt.x < -pad || pt.y < -pad || pt.x > maxW || pt.y > maxH) continue;

        ctx.fillStyle = '#16A34A';
        ctx.fillRect(pt.x - half, pt.y - half, sqSize, sqSize);
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#052E16';
        ctx.strokeRect(pt.x - half, pt.y - half, sqSize, sqSize);

        drawnNodes.push({ x: pt.x, y: pt.y, nodo, hitRadius: 10 });
      }
    }

    // Dashed line from selected school to its nearest PRONATEL fiber node + highlight ring on node
    if (fiberLink) {
      const sPt = map.latLngToContainerPoint([
        fiberLink.schoolLat,
        fiberLink.schoolLon,
      ]);
      const nPt = map.latLngToContainerPoint([
        fiberLink.nodeLat,
        fiberLink.nodeLon,
      ]);

      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([7, 5]);
      ctx.moveTo(sPt.x, sPt.y);
      ctx.lineTo(nPt.x, nPt.y);
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = isLightMap
        ? 'rgba(15, 23, 42, 0.55)'
        : 'rgba(2, 6, 23, 0.75)';
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#22C55E';
      ctx.stroke();
      ctx.restore();

      // Highlight nearest node prominently
      ctx.beginPath();
      ctx.arc(nPt.x, nPt.y, 11, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(34, 197, 94, 0.28)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#16A34A';
      ctx.stroke();

      if (fiberLink.nodeRed === 'DORSAL') {
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(nPt.x - 4.5, nPt.y - 4.5, 9, 9);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeRect(nPt.x - 4.5, nPt.y - 4.5, 9, 9);
      } else {
        ctx.beginPath();
        ctx.moveTo(nPt.x, nPt.y - 5.2);
        ctx.lineTo(nPt.x + 4.8, nPt.y + 3.8);
        ctx.lineTo(nPt.x - 4.8, nPt.y + 3.8);
        ctx.closePath();
        ctx.fillStyle = '#86EFAC';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#14532D';
        ctx.stroke();
      }
    }

    if (selectedPt) {
      const sp = selectedPt as { x: number; y: number };
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 11.5, 0, Math.PI * 2);
      ctx.fillStyle = isLightMap
        ? 'rgba(2, 132, 199, 0.24)'
        : 'rgba(56, 189, 248, 0.24)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = isLightMap ? '#0284C7' : '#38BDF8';
      ctx.stroke();
    }

    drawnPointsRef.current = drawn;
    drawnNodesRef.current = drawnNodes;
  };

  // Initialize Leaflet map once with preferCanvas: true, zoom at topright, and fast Canvas overlay
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [-9.2, -75.0],
      zoom: 5,
      preferCanvas: true,
      zoomControl: false,
      minZoom: 4,
      maxZoom: 19,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);

    const basemapGroup = L.layerGroup().addTo(map);
    basemapGroupRef.current = basemapGroup;

    let disposed = false;
    Promise.all([
      fetch('https://a.basemaps.cartocdn.com/dark_all/6/18/33.png').then((r) =>
        r.ok ? r.blob() : null
      ),
      fetch('https://a.basemaps.cartocdn.com/dark_all/6/32/21.png').then((r) =>
        r.ok ? r.blob() : null
      ),
    ])
      .then(([b1, b2]) => {
        if (disposed) return;
        const ok = Boolean(b1 && b2 && b1.size !== b2.size && b1.size > 1500);
        cartoDarkOkRef.current = ok;
        if (renderStateRef.current.basemap === 'oscuro') {
          mountBasemapLayers(basemapGroup, 'oscuro', ok);
        }
      })
      .catch(() => {
        if (!disposed) {
          cartoDarkOkRef.current = false;
          if (renderStateRef.current.basemap === 'oscuro') {
            mountBasemapLayers(basemapGroup, 'oscuro', false);
          }
        }
      });

    const canvas = document.createElement('canvas');
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.zIndex = '400';
    canvas.style.pointerEvents = 'none';
    map.getContainer().appendChild(canvas);
    canvasRef.current = canvas;

    const findHitNode = (px: number, py: number): DrawnNode | null => {
      const list = drawnNodesRef.current;
      let best: DrawnNode | null = null;
      let bestDistSq = Infinity;
      for (let i = list.length - 1; i >= 0; i--) {
        const nd = list[i];
        const dx = nd.x - px;
        const dy = nd.y - py;
        const dSq = dx * dx + dy * dy;
        if (dSq <= nd.hitRadius * nd.hitRadius && dSq < bestDistSq) {
          best = nd;
          bestDistSq = dSq;
        }
      }
      return best;
    };

    const findHitPoint = (px: number, py: number): DrawnPoint | null => {
      const list = drawnPointsRef.current;
      let best: DrawnPoint | null = null;
      let bestDistSq = Infinity;
      for (let i = list.length - 1; i >= 0; i--) {
        const pt = list[i];
        const dx = pt.x - px;
        const dy = pt.y - py;
        const dSq = dx * dx + dy * dy;
        if (dSq <= pt.hitRadius * pt.hitRadius && dSq < bestDistSq) {
          best = pt;
          bestDistSq = dSq;
        }
      }
      return best;
    };

    map.on('click', (e: L.LeafletMouseEvent) => {
      const hitNode = findHitNode(e.containerPoint.x, e.containerPoint.y);
      if (hitNode) {
        const [lat, lon, red, tipoNodo, localidad, distrito] = hitNode.nodo;
        const redLabel =
          red === 'DORSAL'
            ? 'Red Nacional (Dorsal)'
            : 'Red Regional';
        const lugarMostrar = localidad.trim() || distrito.trim() || 'Sin dato';
        const html = `
          <div style="font-family:DM Sans,system-ui,sans-serif;font-size:12px;line-height:1.4;color:#0f172a;min-width:170px;">
            <div style="font-weight:700;color:#15803d;margin-bottom:4px;">${escapeHtml(redLabel)}</div>
            <div><strong>Tipo:</strong> ${escapeHtml(tipoNodo || 'Sin dato')}</div>
            <div><strong>Localidad:</strong> ${escapeHtml(lugarMostrar)}</div>
            <div><strong>Distrito:</strong> ${escapeHtml(distrito || 'Sin dato')}</div>
          </div>
        `;
        L.popup({ closeButton: true, offset: [0, -4] })
          .setLatLng([lat, lon])
          .setContent(html)
          .openOn(map);
        return;
      }

      const hit = findHitPoint(e.containerPoint.x, e.containerPoint.y);
      if (hit) {
        onSelectSchoolRef.current(hit.id);
      }
    });

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      const hitNode = findHitNode(e.containerPoint.x, e.containerPoint.y);
      const hit = hitNode ?? findHitPoint(e.containerPoint.x, e.containerPoint.y);
      map.getContainer().style.cursor = hit ? 'pointer' : '';
    });

    const handleRedraw = () => drawPointsRef.current();
    map.on('move zoom viewreset resize', handleRedraw);

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
      drawPointsRef.current();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      disposed = true;
      resizeObserver.disconnect();
      map.off('move zoom viewreset resize', handleRedraw);
      canvas.remove();
      map.remove();
      mapRef.current = null;
      basemapGroupRef.current = null;
      canvasRef.current = null;
      drawnPointsRef.current = [];
      drawnNodesRef.current = [];
    };
  }, []);

  useEffect(() => {
    const group = basemapGroupRef.current;
    if (!group) return;
    mountBasemapLayers(group, basemap, cartoDarkOkRef.current);
    drawPointsRef.current();
  }, [basemap]);

  // Fit bounds when region/district/centro poblado changes, or pan/zoom to explicit search focusTarget
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const focusApplied =
      focusTarget &&
      focusTarget.seq !== lastFocusSeqRef.current &&
      focusTarget.lat !== null &&
      focusTarget.lon !== null;

    const territorioKey = `${filters.departamento}|${filters.provincia}|${filters.distrito}|${filters.centroPoblado}`;

    if (focusApplied && focusTarget) {
      lastFocusSeqRef.current = focusTarget.seq;
      lastTerritorioKeyRef.current = territorioKey;
      map.setView(
        [focusTarget.lat!, focusTarget.lon!],
        Math.max(map.getZoom(), focusTarget.zoom ?? 14),
        {
          animate: true,
        }
      );
    } else if (filtered.bounds && lastTerritorioKeyRef.current !== territorioKey) {
      lastTerritorioKeyRef.current = territorioKey;
      const maxZoom = filters.centroPoblado
        ? 15
        : filters.distrito
          ? 13
          : filters.provincia
            ? 12
            : 11;
      map.fitBounds(filtered.bounds, {
        padding: [36, 36],
        maxZoom,
        animate: false,
      });
    }

    drawPointsRef.current();
  }, [
    filtered,
    nodos,
    selectedSchoolId,
    selectedSchoolFiberLink,
    showDorsalNodes,
    showRegionalNodes,
    filters.departamento,
    filters.provincia,
    filters.distrito,
    filters.centroPoblado,
    focusTarget,
  ]);

  // Close pinned legend tooltip on Escape or outside tap/click
  useEffect(() => {
    if (!pinnedTooltip) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPinnedTooltip(null);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        legendWrapperRef.current &&
        target &&
        !legendWrapperRef.current.contains(target)
      ) {
        setPinnedTooltip(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [pinnedTooltip]);

  const toggleOption = (op: OpcionConectividad) => {
    onChangeFilters({
      ...filters,
      opcionesActivas: {
        ...filters.opcionesActivas,
        [op]: !filters.opcionesActivas[op],
      },
    });
  };

  const resetAllFilters = () => {
    onChangeFilters({
      ...filters,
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
    });
  };

  const hasCustomFilters =
    Boolean(filters.provincia) ||
    Boolean(filters.distrito) ||
    Boolean(filters.centroPoblado) ||
    filters.soloSinElectricidad ||
    filters.soloFibraCercana ||
    ALL_OPTIONS.some((op) => !filters.opcionesActivas[op]);

  const currentBasemapMeta =
    BASEMAP_OPTIONS.find((b) => b.id === basemap) ?? BASEMAP_OPTIONS[0];

  const legendScopeLabel =
    filters.centroPoblado ||
    filters.distrito ||
    filters.provincia ||
    filters.departamento;

  return (
    <div
      className={`relative flex-1 min-h-[360px] lg:min-h-0 overflow-hidden ${
        currentBasemapMeta.isDarkSurface ? 'bg-[#090D16]' : 'bg-[#E2E8F0]'
      }`}
      data-testid="map-container"
      data-visible-count={filtered.visibleIndices.length}
      data-basemap={basemap}
      data-dorsal-count={showDorsalNodes ? dorsalCount : 0}
      data-regional-count={showRegionalNodes ? regionalCount : 0}
    >
      {/* Leaflet Canvas Surface */}
      <div
        ref={containerRef}
        className="w-full h-full min-h-[360px]"
        aria-label="Mapa interactivo de conectividad escolar del Perú"
      />

      {/* Left Floating Control Menu: Región + Filtro Avanzado + Filtros + Tipo de Mapa */}
      <aside
        aria-label="Menú de control del mapa"
        className="no-print absolute top-3 left-3 z-[540] w-[274px] max-w-[calc(100vw-68px)]"
      >
        {!menuOpen ? (
          <button
            type="button"
            onClick={() => {
              setMenuOpen(true);
              if (window.innerWidth < 640) {
                setLegendExpanded(false);
                setPinnedTooltip(null);
              }
            }}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium bg-[#0B111E]/95 backdrop-blur-md border border-white/15 text-slate-100 rounded-lg shadow-xl hover:bg-slate-900 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
            <span>Filtros y mapa · {filters.departamento}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </button>
        ) : (
          <div className="bg-[#0B111E]/94 backdrop-blur-md border border-white/15 rounded-lg shadow-2xl text-xs max-h-[calc(100dvh-195px)] lg:max-h-[calc(100dvh-160px)] flex flex-col overflow-hidden">
            {/* Menu Header */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/10 shrink-0">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-100">
                <Filter className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                <span>Filtros y capas</span>
              </span>
              <div className="flex items-center gap-1.5">
                {hasCustomFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium text-sky-300 hover:text-white rounded hover:bg-white/10 cursor-pointer"
                    aria-label="Restablecer todos los filtros"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Limpiar</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="p-1 text-slate-400 hover:text-white rounded hover:bg-white/10 cursor-pointer"
                  aria-label="Ocultar menú de filtros y mapa"
                >
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="p-3 space-y-3 overflow-y-auto">
              {/* Departamento + Filtro Avanzado (Provincia -> Distrito -> Centro Poblado) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="region-select"
                    className="text-[11px] font-medium text-slate-300"
                  >
                    Departamento
                  </label>
                  <button
                    type="button"
                    onClick={() => setAdvancedOpen((v) => !v)}
                    aria-expanded={advancedOpen}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                      advancedOpen ||
                      filters.provincia ||
                      filters.distrito ||
                      filters.centroPoblado
                        ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
                        : 'text-slate-300 border-white/15 hover:bg-white/10'
                    }`}
                  >
                    <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
                    <span>Filtro avanzado</span>
                  </button>
                </div>

                <select
                  id="region-select"
                  value={filters.departamento}
                  onChange={(e) => onChangeRegion(e.target.value)}
                  className="w-full bg-[#111827] border border-white/15 rounded-md px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-400 cursor-pointer"
                >
                  <option value="Todo el Perú">Todo el Perú</option>
                  {departamentos.map((dpto) => {
                    const label =
                      dpto.charAt(0).toUpperCase() + dpto.slice(1).toLowerCase();
                    const value = dpto === 'LORETO' ? 'Loreto' : dpto;
                    return (
                      <option key={dpto} value={value}>
                        {label}
                      </option>
                    );
                  })}
                </select>

                {/* Collapsible Advanced Territorial Filters */}
                {advancedOpen && (
                  <div className="p-2.5 rounded-md bg-slate-900/80 border border-white/10 space-y-2">
                    <div>
                      <label
                        htmlFor="provincia-select"
                        className="block text-[11px] font-medium text-slate-300 mb-1"
                      >
                        Provincia
                      </label>
                      <select
                        id="provincia-select"
                        disabled={filters.departamento === 'Todo el Perú'}
                        value={filters.provincia}
                        onChange={(e) =>
                          onChangeFilters({
                            ...filters,
                            provincia: e.target.value,
                            distrito: '',
                            centroPoblado: '',
                          })
                        }
                        className="w-full bg-[#0B111E] border border-white/15 rounded-md px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-400 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {filters.departamento === 'Todo el Perú' ? (
                          <option value="">Selecciona un departamento primero</option>
                        ) : (
                          <>
                            <option value="">
                              Todas las provincias ({availableProvincias.length})
                            </option>
                            {availableProvincias.map((prov) => (
                              <option key={prov} value={prov}>
                                {prov}
                              </option>
                            ))}
                          </>
                        )}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="distrito-select"
                        className="block text-[11px] font-medium text-slate-300 mb-1"
                      >
                        Distrito
                      </label>
                      <select
                        id="distrito-select"
                        value={filters.distrito}
                        onChange={(e) =>
                          onChangeFilters({
                            ...filters,
                            distrito: e.target.value,
                            centroPoblado: '',
                          })
                        }
                        className="w-full bg-[#0B111E] border border-white/15 rounded-md px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-400 cursor-pointer"
                      >
                        <option value="">
                          Todos los distritos ({availableDistritos.length})
                        </option>
                        {availableDistritos.map((dist) => (
                          <option key={dist} value={dist}>
                            {dist}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="cp-select"
                        className="block text-[11px] font-medium text-slate-300 mb-1"
                      >
                        Centro poblado
                      </label>
                      <select
                        id="cp-select"
                        value={filters.centroPoblado}
                        onChange={(e) =>
                          onChangeFilters({
                            ...filters,
                            centroPoblado: e.target.value,
                          })
                        }
                        className="w-full bg-[#0B111E] border border-white/15 rounded-md px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-sky-400 cursor-pointer"
                      >
                        <option value="">
                          Todos los centros poblados ({availableCentrosPoblados.length})
                        </option>
                        {availableCentrosPoblados.map((cp) => (
                          <option key={cp} value={cp}>
                            {cp}
                          </option>
                        ))}
                      </select>
                      <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                        El filtro por centro poblado aplica a colegios sin internet con ficha registrada.
                      </p>
                    </div>

                    {(filters.provincia || filters.distrito || filters.centroPoblado) && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeFilters({
                            ...filters,
                            provincia: '',
                            distrito: '',
                            centroPoblado: '',
                          })
                        }
                        className="w-full py-1 text-[11px] font-medium text-sky-300 hover:text-white bg-white/5 hover:bg-white/10 rounded cursor-pointer"
                      >
                        Limpiar provincia, distrito y centro poblado
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Connectivity Option & Attribute Filters */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                <p className="text-[11px] font-medium text-slate-300">
                  Opciones y condiciones
                </p>
                <div className="grid grid-cols-3 gap-1">
                  {ALL_OPTIONS.map((op) => {
                    const active = filters.opcionesActivas[op];
                    return (
                      <button
                        key={op}
                        type="button"
                        onClick={() => toggleOption(op)}
                        aria-pressed={active}
                        title={OPTION_META[op].fullLabel}
                        className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                          active
                            ? 'bg-slate-800 text-slate-100 border border-white/15'
                            : 'bg-transparent text-slate-500 border border-white/5 hover:text-slate-300'
                        }`}
                      >
                        <OptionSwatch opcion={op} size={8} />
                        <span>{op}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeFilters({
                        ...filters,
                        soloSinElectricidad: !filters.soloSinElectricidad,
                      })
                    }
                    aria-pressed={filters.soloSinElectricidad}
                    className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      filters.soloSinElectricidad
                        ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                        : 'text-slate-300 bg-slate-900/50 border border-white/10 hover:bg-slate-800/60'
                    }`}
                  >
                    <ZapOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Solo sin electricidad</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onChangeFilters({
                        ...filters,
                        soloFibraCercana: !filters.soloFibraCercana,
                      })
                    }
                    aria-pressed={filters.soloFibraCercana}
                    className={`w-full flex items-start gap-2 px-2.5 py-1.5 text-left text-[11px] leading-snug font-medium rounded-md transition-colors cursor-pointer ${
                      filters.soloFibraCercana
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                        : 'text-slate-300 bg-slate-900/50 border border-white/10 hover:bg-slate-800/60'
                    }`}
                  >
                    <Cable className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      Fibra cercana (colegio vecino ≤ 3 km o nodo del Estado ≤ 5 km)
                    </span>
                  </button>
                </div>
              </div>

              {/* PRONATEL Fiber Nodes Layer Toggles (ON by default) */}
              <div className="pt-2 border-t border-white/10 space-y-1.5">
                <p className="text-[11px] font-medium text-slate-300">
                  Nodos de fibra del Estado (PRONATEL)
                </p>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setShowDorsalNodes((v) => !v)}
                    aria-pressed={showDorsalNodes}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                      showDorsalNodes
                        ? 'bg-emerald-500/15 text-emerald-100 border border-emerald-500/40'
                        : 'text-slate-400 bg-slate-900/40 border border-white/10 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <PronatelNodeSwatch red="DORSAL" />
                      <span className="truncate">Nodos Red Nacional (Dorsal)</span>
                    </span>
                    <span className="font-mono-tabular text-[10px] text-emerald-300 shrink-0">
                      {formatNumberEs(dorsalCount)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowRegionalNodes((v) => !v)}
                    aria-pressed={showRegionalNodes}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                      showRegionalNodes
                        ? 'bg-emerald-500/15 text-emerald-100 border border-emerald-400/35'
                        : 'text-slate-400 bg-slate-900/40 border border-white/10 hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <PronatelNodeSwatch red="REGIONAL" />
                      <span className="truncate">Nodos Red Regional</span>
                    </span>
                    <span className="font-mono-tabular text-[10px] text-emerald-200 shrink-0">
                      {formatNumberEs(regionalCount)}
                    </span>
                  </button>
                </div>
              </div>

              {/* Basemap Layer Switcher */}
              <div className="pt-2 border-t border-white/10 space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                  <MapIcon className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                  <span>Tipo de mapa</span>
                </p>
                <div
                  role="group"
                  aria-label="Capas del mapa base"
                  className="grid grid-cols-2 gap-1"
                >
                  {BASEMAP_OPTIONS.map((layer) => {
                    const active = basemap === layer.id;
                    return (
                      <button
                        key={layer.id}
                        type="button"
                        onClick={() => setBasemap(layer.id)}
                        aria-pressed={active}
                        title={layer.description}
                        className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                          active
                            ? 'bg-sky-500 text-slate-950'
                            : 'text-slate-300 bg-slate-900/60 border border-white/10 hover:text-white hover:bg-slate-800/60'
                        }`}
                      >
                        {layer.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Bottom-Right Compact Legend + Floating Tooltip Above Legend (PC & Mobile) */}
      <div
        ref={legendWrapperRef}
        className={`no-print absolute bottom-6 right-3 z-[500] w-[275px] max-w-[calc(100vw-24px)] ${
          menuOpen ? 'hidden sm:block' : 'block'
        }`}
      >
        {/* Floating Explanatory Tooltip Anchored Above Legend */}
        {activeTooltip && (
          <div
            role="tooltip"
            data-testid="legend-tooltip"
            className="absolute bottom-full right-0 mb-2 w-[min(350px,calc(100vw-24px))] max-h-[250px] sm:max-h-[400px] overflow-y-auto bg-[#0B111E]/95 backdrop-blur-md border border-sky-400/35 rounded-lg shadow-2xl p-3 text-xs text-slate-200 z-[520]"
          >
            {activeTooltip === 'ALL' ? (
              <div className="space-y-2.5">
                <div className="sticky -top-3 -mx-3 px-3 pt-2.5 pb-2 bg-[#0B111E] flex items-center justify-between gap-2 border-b border-white/10">
                  <span className="font-semibold text-white">
                    Criterios de recomendación técnica
                  </span>
                  <button
                    type="button"
                    onClick={() => setPinnedTooltip(null)}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium text-slate-300 hover:text-white rounded hover:bg-white/10 cursor-pointer shrink-0"
                    aria-label="Cerrar explicación de criterios"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Cerrar</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {ALL_OPTIONS.map((op) => {
                    const info = OPTION_META[op];
                    return (
                      <div key={op} className="flex items-start gap-2 leading-relaxed">
                        <span className="mt-1 shrink-0">
                          <OptionSwatch opcion={op} size={10} />
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-100">
                            {info.fullLabel}
                          </p>
                          <p className="text-[11px] text-slate-300 mt-0.5">
                            {info.criteriaDetail}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              (() => {
                const info = OPTION_META[activeTooltip];
                return (
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <OptionSwatch opcion={activeTooltip} size={11} />
                        <span className="font-semibold text-white">
                          {info.fullLabel}
                        </span>
                      </div>
                      {pinnedTooltip !== null && (
                        <button
                          type="button"
                          onClick={() => setPinnedTooltip(null)}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium text-slate-300 hover:text-white rounded hover:bg-white/10 cursor-pointer shrink-0"
                          aria-label="Cerrar detalle de criterio"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-sky-300">
                      Criterio: {info.criteriaSummary}
                    </p>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {info.criteriaDetail}
                    </p>
                    <div className="pt-1 border-t border-white/10 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setPinnedTooltip('ALL')}
                        className="text-[11px] font-medium text-sky-300 hover:text-sky-200 cursor-pointer"
                      >
                        Ver todos los criterios
                      </button>
                      <span className="text-[10px] text-slate-400">
                        Toca la fila para filtrar
                      </span>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* Compact Legend Card */}
        <div className="bg-[#0B111E]/92 backdrop-blur-md border border-white/15 rounded-lg shadow-lg text-xs">
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/10">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-200 min-w-0">
              <Layers className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
              <span className="truncate">Leyenda · {legendScopeLabel}</span>
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setPinnedTooltip((curr) => (curr === 'ALL' ? null : 'ALL'))
                }
                aria-expanded={pinnedTooltip === 'ALL'}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  pinnedTooltip === 'ALL'
                    ? 'bg-sky-500/20 text-sky-200'
                    : 'text-sky-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <Info className="w-3 h-3" aria-hidden="true" />
                <span>Criterios</span>
              </button>
              <button
                type="button"
                onClick={() => setLegendExpanded((v) => !v)}
                className="text-slate-400 hover:text-white text-[11px] font-medium px-1 py-0.5 cursor-pointer whitespace-nowrap"
                aria-expanded={legendExpanded}
              >
                {legendExpanded ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </div>

          {legendExpanded && (
            <div className="p-2 space-y-0.5">
              {ALL_OPTIONS.map((op) => {
                const active = filters.opcionesActivas[op];
                const count = filtered.counts[op] ?? 0;
                const isPinned = pinnedTooltip === op;
                return (
                  <div key={op} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleOption(op)}
                      onMouseEnter={() => setHoveredOption(op)}
                      onMouseLeave={() =>
                        setHoveredOption((curr) => (curr === op ? null : curr))
                      }
                      onFocus={() => setHoveredOption(op)}
                      onBlur={() =>
                        setHoveredOption((curr) => (curr === op ? null : curr))
                      }
                      className={`flex-1 min-w-0 flex items-center justify-between gap-2 px-1.5 py-1 rounded transition-colors text-left cursor-pointer ${
                        active
                          ? 'text-slate-200 hover:bg-white/5'
                          : 'text-slate-500 line-through hover:bg-white/5'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <OptionSwatch opcion={op} size={10} />
                        <span className="truncate">{OPTION_META[op].shortLabel}</span>
                      </span>
                      <span className="font-mono-tabular text-slate-300 shrink-0">
                        {formatNumberEs(count)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setPinnedTooltip((curr) => (curr === op ? null : op))
                      }
                      aria-label={`Ver criterio de ${OPTION_META[op].shortLabel}`}
                      aria-pressed={isPinned}
                      className={`w-7 h-7 shrink-0 inline-flex items-center justify-center rounded transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 ${
                        isPinned
                          ? 'bg-sky-500/25 text-sky-200'
                          : 'text-slate-400 hover:text-sky-300 hover:bg-white/10'
                      }`}
                    >
                      <Info className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
              <div className="pt-1.5 mt-1 border-t border-white/10 space-y-1 px-1.5 text-[11px] text-slate-300">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <PronatelNodeSwatch red="DORSAL" />
                    <span className="truncate">
                      Nodo Red Nacional (Dorsal) ({formatNumberEs(dorsalCount)})
                    </span>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <PronatelNodeSwatch red="REGIONAL" />
                    <span className="truncate">
                      Nodo Red Regional ({formatNumberEs(regionalCount)})
                    </span>
                  </span>
                </div>
              </div>
              <div className="pt-1.5 mt-1 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400 px-1.5">
                <span>Visibles en mapa</span>
                <span className="font-mono-tabular text-slate-200">
                  {formatNumberEs(filtered.visibleIndices.length)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Loading / Empty Overlay */}
      {loading && (
        <div className="absolute inset-0 z-[550] bg-[#0B111E]/75 flex items-center justify-center text-sm text-slate-200">
          Cargando puntos georreferenciados...
        </div>
      )}

      {!loading && filtered.visibleIndices.length === 0 && (
        <div className="absolute inset-0 z-[450] pointer-events-none flex items-center justify-center p-4">
          <div className="pointer-events-auto bg-[#111827]/95 border border-white/10 rounded-lg px-4 py-3 text-center max-w-xs shadow-xl">
            <p className="text-sm font-medium text-slate-200">
              No hay colegios visibles con estos filtros
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Ajusta el distrito, centro poblado o los filtros de electricidad y fibra.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-2.5 px-3 py-1.5 text-xs font-medium bg-sky-500 text-slate-950 rounded-md hover:bg-sky-400 transition-colors cursor-pointer"
            >
              Restablecer filtros
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
