/** Fecha arriba y hora abajo, como se muestra en las columnas de fecha de las tablas del admin. */
export function FechaHora({ iso }: { iso: string }) {
  const fecha = new Date(iso);
  return (
    <>
      <div className="text-sm font-medium">{fecha.toLocaleDateString("es-MX")}</div>
      <div className="text-xs text-muted-foreground">
        {fecha.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}
      </div>
    </>
  );
}
