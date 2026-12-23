"use client";

import { useEffect, useState } from "react";
import { ServiceRateType } from "@/types/service";
import { authFetch } from "@/lib/auth";

/** Lo que cobra el POS de `medical_service.type`; los procedimientos no se cobran aquí. */
export type TipoServicioPos = "consultation" | "study";

const BASE = `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/service-rates`;

/**
 * Se filtra por tipo en el servidor: lo que no entra no hay que acordarse de esconderlo
 * después en cada vista, y baja el payload. El filtro ya implica que hay `medical_service`.
 */
const URLS: Record<TipoServicioPos, string> = {
  consultation: `${BASE}?populate[medical_service][populate]=*&populate[doctor][fields][0]=doctorName&pagination[pageSize]=500&filters[medical_service][type][$eq]=consultation`,
  study:
    `${BASE}?filters[medical_service][type][$eq]=study&pagination[pageSize]=500` +
    `&fields[0]=price&fields[1]=duration_min&fields[2]=notes` +
    `&populate[medical_service][fields][0]=name&populate[medical_service][fields][1]=slug` +
    `&populate[medical_service][fields][2]=description&populate[medical_service][fields][3]=type` +
    `&populate[medical_service][populate][image][fields][0]=url` +
    `&populate[doctor][fields][0]=doctorName`,
};

/** Tarifas de un tipo de servicio (consultas o estudios) para el POS. */
export function useGetServiceRates(tipo: TipoServicioPos) {
  const url = URLS[tipo];
  const [result, setResult] = useState<ServiceRateType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await authFetch(url);
        if (!res.ok) {
          throw new Error(`Error ${res.status}: ${res.statusText}`);
        }
        const json = await res.json();
        setResult(json.data);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error desconocido");
        setLoading(false);
      }
    })();
  }, [url]);

  return { loading, result, error };
}
