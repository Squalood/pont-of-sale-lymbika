import { useCaja } from "@/lib/caja-context";
import { usePharmacies } from "@/hooks/usePharmacies";
import type { SucursalOpcion } from "@/components/admin/sucursal-filter";
import { PERMISO_VER_TODAS_SUCURSALES, usePermisos } from "@/lib/permisos-context";

/**
 * De qué sucursales puede ver historiales el usuario. Con la casilla Pos-admin →
 * verTodasSucursales, de todas; sin ella, solo de la farmacia de esta computadora
 * (`localStorage pos_pharmacy_id`).
 *
 * El filtro se manda al servidor para que lo de otras sucursales ni siquiera llegue al
 * navegador. Aun así es de pantalla: el permiso de leer ventas/cajas sigue siendo por tipo de
 * contenido completo en Strapi.
 */
export function useAlcanceSucursal() {
  const { puede } = usePermisos();
  const { pharmacyId, caja } = useCaja();
  const todas = puede(PERMISO_VER_TODAS_SUCURSALES);
  // El nombre para el filtro fijo: de la caja abierta si es esta farmacia; si no, de la lista.
  const { pharmacies } = usePharmacies();
  const nombre =
    (caja?.pharmacy?.documentId === pharmacyId ? caja?.pharmacy?.nombre : undefined) ??
    pharmacies.find((p) => p.documentId === pharmacyId)?.nombre;
  const sucursal: SucursalOpcion | null =
    !todas && pharmacyId ? { documentId: pharmacyId, nombre: nombre ?? "Esta sucursal" } : null;

  return {
    todas,
    /** Farmacia a la que se limita la consulta; `null` = todas. */
    pharmacyDocId: todas ? null : (pharmacyId ?? null),
    /** `false` mientras se lee la farmacia guardada: no hay que pedir nada todavía. */
    listo: todas || pharmacyId !== undefined,
    /** Limitado a su sucursal, pero esta computadora no tiene una asignada. */
    sinSucursal: !todas && pharmacyId === null,
    /** Sucursal fija para el filtro de las tablas (`SucursalFilter`); `null` = puede elegir. */
    sucursal,
  };
}
