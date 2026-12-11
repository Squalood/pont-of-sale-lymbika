import { useState, useEffect } from "react";
import { authFetch } from "@/lib/auth";
import { filtroSucursal, type HistorialOptions } from "@/api/historialOptions";
import { DevolucionType } from "@/types/devolucion";

export function useGetDevoluciones({ pharmacyDocId = null, enabled = true }: HistorialOptions = {}) {
  const filtro = filtroSucursal("pharmacies", pharmacyDocId);
  // `pharmacies` para la columna y el filtro de sucursal de la tabla.
  const url = `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/devoluciones-pos?populate[venta][fields][0]=id&populate[items][populate][product][fields][0]=id&populate[pharmacies][fields][0]=documentId&populate[pharmacies][fields][1]=nombre${filtro}&sort=fecha:desc&pagination[pageSize]=5000`;
  const [result, setResult] = useState<DevolucionType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    (async () => {
      try {
        const res = await authFetch(url);
        if (!res.ok) throw new Error(`Error ${res.status}: ${res.statusText}`);
        const json = await res.json();
        setResult(json.data);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error desconocido");
        setLoading(false);
      }
    })();
  }, [url, enabled]);

  return { loading, result, error };
}
