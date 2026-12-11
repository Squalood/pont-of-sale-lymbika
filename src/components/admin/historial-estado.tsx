"use client";

import { Spinner } from "@/components/ui/spinner";
import { SinSucursalAsignada } from "@/components/admin/aviso-alcance";

interface HistorialEstadoProps {
  loading: boolean;
  error: string | null;
  /** Limitado a su sucursal pero la computadora no tiene una: no hay nada que pedir. */
  sinSucursal?: boolean;
  children: React.ReactNode;
}

/**
 * Carga, error y "sin sucursal" de las páginas de historial del admin (ventas, cajas,
 * devoluciones, facturas). Cada página lo resolvía con su propio spinner y su propio
 * mensaje de error; así se ven igual en todas.
 */
export function HistorialEstado({ loading, error, sinSucursal, children }: HistorialEstadoProps) {
  if (sinSucursal) return <SinSucursalAsignada />;
  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="size-8 text-primary" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-1 text-center text-sm">
        <p className="font-medium text-destructive">No se pudo cargar el historial.</p>
        <p className="text-muted-foreground">{error}</p>
      </div>
    );
  }
  return <>{children}</>;
}
