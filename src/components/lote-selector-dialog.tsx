"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { InventoryLotOnProduct, ProductType } from "@/types/product";
import { getSellableLots, SENTINEL_EXPIRATION } from "@/lib/lotes";
import { useMembershipName } from "@/api/getSiteConfig";
import { fmtMoney } from "@/lib/format";
import { CalendarClock, Package } from "lucide-react";

interface LoteSelectorDialogProps {
  product: ProductType | null;
  open: boolean;
  /**
   * Precios por pieza, con IVA: `carrito` = la tarifa activa (`null` si es la membresía),
   * `miembro` = membresía, que cambia según el lote (`null` si la farmacia no la ofrece).
   * El costo no se muestra.
   */
  preciosDe: (lot: InventoryLotOnProduct) => { carrito: number | null; miembro: number | null; abajoDelCosto: boolean } | null;
  onSelect: (lot: InventoryLotOnProduct) => void;
  onClose: () => void;
}

function caducidadLabel(expirationDate: string | null): string {
  if (!expirationDate || expirationDate >= SENTINEL_EXPIRATION) return "Sin caducidad";
  return `Caduca: ${expirationDate}`;
}

export function LoteSelectorDialog({ product, open, preciosDe, onSelect, onClose }: LoteSelectorDialogProps) {
  const lots = product ? getSellableLots(product) : [];
  const membershipName = useMembershipName();
  const precioCarrito = lots.length > 0 ? preciosDe(lots[0])?.carrito ?? null : null;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Elegir lote</DialogTitle>
          <DialogDescription>
            {product?.productName} — selecciona el lote del que sale esta línea.
          </DialogDescription>
          {precioCarrito !== null && (
            <p className="text-sm">
              Precio de venta: <span className="font-semibold">{fmtMoney(precioCarrito)}</span>
            </p>
          )}
        </DialogHeader>

        <div className="space-y-2 max-h-80 overflow-y-auto">
          {lots.map((lot) => {
            const precio = preciosDe(lot);
            return (
              <button
                key={lot.documentId}
                type="button"
                onClick={() => onSelect(lot)}
                className="flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left hover:bg-muted"
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">{lot.lotNumber}</p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <CalendarClock className="h-3 w-3" />
                    {caducidadLabel(lot.expirationDate)}
                  </p>
                  {precio?.abajoDelCosto && (
                    <p className="text-xs text-amber-700">Abajo del costo: pedirá autorización</p>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-0.5">
                  {precio && precio.miembro !== null && (
                    <span className="text-sm font-semibold tabular-nums text-emerald-600">
                      {membershipName} {fmtMoney(precio.miembro)}
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-xs font-medium text-primary">
                    <Package className="h-3.5 w-3.5" />
                    {lot.currentAmount}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
