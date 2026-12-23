import { ServiceRateType } from "@/types/service";

/**
 * Qué consultas y estudios cobra la farmacia de la caja. Los dos se asignan en el mismo campo
 * de Strapi (Pharmacy → `consultas`), pero con reglas distintas:
 *
 * - Consultas: sin ninguna asignada salen todas, para no relacionar la farmacia principal con
 *   cada una. Asignar solo estudios no cuenta: si contara, escondería todas las consultas.
 * - Estudios: solo los asignados. Cada lista de precios es de una sucursal. Van por nombre,
 *   que empieza con el tipo (Doppler, RX, TAC, USG) y así quedan agrupados.
 */
export function serviciosDeFarmacia(
  consultas: ServiceRateType[],
  estudios: ServiceRateType[],
  asignados: Set<string> | null
): { consultas: ServiceRateType[]; estudios: ServiceRateType[] } {
  if (!asignados) return { consultas, estudios: [] };
  const propias = consultas.filter((sr) => asignados.has(sr.documentId));
  return {
    consultas: propias.length > 0 ? propias : consultas,
    estudios: estudios
      .filter((sr) => asignados.has(sr.documentId))
      .sort((a, b) => (a.medical_service?.name ?? "").localeCompare(b.medical_service?.name ?? "", "es")),
  };
}
