"use client";

import { useGetCajas } from "@/api/getCajas";
import { CajasTable } from "@/components/admin/cajas-table";
import { HistorialEstado } from "@/components/admin/historial-estado";
import { useAlcanceSucursal } from "@/hooks/useAlcanceSucursal";

export default function CajasPage() {
  const alcance = useAlcanceSucursal();
  const { result: cajas, loading, error } = useGetCajas({
    pharmacyDocId: alcance.pharmacyDocId,
    enabled: alcance.listo && !alcance.sinSucursal,
  });

  return (
    <div className="space-y-4 flex-1 min-h-0 overflow-y-auto">
      <h1 className="text-2xl font-bold">Historial de Cajas</h1>

      <HistorialEstado loading={loading} error={error} sinSucursal={alcance.sinSucursal}>
        <CajasTable sucursalFija={alcance.sucursal} cajas={cajas} />
      </HistorialEstado>
    </div>
  );
}
