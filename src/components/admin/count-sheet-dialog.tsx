"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2, Printer } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getHojaConteoCatalog,
  getHojaConteoLocation,
  type HojaConteoLocationData,
  type HojaConteoProduct,
} from "@/api/getHojaConteo";
import { buildHojaConteo, type HojaConteoAlcance } from "@/lib/hoja-conteo";
import { printHojaConteo } from "@/lib/print-hoja-conteo";
import { fmtInt } from "@/lib/format";
import type { PharmacyType } from "@/types/pharmacy";
import { LocationSelect, locationName, toLocation } from "./location-select";

const TODAS_CATEGORIAS = "__todas__";

interface CountSheetDialogProps {
  open: boolean;
  onClose: () => void;
  pharmacies: PharmacyType[];
  /** Ubicación con la que abre (BODEGA o documentId de farmacia; nunca "Todas"). */
  defaultLocation: string;
}

/**
 * Hoja de conteo físico por ubicación (fase 1 del inventario, docs/inventario-fisico.md): se
 * imprime y se llena a mano. No escribe nada; lo contado se aplica después con Cuadrar.
 *
 * El catálogo se pide al abrir; el stock y los lotes, cada vez que se cambia de ubicación. Los
 * filtros (categoría, alcance, mostrar sistema) se aplican aquí sin volver a pedir. La impresión
 * se lanza directo desde el clic con los datos ya cargados, para que el navegador no bloquee la
 * pestaña nueva.
 */
export function CountSheetDialog({ open, onClose, pharmacies, defaultLocation }: CountSheetDialogProps) {
  const [location, setLocation] = useState(defaultLocation);
  const [catalog, setCatalog] = useState<HojaConteoProduct[] | null>(null);
  const [data, setData] = useState<HojaConteoLocationData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState(TODAS_CATEGORIAS);
  const [alcance, setAlcance] = useState<HojaConteoAlcance>("ubicacion");
  // Marcado por defecto: normalmente cuenta alguien de confianza y ver el número esperado
  // permite recontar en el momento lo que no cuadra. Desmarcarlo da conteo ciego.
  const [showSystem, setShowSystem] = useState(true);

  // Al abrir: catálogo fresco (por si se dieron de alta productos) y la ubicación por defecto.
  const [catalogError, setCatalogError] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    setLocation(defaultLocation);
    setCatalog(null);
    setCatalogError(null);
    getHojaConteoCatalog()
      .then((c) => {
        if (alive) setCatalog(c);
      })
      .catch((err) => {
        if (alive) setCatalogError(err instanceof Error ? err.message : "No se pudo cargar el catálogo");
      });
    return () => {
      alive = false;
    };
  }, [open, defaultLocation]);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setData(null);
    setError(null);
    getHojaConteoLocation(toLocation(location))
      .then((d) => {
        if (alive) setData(d);
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : "No se pudo cargar el stock");
      });
    return () => {
      alive = false;
    };
  }, [open, location]);

  const nombre = locationName(location, pharmacies);
  const shownError = catalogError ?? error;
  const loading = !shownError && (catalog === null || data === null);

  // Las categorías del selector son las que tienen algo que contar con el alcance elegido.
  const categorias = useMemo(
    () => (catalog && data ? buildHojaConteo(catalog, data, { alcance, category: null }).groups : []),
    [catalog, data, alcance]
  );
  const categoryValue = categorias.some((g) => g.category === category) ? category : TODAS_CATEGORIAS;

  const hoja = useMemo(
    () =>
      catalog && data
        ? buildHojaConteo(catalog, data, {
            alcance,
            category: categoryValue === TODAS_CATEGORIAS ? null : categoryValue,
          })
        : null,
    [catalog, data, alcance, categoryValue]
  );

  const alcanceLabel = alcance === "ubicacion" ? `Lo que el sistema marca en ${nombre}` : "Todo el catálogo activo";

  function handlePrint() {
    if (!hoja || !data) return;
    const ok = printHojaConteo(hoja, {
      locationName: nombre,
      category: categoryValue === TODAS_CATEGORIAS ? null : categoryValue,
      alcanceLabel,
      showSystem,
      fetchedAt: data.fetchedAt,
    });
    if (!ok) {
      toast.error("El navegador bloqueó la ventana de impresión", {
        description: "Permite ventanas emergentes para este sitio y vuelve a intentar.",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Hoja de conteo físico</DialogTitle>
          <DialogDescription>
            Para imprimir y llenar a mano. No cambia nada en el sistema: lo contado se captura después
            con <strong>Cuadrar</strong>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <div className="space-y-1.5">
            <Label>Ubicación</Label>
            <LocationSelect value={location} onChange={setLocation} pharmacies={pharmacies} className="w-full" />
          </div>

          <div className="space-y-1.5">
            <Label>Incluir</Label>
            <Select value={alcance} onValueChange={(v) => setAlcance(v as HojaConteoAlcance)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ubicacion">Lo que el sistema marca en {nombre}</SelectItem>
                <SelectItem value="catalogo">Todo el catálogo activo</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {alcance === "ubicacion"
                ? "Productos con stock o lotes aquí. Lo que aparezca y no esté en la lista se anota al final de la hoja."
                : "También los productos que el sistema cree que no están aquí. La hoja sale mucho más larga."}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label>Categoría</Label>
            <Select value={categoryValue} onValueChange={setCategory} disabled={loading}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODAS_CATEGORIAS}>Todas las categorías</SelectItem>
                {categorias.map((g) => (
                  <SelectItem key={g.category} value={g.category}>
                    {g.category} ({fmtInt(g.items.length)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">Para contar por partes, una hoja por categoría.</p>
          </div>

          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={showSystem} onCheckedChange={(v) => setShowSystem(v === true)} className="mt-0.5" />
            <span>
              Mostrar lo que marca el sistema
              <span className="block text-xs text-muted-foreground">
                Sirve para recontar en el momento lo que no cuadra. Desmárcalo para un conteo ciego
                (cuando cuenta alguien de la misma farmacia): no ve qué número espera el sistema y no
                puede &quot;acomodar&quot; el conteo para que cuadre.
              </span>
            </span>
          </label>

          <div className="rounded-md bg-muted/50 px-3 py-2">
            {shownError ? (
              <p className="text-destructive">{shownError}</p>
            ) : loading || !hoja || !data ? (
              <p className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Cargando stock y lotes de {nombre}…
              </p>
            ) : (
              <p>
                <span className="font-semibold">{fmtInt(hoja.products)}</span> productos ·{" "}
                <span className="font-semibold">{fmtInt(hoja.lots)}</span> lotes
                <span className="block text-xs text-muted-foreground">
                  Foto del sistema de las{" "}
                  {new Date(data.fetchedAt).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}.
                </span>
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cerrar</Button>
          <Button onClick={handlePrint} disabled={loading || !hoja || hoja.products === 0} className="gap-2">
            <Printer className="h-4 w-4" /> Imprimir hoja
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
