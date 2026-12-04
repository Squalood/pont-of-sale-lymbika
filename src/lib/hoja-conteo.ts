import type { HojaConteoLocationData, HojaConteoLot, HojaConteoProduct } from "@/api/getHojaConteo";
import { normalize } from "@/lib/search";

/**
 * Arma la hoja de conteo físico a partir del catálogo y de la foto de una ubicación. Lógica pura:
 * el diálogo la recalcula al cambiar filtros sin volver a pedir nada al backend.
 */

/** Qué productos entran a la hoja. */
export type HojaConteoAlcance =
  /** Los que el sistema dice que hay en la ubicación (stock ≠ 0 o lotes con existencia). */
  | "ubicacion"
  /** Todo el catálogo activo: para encontrar lo que el sistema cree que no está ahí. */
  | "catalogo";

export const SIN_CATEGORIA = "Sin categoría";

export interface HojaConteoItem {
  productDocumentId: string;
  productName: string;
  code: string | null;
  /** Stock que marca el sistema en la ubicación al generar la hoja. */
  stock: number;
  /** Lotes activos con existencia, por caducidad. */
  lots: HojaConteoLot[];
  /** Lo que el sistema tiene sin lote (stock − Σ lotes). Puede ser negativo. */
  unlotted: number;
}

export interface HojaConteoGroup {
  category: string;
  items: HojaConteoItem[];
}

export interface HojaConteo {
  groups: HojaConteoGroup[];
  products: number;
  lots: number;
}

export function buildHojaConteo(
  catalog: HojaConteoProduct[],
  data: HojaConteoLocationData,
  opts: { alcance: HojaConteoAlcance; category: string | null }
): HojaConteo {
  const byId = new Map(catalog.map((p) => [p.documentId, p]));
  const stockOf = new Map(data.levels.map((l) => [l.productDocumentId, l]));
  const lotsOf = new Map<string, HojaConteoLot[]>();
  for (const lot of data.lots) {
    const list = lotsOf.get(lot.productDocumentId) ?? [];
    list.push(lot);
    lotsOf.set(lot.productDocumentId, list);
  }

  // Lo que el sistema dice que hay aquí entra siempre, aunque el producto esté inactivo: si
  // tiene existencia, hay que contarlo.
  const ids = new Set<string>();
  for (const l of data.levels) if (l.stock !== 0) ids.add(l.productDocumentId);
  for (const id of lotsOf.keys()) ids.add(id);
  if (opts.alcance === "catalogo") for (const p of catalog) if (p.active) ids.add(p.documentId);

  const groups = new Map<string, HojaConteoItem[]>();
  let lots = 0;
  for (const id of ids) {
    const product = byId.get(id);
    const category = product?.category ?? SIN_CATEGORIA;
    if (opts.category !== null && category !== opts.category) continue;
    const level = stockOf.get(id);
    const productLots = lotsOf.get(id) ?? [];
    const stock = level?.stock ?? 0;
    const item: HojaConteoItem = {
      productDocumentId: id,
      // Un producto que solo existe como borrador no viene en el catálogo publicado: se usa el
      // nombre que trae el stock.
      productName: product?.productName ?? level?.productName ?? "Producto sin nombre",
      code: product?.code ?? null,
      stock,
      lots: productLots,
      unlotted: stock - productLots.reduce((s, l) => s + l.currentAmount, 0),
    };
    lots += productLots.length;
    const list = groups.get(category) ?? [];
    list.push(item);
    groups.set(category, list);
  }

  // Orden natural: "Paracetamol 500 mg" después de "Paracetamol 120 mg", no antes.
  const byName = (a: string, b: string) => normalize(a).localeCompare(normalize(b), "es", { numeric: true });
  return {
    groups: [...groups.entries()]
      // "Sin categoría" al final, para que no abra la hoja.
      .sort(([a], [b]) => Number(a === SIN_CATEGORIA) - Number(b === SIN_CATEGORIA) || byName(a, b))
      .map(([category, items]) => ({
        category,
        items: items.sort((a, b) => byName(a.productName, b.productName)),
      })),
    products: [...groups.values()].reduce((s, items) => s + items.length, 0),
    lots,
  };
}
