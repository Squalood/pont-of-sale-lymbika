"use client";

import { useGetDevoluciones } from "@/api/getDevoluciones";
import { DevolucionesTable } from "@/components/admin/devoluciones-table";
import { HistorialEstado } from "@/components/admin/historial-estado";

export default function DevolucionesPage() {
  const { result: devoluciones, loading, error } = useGetDevoluciones();

  return (
    <div className="space-y-4 flex-1 min-h-0 overflow-y-auto">
      <h1 className="text-2xl font-bold">Devoluciones</h1>

      <HistorialEstado loading={loading} error={error}>
        <DevolucionesTable devoluciones={devoluciones} />
      </HistorialEstado>
    </div>
  );
}
