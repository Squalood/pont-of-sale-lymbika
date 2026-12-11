"use client";

/** El usuario solo puede ver su sucursal, pero la computadora no tiene una asignada. */
export function SinSucursalAsignada() {
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-1 text-center text-sm text-muted-foreground">
      <p className="font-medium text-foreground">Esta computadora no tiene sucursal asignada.</p>
      <p>Abre caja en la pantalla de venta para asignarla; después aquí verás su historial.</p>
    </div>
  );
}
