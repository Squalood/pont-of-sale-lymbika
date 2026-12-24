import { authFetch } from "@/lib/auth";
import type { CompraDeProducto } from "@/lib/costos-proveedor";

/**
 * Compras registradas que traen el producto, de la más reciente a la más vieja, para comparar
 * lo que cobra cada proveedor. Las canceladas no cuentan.
 *
 * No se limita a la sucursal de la computadora aunque el rol no tenga verTodasSucursales: lo
 * que cobra un proveedor es el mismo dato para todas, y solo se piden proveedor, costo y fecha.
 */
export async function fetchComprasDeProducto(productDocId: string): Promise<CompraDeProducto[]> {
  const url =
    `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/compras-pos` +
    `?fields[0]=fecha` +
    `&filters[estado][$eq]=registrada` +
    `&filters[items][product][documentId][$eq]=${encodeURIComponent(productDocId)}` +
    `&populate[proveedor][fields][0]=name` +
    `&populate[items][fields][0]=costoUnitario` +
    `&populate[items][populate][product][fields][0]=documentId` +
    `&sort=fecha:desc` +
    `&pagination[pageSize]=100`;

  const res = await authFetch(url);
  if (!res.ok) throw new Error(`Error ${res.status}: ${res.statusText}`);
  const json = await res.json();
  return json.data ?? [];
}
