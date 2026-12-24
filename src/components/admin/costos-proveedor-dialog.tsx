"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fetchComprasDeProducto } from "@/api/getComprasDeProducto";
import { costosPorProveedor, type CostoProveedor } from "@/lib/costos-proveedor";
import { fmtMoney } from "@/lib/format";
import { useMembershipName } from "@/api/getSiteConfig";
import type { ProductType } from "@/types/product";
import { CostosProveedorTabla } from "./costos-proveedor-tabla";

/** Comparación de proveedores de un producto, sin iniciar una compra. Se monta al abrirse. */
export function CostosProveedorDialog({ product, onClose }: { product: ProductType; onClose: () => void }) {
  const membershipName = useMembershipName();
  const [costos, setCostos] = useState<CostoProveedor[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let vigente = true;
    fetchComprasDeProducto(product.documentId)
      .then((compras) => vigente && setCostos(costosPorProveedor(compras, product.documentId)))
      .catch(() => vigente && setError(true));
    return () => {
      vigente = false;
    };
  }, [product.documentId]);

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="grid-cols-[minmax(0,1fr)] sm:max-w-xl" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Costos por proveedor</DialogTitle>
        </DialogHeader>
        <div className="min-w-0 space-y-3">
          <div>
            <p className="font-medium">{product.productName}</p>
            <p className="text-sm text-muted-foreground">
              Mostrador {product.price != null ? fmtMoney(product.price) : "—"} · {membershipName}{" "}
              {product.priceMember != null ? fmtMoney(product.priceMember) : "—"} (sin IVA)
            </p>
          </div>
          {error ? (
            <p className="text-sm text-destructive">No se pudieron cargar las compras de este producto.</p>
          ) : costos === null ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Cargando…
            </p>
          ) : costos.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay compras registradas de este producto con proveedor y costo.
            </p>
          ) : (
            <CostosProveedorTabla costos={costos} precioVenta={product.price ?? null} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
