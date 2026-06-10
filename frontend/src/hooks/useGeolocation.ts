import { useEffect, useState } from "react";

interface GeoState {
  lat: number | null;
  lng: number | null;
  error: string | null;
  // Closest known area, useful to pre-fill the "From" field
  nearestArea: string | null;
}

// Rough centroids of the main Tariq corridors — enough to guess
// which city a commuter is starting from without any map SDK.
const AREAS: { name: string; lat: number; lng: number }[] = [
  { name: "Saida", lat: 33.5634, lng: 35.3688 },
  { name: "Beirut", lat: 33.8938, lng: 35.5018 },
  { name: "Tripoli", lat: 34.4367, lng: 35.8497 },
  { name: "Jounieh", lat: 33.9808, lng: 35.6178 },
  { name: "Zahle", lat: 33.8463, lng: 35.902 },
  { name: "Tyre", lat: 33.2705, lng: 35.2038 },
  { name: "Nabatieh", lat: 33.3772, lng: 35.4836 },
];

export function useGeolocation(): GeoState {
  const [state, setState] = useState<GeoState>({
    lat: null,
    lng: null,
    error: null,
    nearestArea: null,
  });

  useEffect(() => {
    if (!navigator.geolocation) {
      setState((s) => ({ ...s, error: "unsupported" }));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        let nearest = AREAS[0];
        let best = Infinity;
        for (const a of AREAS) {
          const d = (a.lat - coords.latitude) ** 2 + (a.lng - coords.longitude) ** 2;
          if (d < best) {
            best = d;
            nearest = a;
          }
        }
        setState({
          lat: coords.latitude,
          lng: coords.longitude,
          error: null,
          // Only trust the guess if the user is plausibly in Lebanon
          nearestArea: best < 1 ? nearest.name : null,
        });
      },
      (err) => setState((s) => ({ ...s, error: err.message })),
      { timeout: 5000 }
    );
  }, []);

  return state;
}
