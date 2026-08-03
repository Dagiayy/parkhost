"use client";

import { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, LocateFixed } from 'lucide-react';

interface LocationPickerMapProps {
  latitude: number | string;
  longitude: number | string;
  onChange: (lat: number, lng: number) => void;
}

export function LocationPickerMap({ latitude, longitude, onChange }: LocationPickerMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerInstanceRef = useRef<any>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [locating, setLocating] = useState(false);

  const defaultLat = 8.995; // Addis Ababa default center
  const defaultLng = 38.788;

  const currentLat = Number.isFinite(Number(latitude)) && Number(latitude) !== 0 ? Number(latitude) : defaultLat;
  const currentLng = Number.isFinite(Number(longitude)) && Number(longitude) !== 0 ? Number(longitude) : defaultLng;

  useEffect(() => {
    if (typeof window === 'undefined' || !mapContainerRef.current) return;

    let isMounted = true;

    function initLeafletMap(L: any) {
      if (!isMounted || !mapContainerRef.current || mapInstanceRef.current) return;

      // Fix Leaflet marker icon asset paths
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      const map = L.map(mapContainerRef.current).setView([currentLat, currentLng], 14);

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; CARTO',
      }).addTo(map);

      const marker = L.marker([currentLat, currentLng], { draggable: true }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        const newLat = Number(pos.lat.toFixed(6));
        const newLng = Number(pos.lng.toFixed(6));
        onChange(newLat, newLng);
      });

      map.on('click', (e: any) => {
        const newLat = Number(e.latlng.lat.toFixed(6));
        const newLng = Number(e.latlng.lng.toFixed(6));
        marker.setLatLng([newLat, newLng]);
        onChange(newLat, newLng);
      });

      mapInstanceRef.current = map;
      markerInstanceRef.current = marker;
      setMapLoaded(true);
    }

    if ((window as any).L) {
      initLeafletMap((window as any).L);
    } else {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
      script.crossOrigin = '';
      script.onload = () => {
        if ((window as any).L) {
          initLeafletMap((window as any).L);
        }
      };
      document.head.appendChild(script);
    }

    return () => {
      isMounted = false;
    };
  }, []);

  // Sync map & marker position when lat/lng props change from inputs
  useEffect(() => {
    if (mapInstanceRef.current && markerInstanceRef.current && mapLoaded) {
      const markerPos = markerInstanceRef.current.getLatLng();
      if (Math.abs(markerPos.lat - currentLat) > 0.0001 || Math.abs(markerPos.lng - currentLng) > 0.0001) {
        markerInstanceRef.current.setLatLng([currentLat, currentLng]);
        mapInstanceRef.current.panTo([currentLat, currentLng]);
      }
    }
  }, [currentLat, currentLng, mapLoaded]);

  function handleLocateMe() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        onChange(lat, lng);
        if (mapInstanceRef.current && markerInstanceRef.current) {
          markerInstanceRef.current.setLatLng([lat, lng]);
          mapInstanceRef.current.setView([lat, lng], 16);
        }
      },
      () => setLocating(false),
      { enableHighAccuracy: true }
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <MapPin className="w-4 h-4 text-emerald-500" />
          Interactive Location Picker (OpenStreetMap)
        </label>
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locating}
          className="text-xs font-bold text-emerald-600 hover:text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-500/30 transition-all flex items-center gap-1.5"
        >
          <LocateFixed className="w-3.5 h-3.5" />
          {locating ? 'Locating...' : 'Use My Location'}
        </button>
      </div>

      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm h-64 bg-slate-100 dark:bg-slate-900">
        <div ref={mapContainerRef} className="w-full h-full z-0" />
        <div className="absolute bottom-3 left-3 z-10 bg-slate-900/80 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-lg border border-white/10 flex items-center gap-1.5 font-medium shadow-md">
          <Navigation className="w-3.5 h-3.5 text-emerald-400" />
          Click or drag marker to set exact spot coordinates
        </div>
      </div>
    </div>
  );
}
