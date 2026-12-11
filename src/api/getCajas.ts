"use client";

import { useState, useEffect } from "react";
import { CajaType } from "@/types/caja";
import { authFetch } from "@/lib/auth";
import { filtroSucursal, type HistorialOptions } from "@/api/historialOptions";

export function useGetCajas({ pharmacyDocId = null, enabled = true }: HistorialOptions = {}) {
  const [result, setResult] = useState<CajaType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const filtro = filtroSucursal("pharmacy", pharmacyDocId);

  useEffect(() => {
    if (!enabled) return;
    (async () => {
      try {
        const url =
          `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/cajas-pos` +
          // De la farmacia solo se usan documentId (reimprimir el corte) y nombre.
          `?populate[pharmacy][fields][0]=documentId&populate[pharmacy][fields][1]=nombre` +
          `${filtro}&sort=fecha:desc&pagination[pageSize]=200`;
        const res = await authFetch(url);
        if (!res.ok) throw new Error(`Error ${res.status}`);
        const json = await res.json();
        setResult(json.data ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error desconocido");
      } finally {
        setLoading(false);
      }
    })();
  }, [filtro, enabled]);

  return { result, loading, error };
}
