import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { useStore } from '../state/store';
import { CloseIcon, ExpandIcon, LocationIcon } from './icons';
import { formatTemperature } from './format';
import type { Location } from '../types';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({ iconUrl: markerIcon, iconRetinaUrl: markerIcon2x, shadowUrl: markerShadow });

const TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const TILE_ATTR =
  'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics';
const SG_CENTER: [number, number] = [1.3521, 103.8198];
const DEFAULT_ZOOM = 11;

function createPinIcon(
  temp: number | null,
  condition: string,
  isSelected: boolean,
): L.DivIcon {
  const tempStr = formatTemperature(temp);
  const label = condition.length > 14 ? condition.slice(0, 13) + '…' : condition;
  const bg = isSelected ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.12)';
  const border = isSelected ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.22)';

  return L.divIcon({
    className: '',
    html: `<div style="
      background:${bg};
      backdrop-filter:blur(12px);
      -webkit-backdrop-filter:blur(12px);
      border:1px solid ${border};
      border-radius:10px;
      padding:4px 8px;
      text-align:center;
      white-space:nowrap;
      box-shadow:0 2px 8px rgba(0,0,0,0.4);
      transform:translateX(-50%) translateY(-100%);
    ">
      <div style="color:white;font-size:13px;font-weight:300;line-height:1.2">${tempStr}</div>
      ${label ? `<div style="color:rgba(255,255,255,0.72);font-size:10px;line-height:1.3">${label}</div>` : ''}
    </div>`,
    iconSize: undefined,
    iconAnchor: [0, 0],
  });
}

function MapController({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [map, center[0], center[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function FitAllMarkers({ positions }: { positions: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length >= 2) {
      map.fitBounds(L.latLngBounds(positions), { padding: [48, 48], animate: true });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

interface MapContentProps {
  locations: Location[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  center: [number, number];
  fitAll: boolean;
}

function MapContent({ locations, selectedId, onSelect, center, fitAll }: MapContentProps) {
  return (
    <>
      <TileLayer url={TILE_URL} attribution={TILE_ATTR} />
      <MapController center={center} />
      {fitAll && (
        <FitAllMarkers positions={locations.map((l) => [l.latitude, l.longitude])} />
      )}
      {locations.map((loc) => (
        <Marker
          key={loc.id}
          position={[loc.latitude, loc.longitude]}
          icon={createPinIcon(
            loc.weather.temperature_c,
            loc.weather.condition ?? '',
            loc.id === selectedId,
          )}
          eventHandlers={{ click: () => onSelect(loc.id) }}
        />
      ))}
    </>
  );
}

export function MapCard() {
  const { locations, selectedId, select } = useStore();
  const [isFullscreen, setIsFullscreen] = useState(false);

  const selected = locations.find((l) => l.id === selectedId) ?? locations[0];
  const center: [number, number] = selected
    ? [selected.latitude, selected.longitude]
    : SG_CENTER;

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  const mapContent = (fitAll: boolean) => (
    <MapContent
      locations={locations}
      selectedId={selectedId}
      onSelect={select}
      center={center}
      fitAll={fitAll}
    />
  );

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur-xl">
        <header className="flex items-center justify-between px-4 pt-4 pb-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">
            <LocationIcon className="h-3.5 w-3.5" />
            <span>Map</span>
          </div>
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            aria-label="Expand map"
            className="rounded-md p-1 text-white/50 hover:bg-white/10 hover:text-white/80"
          >
            <ExpandIcon />
          </button>
        </header>
        <div className="h-64">
          <MapContainer
            key="card"
            center={center}
            zoom={DEFAULT_ZOOM}
            zoomControl={false}
            attributionControl={true}
            className="h-full w-full"
          >
            {mapContent(false)}
          </MapContainer>
        </div>
      </section>

      {isFullscreen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Map"
            className="fixed inset-0 z-50 flex flex-col"
            style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)' }}
          >
            <div className="flex shrink-0 items-center justify-between p-4">
              <span className="text-sm font-semibold uppercase tracking-widest text-white/80">
                Map
              </span>
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                aria-label="Close map"
                className="rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white/90"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <MapContainer
                key="fullscreen"
                center={center}
                zoom={DEFAULT_ZOOM}
                className="h-full w-full"
              >
                {mapContent(locations.length >= 2)}
              </MapContainer>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
