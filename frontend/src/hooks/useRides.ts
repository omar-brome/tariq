import { useEffect, useState, useCallback } from "react";
import { api } from "../lib/api";
import { Ride } from "../types";

export interface SearchFilters {
  from_location?: string;
  to_location?: string;
  date?: string;
  seats?: number;
  max_price_usd?: number;
  min_departure_hour?: number;
  max_departure_hour?: number;
  ac?: boolean;
  smoking?: boolean;
  gender_preference?: string;
  min_rating?: number;
  instant_book?: boolean;
}

export function useRideSearch(filters: SearchFilters) {
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) {
      if (v !== undefined && v !== "" && v !== null) params.set(k, String(v));
    }
    try {
      setRides(await api.get<Ride[]>(`/rides/search?${params.toString()}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "search failed");
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(filters)]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    search();
  }, [search]);

  return { rides, loading, error, refetch: search };
}

export function useRide(id: string | undefined) {
  const [ride, setRide] = useState<Ride | null>(null);
  const [similar, setSimilar] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    if (!id) return;
    try {
      const [r, s] = await Promise.all([
        api.get<Ride>(`/rides/${id}`),
        api.get<Ride[]>(`/rides/${id}/similar`),
      ]);
      setRide(r);
      setSimilar(s);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { ride, similar, loading, refetch };
}

export function useExchangeRate(): number {
  const [rate, setRate] = useState(89500);
  useEffect(() => {
    api
      .get<{ usd_to_lbp: number }>("/exchange-rate")
      .then((r) => setRate(r.usd_to_lbp))
      .catch(() => {});
  }, []);
  return rate;
}
