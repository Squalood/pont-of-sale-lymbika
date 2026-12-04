import { authFetch } from "@/lib/auth";
import { getStockLevels, type LocationLevelItem, type StockLocation } from "@/api/posStock";

/**
 * Datos para la hoja de conteo físico de una ubicación (docs/inventario-fisico.md). Solo lectura:
 * la hoja se imprime y se llena a mano; nada de aquí toca el stock.
 */

export interface HojaConteoProduct {
  documentId: string;
  productName: string;
  /** Código de barras, o el SKU si no tiene. */
  code: string | null;
  category: string | null;
  active: boolean;
}

export interface HojaConteoLot {
  documentId: string;
  productDocumentId: string;
  lotNumber: string | null;
  expirationDate: string | null;
  currentAmount: number;
}

export interface HojaConteoLocationData {
  levels: LocationLevelItem[];
  lots: HojaConteoLot[];
  /** Momento de la foto del sistema: se imprime en la hoja. */
  fetchedAt: string;
}

const PAGE_SIZE = 1000;

/** Pide todas las páginas de una colección de Strapi (la primera dice cuántas hay). */
async function fetchAllPages<T>(baseQuery: string, what: string): Promise<T[]> {
  const url = (page: number) =>
    `${process.env.NEXT_PUBLIC_BACKEND_URL}${baseQuery}&pagination[page]=${page}&pagination[pageSize]=${PAGE_SIZE}`;
  const get = async (page: number) => {
    const res = await authFetch(url(page));
    if (!res.ok) throw new Error(`No se pudieron cargar ${what} (${res.status})`);
    return res.json() as Promise<{ data: T[]; meta?: { pagination?: { pageCount?: number } } }>;
  };
  const first = await get(1);
  const pageCount = first.meta?.pagination?.pageCount ?? 1;
  const rest = await Promise.all(Array.from({ length: Math.max(0, pageCount - 1) }, (_, i) => get(i + 2)));
  return [first, ...rest].flatMap((r) => r.data ?? []);
}

interface ProductRow {
  documentId: string;
  productName: string;
  barCode?: string | null;
  sku?: string | null;
  active?: boolean | null;
  category?: { categoryName?: string | null } | null;
}

/**
 * Catálogo mínimo (nombre, código, categoría, activo). No depende de la ubicación, así que el
 * diálogo lo pide una sola vez aunque se cambie de farmacia.
 */
export async function getHojaConteoCatalog(): Promise<HojaConteoProduct[]> {
  const query = [
    "/api/products?fields[0]=productName",
    "fields[1]=barCode",
    "fields[2]=sku",
    "fields[3]=active",
    "populate[category][fields][0]=categoryName",
    "sort=productName:asc",
  ].join("&");
  const rows = await fetchAllPages<ProductRow>(query, "los productos");
  return rows.map((p) => ({
    documentId: p.documentId,
    productName: p.productName,
    code: p.barCode?.trim() || p.sku?.trim() || null,
    category: p.category?.categoryName ?? null,
    active: p.active !== false,
  }));
}

interface LotRow {
  documentId: string;
  lotNumber: string | null;
  expirationDate: string | null;
  currentAmount: number | null;
  product?: { documentId?: string } | null;
}

/**
 * Stock y lotes de una ubicación. Solo lotes `activo` con existencia: un lote `vencido` ya se dio
 * de baja y uno `agotado` no debería estar en el anaquel; si aparece, se anota en el renglón en
 * blanco del producto.
 */
export async function getHojaConteoLocation(location: StockLocation): Promise<HojaConteoLocationData> {
  const lotsQuery = [
    "/api/inventory-lots?filters[state][$eq]=activo",
    "filters[currentAmount][$gt]=0",
    location
      ? `filters[pharmacy][documentId][$eq]=${encodeURIComponent(location)}`
      : "filters[pharmacy][id][$null]=true",
    "fields[0]=lotNumber",
    "fields[1]=expirationDate",
    "fields[2]=currentAmount",
    "populate[product][fields][0]=productName",
    "sort=expirationDate:asc",
  ].join("&");
  const [levels, lotRows] = await Promise.all([
    getStockLevels(location),
    fetchAllPages<LotRow>(lotsQuery, "los lotes"),
  ]);
  const lots = lotRows.flatMap((l) => {
    const productDocumentId = l.product?.documentId;
    if (!productDocumentId) return [];
    return [
      {
        documentId: l.documentId,
        productDocumentId,
        lotNumber: l.lotNumber,
        expirationDate: l.expirationDate,
        currentAmount: Number(l.currentAmount ?? 0),
      },
    ];
  });
  return { levels: levels.items, lots, fetchedAt: new Date().toISOString() };
}
