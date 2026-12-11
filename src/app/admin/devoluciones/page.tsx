"use client";

import { useGetDevoluciones } from "@/api/getDevoluciones";
import { DevolucionesTable } from "@/components/admin/devoluciones-table";
import { HistorialEstado } from "@/components/admin/historial-estado";
import { useAlcanceSucursal } from "@/hooks/useAlcanceSucursal";

export default function DevolucionesPage() {
  const alcance = useAlcanceSucursal();
  const { result: devoluciones, loading, error } = useGetDevoluciones({
    pharmacyDocId: alcance.pharmacyDocId,
    enabled: alcance.listo && !alcance.sinSucursal,
  });

  return (
    <div className="space-y-4 flex-1 min-h-0 overflow-y-auto">
      <h1 className="text-2xl font-bold">Devoluciones</h1>

      <HistorialEstado loading={loading} error={error} sinSucursal={alcance.sinSucursal}>
        <DevolucionesTable sucursalFija={alcance.sucursal} devoluciones={devoluciones} />
      </HistorialEstado>
    </div>
  );
}
