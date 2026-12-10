import { authFetch } from "@/lib/auth";

export interface MisPermisos {
  rol: { name: string; type: string };
  /** Acciones de Users & Permissions, p. ej. "api::venta-pos.venta-pos.find". */
  permisos: string[];
}

/** Lo que el rol del usuario puede hacer según Strapi (`/api/pos-stock/mis-permisos`). */
export async function fetchMisPermisos(): Promise<MisPermisos> {
  const res = await authFetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/pos-stock/mis-permisos`);
  if (!res.ok) {
    const errorData = await res.json().catch(() => null);
    throw new Error(errorData?.error?.message || `Error ${res.status}`);
  }
  return (await res.json()) as MisPermisos;
}
