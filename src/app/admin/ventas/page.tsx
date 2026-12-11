"use client";

import { useGetVentas } from "@/api/getVentas";
import { SalesDashboard } from "@/components/admin/sales-dashboard";
import { SalesTable } from "@/components/admin/sales-table";
import { HistorialEstado } from "@/components/admin/historial-estado";

// Sin catálogo de productos: las devoluciones toman el producto de la línea de la venta y el
// stock lo regresa el servidor (/pos-stock/return). Antes se bajaba todo el catálogo solo para eso.
export default function VentasPage() {
  const { result: ventas, loading, error } = useGetVentas();

  return (
    <div className="space-y-4 flex-1 min-h-0 overflow-y-auto">
      <h1 className="text-2xl font-bold">Historial de Ventas</h1>

      <HistorialEstado loading={loading} error={error}>
        <SalesDashboard ventas={ventas} />
        <SalesTable ventas={ventas} />
      </HistorialEstado>
    </div>
  );
}
