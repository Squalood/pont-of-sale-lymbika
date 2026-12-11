import { useEffect, useState } from "react";
import { getUser } from "@/lib/auth";
import { useCaja } from "@/lib/caja-context";

/** Valor "sin filtro" de los selects de sucursal y de operador / estado. */
export const TODAS = "todas";
export const TODOS = "todos";

/**
 * Filtros de operador y sucursal de los historiales (ventas, cajas, devoluciones): mientras el
 * usuario no elija, arrancan en quien está usando el POS y en la farmacia de esta computadora,
 * porque lo primero que se busca es lo propio. En cuanto elige algo, se respeta su elección.
 *
 * Cada uno solo se preselecciona si aparece entre las opciones (si no, filtraría a cero). La
 * sucursal además pide más de una: con una sola, el select ni se muestra.
 */
export function useFiltrosIniciales(operadores: string[], pharmacias: { documentId: string }[]) {
  // null = el usuario no ha elegido.
  const [operadorChoice, setOperadorChoice] = useState<string | null>(null);
  const [pharmacyChoice, setPharmacyChoice] = useState<string | null>(null);
  // En un efecto y no al iniciar el estado: el usuario vive en localStorage, que no existe al
  // renderizar en el servidor.
  const [currentOperador, setCurrentOperador] = useState<string | null>(null);
  const { pharmacyId: currentPharmacy } = useCaja();

  useEffect(() => { setCurrentOperador(getUser()?.username ?? null); }, []);

  const operadorFilter =
    operadorChoice ??
    (currentOperador && operadores.includes(currentOperador) ? currentOperador : TODOS);
  const pharmacyFilter =
    pharmacyChoice ??
    (currentPharmacy && pharmacias.length > 1 && pharmacias.some((p) => p.documentId === currentPharmacy)
      ? currentPharmacy
      : TODAS);

  return {
    operadorFilter,
    pharmacyFilter,
    setOperadorFilter: setOperadorChoice,
    setPharmacyFilter: setPharmacyChoice,
  };
}
