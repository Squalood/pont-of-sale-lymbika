import { fmtMoney, fmtPct } from "@/lib/format";
import { margenMostrador, type CostoProveedor } from "@/lib/costos-proveedor";

interface CostosProveedorTablaProps {
  /** Ordenados del más barato al más caro (`costosPorProveedor`). */
  costos: CostoProveedor[];
  /** Precio de mostrador sin IVA, para el margen. */
  precioVenta: number | null;
  /** Proveedor de la compra que se está capturando: su renglón se resalta. */
  proveedorActual?: string;
}

/** Último costo de cada proveedor: la usan Nueva compra y Productos. */
export function CostosProveedorTabla({ costos, precioVenta, proveedorActual }: CostosProveedorTablaProps) {
  const masBarato = costos[0]?.costo ?? 0;
  return (
    <table className="w-full text-xs tabular-nums">
      <thead className="text-muted-foreground">
        <tr>
          <th className="py-0.5 text-left font-normal">Proveedor</th>
          <th className="py-0.5 pl-2 text-right font-normal">Último costo</th>
          <th className="py-0.5 pl-2 text-right font-normal">Diferencia</th>
          <th className="py-0.5 pl-2 text-right font-normal" title="Sobre el precio de mostrador, sin IVA">
            Margen
          </th>
          <th className="py-0.5 pl-2 text-right font-normal">Fecha</th>
        </tr>
      </thead>
      <tbody>
        {costos.map((c) => {
          const margen = margenMostrador(precioVenta, c.costo);
          const diferencia = c.costo - masBarato;
          return (
            <tr key={c.proveedorDocId} className={c.proveedorDocId === proveedorActual ? "font-medium" : undefined}>
              <td className="max-w-0 w-full truncate py-0.5" title={c.nombre}>
                {c.nombre}
              </td>
              <td className="whitespace-nowrap py-0.5 pl-2 text-right">{fmtMoney(c.costo)}</td>
              <td className="whitespace-nowrap py-0.5 pl-2 text-right">
                {diferencia > 0 ? (
                  <span className="text-amber-700">+{fmtMoney(diferencia)}</span>
                ) : costos.length > 1 ? (
                  <span className="text-green-700">Más barato</span>
                ) : (
                  "—"
                )}
              </td>
              <td className={`whitespace-nowrap py-0.5 pl-2 text-right ${margen !== null && margen < 0 ? "text-destructive" : ""}`}>
                {margen === null ? "—" : fmtPct(margen)}
              </td>
              <td className="whitespace-nowrap py-0.5 pl-2 text-right text-muted-foreground">
                {new Date(c.fecha).toLocaleDateString("es-MX")}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
