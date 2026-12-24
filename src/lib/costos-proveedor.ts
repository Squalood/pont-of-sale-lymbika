/**
 * Comparación de lo que cobra cada proveedor por un producto.
 *
 * El dato sale de las compras ya registradas (proveedor + `costoUnitario` por renglón): el
 * catálogo solo guarda un precio por producto, así que ahí no se puede comparar. Todo va sin
 * IVA, igual que `price` y `priceMember`.
 */

/** Lo que se necesita de una compra registrada; lo pide `api/getComprasDeProducto.ts`. */
export interface CompraDeProducto {
  fecha: string;
  proveedor: { documentId: string; name: string } | null;
  items: {
    costoUnitario: number | null;
    product: { documentId: string } | null;
  }[];
}

export interface CostoProveedor {
  proveedorDocId: string;
  nombre: string;
  /** Costo de su compra más reciente; con varios lotes, el más alto (como el del catálogo). */
  costo: number;
  /** Fecha de esa compra. */
  fecha: string;
}

/** Último costo de cada proveedor para el producto, del más barato al más caro. */
export function costosPorProveedor(compras: CompraDeProducto[], productDocId: string): CostoProveedor[] {
  const porProveedor = new Map<string, CostoProveedor>();
  for (const compra of compras) {
    // Sin proveedor no hay con quién comparar.
    if (!compra.proveedor) continue;
    const costo = compra.items.reduce(
      (max, i) => (i.product?.documentId === productDocId ? Math.max(max, i.costoUnitario ?? 0) : max),
      0
    );
    // Un costo en cero es una captura sin precio (o una bonificación), no "el más barato".
    if (costo <= 0) continue;
    const { documentId, name } = compra.proveedor;
    const previo = porProveedor.get(documentId);
    if (previo && new Date(previo.fecha) >= new Date(compra.fecha)) continue;
    porProveedor.set(documentId, { proveedorDocId: documentId, nombre: name, costo, fecha: compra.fecha });
  }
  return [...porProveedor.values()].sort((a, b) => a.costo - b.costo);
}

/** Margen en por ciento sobre el precio de mostrador, los dos sin IVA. `null` sin precio capturado. */
export function margenMostrador(precio: number | null | undefined, costo: number): number | null {
  if (!precio || precio <= 0) return null;
  return Math.round(((precio - costo) / precio) * 1000) / 10;
}
