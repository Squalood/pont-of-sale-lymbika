"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TODAS } from "@/hooks/useFiltrosIniciales";

export interface SucursalOpcion {
  documentId: string;
  nombre: string;
}

interface SucursalFilterProps {
  /** Sucursales que aparecen en los datos de la tabla. */
  pharmacias: SucursalOpcion[];
  value: string;
  onChange: (value: string) => void;
  /**
   * El rol no tiene Pos-admin → verTodasSucursales: los datos ya vienen solo de esta sucursal
   * (`useAlcanceSucursal`) y el filtro se muestra fijo en ella, sin poder cambiarlo.
   */
  fija?: SucursalOpcion | null;
}

/** Filtro de sucursal de las tablas de historial del admin. */
export function SucursalFilter({ pharmacias, value, onChange, fija }: SucursalFilterProps) {
  if (fija) {
    return (
      <Select value={fija.documentId} disabled>
        <SelectTrigger className="w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={fija.documentId}>{fija.nombre}</SelectItem>
        </SelectContent>
      </Select>
    );
  }
  // Con una sola sucursal en los datos no hay nada que elegir.
  if (pharmacias.length <= 1) return null;
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-44">
        <SelectValue placeholder="Sucursal" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={TODAS}>Todas las sucursales</SelectItem>
        {pharmacias.map((p) => (
          <SelectItem key={p.documentId} value={p.documentId}>
            {p.nombre}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
