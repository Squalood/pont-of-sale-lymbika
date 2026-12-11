"use client";

import { useMemo, useState } from "react";
import { type DateRange } from "react-day-picker";
import { Download, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FacturaType } from "@/types/factura";
import { FacturaDetailDialog } from "@/components/admin/factura-detail-dialog";
import { EstadoFacturaBadge, ESTADO_FACTURA_LABEL } from "@/components/admin/estado-factura-badge";
import { PeriodFilter } from "@/components/admin/period-filter";
import { TablePagination } from "@/components/admin/table-pagination";
import { ResumenCifra, ResumenTabla } from "@/components/admin/resumen-tabla";
import { folioVisible } from "@/lib/factura-folio";
import { fmtDateShort, inRange, resolveRange, type Period } from "@/lib/date-range";
import { csvStamp, downloadCSV } from "@/lib/csv";
import { fmtMoney } from "@/lib/format";
import { PERMISO_EXPORTAR_CSV, usePermisos, permisoApi } from "@/lib/permisos-context";
import { SucursalFilter, type SucursalOpcion } from "@/components/admin/sucursal-filter";

const PAGE_SIZE = 20;
// Facturas hay pocas y las pendientes de cobro pueden ser de meses atrás.
const DEFAULT_PERIOD: Period = "todo";
const TODAS = "todas";
const TODOS = "todos";

type EstadoPago = FacturaType["estadoPago"];

const ESTADO_PAGO_LABEL: Record<EstadoPago, string> = {
  pendiente: "Pendiente",
  pagada: "Pagada",
  pagada_parcial: "Pago parcial",
};

function EstadoPagoBadge({ ep }: { ep: EstadoPago | null | undefined }) {
  const estado: EstadoPago = ep ?? "pendiente";
  if (estado === "pagada") {
    return <Badge className="bg-emerald-600 text-white border-emerald-600">{ESTADO_PAGO_LABEL[estado]}</Badge>;
  }
  if (estado === "pagada_parcial") {
    return <Badge variant="outline" className="border-blue-400 text-blue-700">{ESTADO_PAGO_LABEL[estado]}</Badge>;
  }
  return <Badge variant="secondary" className="bg-amber-100 text-amber-800 border-amber-300">{ESTADO_PAGO_LABEL[estado]}</Badge>;
}

/** Solo las emitidas cuentan: un borrador todavía no es factura y una cancelada ya no lo es. */
function esVigente(f: FacturaType): boolean {
  return f.estado === "emitida";
}

/** Lo que falta por cobrar de las facturas vigentes que no están pagadas por completo. */
function porCobrar(facturas: FacturaType[]): number {
  return facturas
    .filter((f) => esVigente(f) && f.estadoPago !== "pagada")
    .reduce((s, f) => s + Math.max(0, (f.total ?? 0) - (f.montoPagado ?? 0)), 0);
}

interface FacturasTableProps {
  facturas: FacturaType[];
  onNuevaFactura: () => void;
  onEditar: (factura: FacturaType) => void;
  /** Sin Pos-admin → verTodasSucursales: el filtro de sucursal se muestra fijo en esta. */
  sucursalFija?: SucursalOpcion | null;
}

export function FacturasTable({ facturas: initialFacturas, onNuevaFactura, onEditar, sucursalFija }: FacturasTableProps) {
  const puedeCrearFactura = usePermisos().puede(permisoApi("factura", "create"));
  // Copia local para reflejar al instante lo que cambia el detalle (marcar pagada, etc.) sin
  // volver a pedir todo. Cuando la página trae datos nuevos (refetch), la copia se reemplaza.
  const [facturas, setFacturas] = useState<FacturaType[]>(initialFacturas);
  const [prevInitial, setPrevInitial] = useState(initialFacturas);
  if (prevInitial !== initialFacturas) {
    setPrevInitial(initialFacturas);
    setFacturas(initialFacturas);
  }

  const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD);
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [search, setSearch] = useState("");
  const [pharmacyFilter, setPharmacyFilter] = useState(TODAS);
  const [estadoFilter, setEstadoFilter] = useState(TODOS);
  const [estadoPagoFilter, setEstadoPagoFilter] = useState(TODOS);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<FacturaType | null>(null);
  // Facturas marcadas para sumar (independiente de la que se abre en el detalle).
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());

  function handlePeriod(p: Period) { setPeriod(p); setDateRange(undefined); setPage(1); }
  function handleSearch(v: string) { setSearch(v); setPage(1); }
  function handlePharmacy(v: string) { setPharmacyFilter(v); setPage(1); }
  function handleEstado(v: string) { setEstadoFilter(v); setPage(1); }
  function handleEstadoPago(v: string) { setEstadoPagoFilter(v); setPage(1); }

  function handleDateRange(range: DateRange | undefined) {
    setDateRange(range);
    if (range?.from) setPeriod("custom");
    setPage(1);
  }

  function clearDateRange() {
    setDateRange(undefined);
    setPeriod(DEFAULT_PERIOD);
    setPage(1);
  }

  const pharmacias = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of facturas) {
      if (f.pharmacy?.documentId) map.set(f.pharmacy.documentId, f.pharmacy.nombre);
    }
    return Array.from(map, ([documentId, nombre]) => ({ documentId, nombre }));
  }, [facturas]);
  // La tabla ya es ancha: la columna de sucursal solo aparece si hay más de una.
  const showSucursal = pharmacias.length > 1;

  const range = useMemo(() => resolveRange(period, dateRange), [period, dateRange]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return facturas.filter((f) => {
      if (!inRange(f.fecha, range)) return false;
      if (pharmacyFilter !== TODAS && f.pharmacy?.documentId !== pharmacyFilter) return false;
      if (estadoFilter !== TODOS && f.estado !== estadoFilter) return false;
      // Un borrador no tiene estado de pago: solo aparece con "Todos los pagos".
      if (
        estadoPagoFilter !== TODOS &&
        (f.estado === "borrador" || (f.estadoPago ?? "pendiente") !== estadoPagoFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        folioVisible(f.folio).toLowerCase().includes(q) ||
        f.cliente?.toLowerCase().includes(q) ||
        (f.rfc ?? "").toLowerCase().includes(q)
      );
    });
  }, [facturas, range, pharmacyFilter, estadoFilter, estadoPagoFilter, search]);

  const resumen = useMemo(() => {
    const vigentes = filtered.filter(esVigente);
    return {
      emitidas: vigentes.length,
      total: vigentes.reduce((s, f) => s + (f.total ?? 0), 0),
      porCobrar: porCobrar(filtered),
      borradores: filtered.filter((f) => f.estado === "borrador").length,
      canceladas: filtered.filter((f) => f.estado === "cancelada").length,
    };
  }, [filtered]);

  // Solo cuentan las marcadas que siguen visibles: si un filtro oculta una, sale de la
  // suma, para que lo que se ve en la tabla cuadre con el total mostrado.
  const seleccion = useMemo(() => {
    const items = filtered.filter((f) => checkedIds.has(f.documentId));
    return {
      count: items.length,
      total: items.reduce((s, f) => s + (f.total ?? 0), 0),
      porCobrar: porCobrar(items),
    };
  }, [filtered, checkedIds]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // La casilla del encabezado marca todas las filtradas, no solo las de esta página: lo que
  // se quiere sumar suele ser "todas las pendientes de este cliente".
  const allVisibleChecked =
    filtered.length > 0 && filtered.every((f) => checkedIds.has(f.documentId));

  function toggleAll() {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleChecked) filtered.forEach((f) => next.delete(f.documentId));
      else filtered.forEach((f) => next.add(f.documentId));
      return next;
    });
  }

  function toggleOne(documentId: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(documentId)) next.delete(documentId);
      else next.add(documentId);
      return next;
    });
  }

  function handleUpdated(documentId: string, patch: Partial<FacturaType>) {
    setFacturas((prev) =>
      prev.map((f) => (f.documentId === documentId ? { ...f, ...patch } : f))
    );
    setSelected((prev) => (prev?.documentId === documentId ? { ...prev, ...patch } : prev));
  }

  // Los botones de CSV solo con la casilla Pos-admin → exportarCSV.
  const puedeCSV = usePermisos().puede(PERMISO_EXPORTAR_CSV);

  function exportCSV() {
    downloadCSV(
      `facturas_${csvStamp(range.from, range.to)}.csv`,
      [
        "Folio",
        "Fecha",
        "Cliente",
        "RFC",
        "Uso CFDI",
        "Forma de pago",
        "Sucursal",
        "Subtotal",
        "IVA 16%",
        "IVA 8%",
        "Total",
        "Pagado",
        "Estado factura",
        "Estado pago",
      ],
      filtered.map((f) => [
        folioVisible(f.folio),
        fmtDateShort(new Date(f.fecha)),
        f.cliente ?? "",
        f.rfc ?? "",
        f.usoCfdi ?? "",
        f.formaDePago ?? "",
        f.pharmacy?.nombre ?? "",
        (f.subtotal ?? 0).toFixed(2),
        (f.iva16 ?? 0).toFixed(2),
        (f.iva8 ?? 0).toFixed(2),
        (f.total ?? 0).toFixed(2),
        (f.montoPagado ?? 0).toFixed(2),
        ESTADO_FACTURA_LABEL[f.estado],
        f.estado === "borrador" ? "" : ESTADO_PAGO_LABEL[f.estadoPago ?? "pendiente"],
      ])
    );
  }

  const colCount = showSucursal ? 11 : 10;

  return (
    <div className="space-y-4">
      <PeriodFilter
        period={period}
        dateRange={dateRange}
        onPeriodChange={handlePeriod}
        onDateRangeChange={handleDateRange}
        onClear={clearDateRange}
      >
        <Input
          placeholder="Folio, cliente o RFC"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-56"
        />
        <SucursalFilter pharmacias={pharmacias} value={pharmacyFilter} onChange={handlePharmacy} fija={sucursalFija} />
        <Select value={estadoFilter} onValueChange={handleEstado}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos los estados</SelectItem>
            <SelectItem value="borrador">{ESTADO_FACTURA_LABEL.borrador}</SelectItem>
            <SelectItem value="emitida">{ESTADO_FACTURA_LABEL.emitida}</SelectItem>
            <SelectItem value="cancelada">{ESTADO_FACTURA_LABEL.cancelada}</SelectItem>
          </SelectContent>
        </Select>
        <Select value={estadoPagoFilter} onValueChange={handleEstadoPago}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Pago" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos los pagos</SelectItem>
            <SelectItem value="pendiente">{ESTADO_PAGO_LABEL.pendiente}</SelectItem>
            <SelectItem value="pagada">{ESTADO_PAGO_LABEL.pagada}</SelectItem>
            <SelectItem value="pagada_parcial">{ESTADO_PAGO_LABEL.pagada_parcial}</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto flex items-center gap-2">
          {puedeCSV && (
            <Button variant="outline" onClick={exportCSV} disabled={filtered.length === 0}>
              <Download className="mr-1.5 h-4 w-4" />
              CSV
            </Button>
          )}
          {puedeCrearFactura && (
            <Button onClick={onNuevaFactura}>
              <Plus className="mr-1.5 h-4 w-4" />
              Nueva factura
            </Button>
          )}
        </div>
      </PeriodFilter>

      <ResumenTabla>
        <ResumenCifra>{resumen.emitidas}</ResumenCifra> factura{resumen.emitidas !== 1 ? "s" : ""} · Total:{" "}
        <ResumenCifra>{fmtMoney(resumen.total)}</ResumenCifra>
        {resumen.porCobrar > 0 && (
          <>
            {" · "}Por cobrar: <ResumenCifra>{fmtMoney(resumen.porCobrar)}</ResumenCifra>
          </>
        )}
        {resumen.borradores > 0 && ` · ${resumen.borradores} borrador${resumen.borradores !== 1 ? "es" : ""}`}
        {resumen.canceladas > 0 && ` · ${resumen.canceladas} cancelada${resumen.canceladas !== 1 ? "s" : ""}`}
      </ResumenTabla>

      {seleccion.count > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2 text-sm">
          <span>
            <strong>{seleccion.count}</strong> seleccionada{seleccion.count !== 1 ? "s" : ""}
            {" · "}Total: <strong className="tabular-nums">{fmtMoney(seleccion.total)}</strong>
            {seleccion.porCobrar > 0 && (
              <>
                {" · "}Por cobrar:{" "}
                <strong className="tabular-nums">{fmtMoney(seleccion.porCobrar)}</strong>
              </>
            )}
          </span>
          <Button size="sm" variant="ghost" onClick={() => setCheckedIds(new Set())}>
            Limpiar
          </Button>
        </div>
      )}

      <div className="rounded-lg border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={allVisibleChecked}
                  onCheckedChange={toggleAll}
                  aria-label="Seleccionar todas las facturas filtradas"
                  disabled={filtered.length === 0}
                />
              </TableHead>
              <TableHead>Folio</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>RFC</TableHead>
              {showSucursal && <TableHead>Sucursal</TableHead>}
              <TableHead>Uso CFDI</TableHead>
              <TableHead>Forma de pago</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-center">Estado</TableHead>
              <TableHead className="text-center">Pago</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={colCount} className="py-8 text-center text-muted-foreground">
                  No hay facturas que coincidan con los filtros
                </TableCell>
              </TableRow>
            ) : (
              paginated.map((f) => (
                <TableRow
                  key={f.documentId}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => setSelected(f)}
                >
                  {/* stopPropagation: marcar la casilla no debe abrir el detalle de la fila. */}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={checkedIds.has(f.documentId)}
                      onCheckedChange={() => toggleOne(f.documentId)}
                      aria-label={`Seleccionar factura ${folioVisible(f.folio) || f.cliente}`}
                    />
                  </TableCell>
                  <TableCell className="font-mono text-sm font-medium">{folioVisible(f.folio) || "—"}</TableCell>
                  {/* Sin hora: la fecha de la factura se elige en un calendario, la hora no significa nada. */}
                  <TableCell className="text-sm font-medium">{fmtDateShort(new Date(f.fecha))}</TableCell>
                  <TableCell className="font-medium">{f.cliente}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{f.rfc || "—"}</TableCell>
                  {showSucursal && (
                    <TableCell className="text-sm text-muted-foreground">{f.pharmacy?.nombre ?? "—"}</TableCell>
                  )}
                  <TableCell className="text-xs">{f.usoCfdi || "—"}</TableCell>
                  <TableCell className="text-sm">{f.formaDePago || "—"}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {fmtMoney(f.total ?? 0)}
                  </TableCell>
                  <TableCell className="text-center">
                    <EstadoFacturaBadge estado={f.estado} />
                  </TableCell>
                  <TableCell className="text-center">
                    {f.estado === "borrador" ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <EstadoPagoBadge ep={f.estadoPago} />
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <TablePagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          label={`${filtered.length} ${filtered.length === 1 ? "factura" : "facturas"}`}
        />
      )}

      <FacturaDetailDialog
        factura={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
        onUpdated={(patch) => selected && handleUpdated(selected.documentId, patch)}
        onEdit={(factura) => {
          setSelected(null);
          onEditar(factura);
        }}
      />
    </div>
  );
}
