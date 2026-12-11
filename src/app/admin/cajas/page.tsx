"use client";

import { useGetCajas } from "@/api/getCajas";
import { CajasTable } from "@/components/admin/cajas-table";
import { HistorialEstado } from "@/components/admin/historial-estado";

export default function CajasPage() {
  const { result: cajas, loading, error } = useGetCajas();

  return (
    <div className="space-y-4 flex-1 min-h-0 overflow-y-auto">
      <h1 className="text-2xl font-bold">Historial de Cajas</h1>

      <HistorialEstado loading={loading} error={error}>
        <CajasTable cajas={cajas} />
      </HistorialEstado>
    </div>
  );
}
