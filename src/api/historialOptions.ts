/**
 * Opciones comunes de los hooks de historial del admin (ventas, cajas, devoluciones, facturas,
 * compras). `pharmacyDocId`: solo esa sucursal, filtrado en el servidor (lo de otras ni llega al
 * navegador; ver `hooks/useAlcanceSucursal.ts`). `enabled: false` = todavía no pedir.
 */
export interface HistorialOptions {
  pharmacyDocId?: string | null;
  enabled?: boolean;
}

/**
 * Filtro de Strapi por la farmacia de una relación (`pharmacies`, `pharmacy`,
 * `destination_pharmacy`…), listo para concatenar a la URL. Vacío sin farmacia = todas.
 */
export function filtroSucursal(relacion: string, pharmacyDocId: string | null | undefined): string {
  return pharmacyDocId ? `&filters[${relacion}][documentId][$eq]=${encodeURIComponent(pharmacyDocId)}` : "";
}
