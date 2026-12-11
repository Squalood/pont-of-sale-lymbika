"use client";

import { useState, useMemo } from "react";
import { type DateRange } from "react-day-picker";
import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { DevolucionType } from "@/types/devolucion";
import { DevolucionDetailDialog } from "@/components/admin/devolucion-detail-dialog";
import { PeriodFilter } from "@/components/admin/period-filter";
import { TablePagination } from "@/components/admin/table-pagination";
import { FechaHora } from "@/components/admin/fecha-hora";
import { ResumenCifra, ResumenTabla } from "@/components/admin/resumen-tabla";
import { inRange, resolveRange, type Period } from "@/lib/date-range";
import { csvStamp, downloadCSV } from "@/lib/csv";
import { fmtFolio, fmtMoney } from "@/lib/format";
import { TODAS, TODOS, useFiltrosIniciales } from "@/hooks/useFiltrosIniciales";
import { PERMISO_EXPORTAR_CSV, usePermisos } from "@/lib/permisos-context";
import { SucursalFilter, type SucursalOpcion } from "@/components/admin/sucursal-filter";

const PAGE_SIZE = 20;
const DEFAULT_PERIOD: Period = "hoy";

interface DevolucionesTableProps {
  devoluciones: DevolucionType[];
  /** Sin Pos-admin → verTodasSucursales: el filtro de sucursal se muestra fijo en esta. */
  sucursalFija?: SucursalOpcion | null;
}

export function DevolucionesTable({ devoluciones, sucursalFija }: DevolucionesTableProps) {
  const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD);
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [search, setSearch] = useState("");
  const [estadoFilter, setEstadoFilter] = useState(TODOS);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<DevolucionType | null>(null);

  function handlePeriod(p: Period) { setPeriod(p); setDateRange(undefined); setPage(1); }
  function handleSearch(v: string) { setSearch(v); setPage(1); }
  function handlePharmacy(v: string) { setPharmacyFilter(v); setPage(1); }
  function handleOperador(v: string) { setOperadorFilter(v); setPage(1); }
  function handleEstado(v: string) { setEstadoFilter(v); setPage(1); }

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

  // Solo las opciones que aparecen en el historial: una que no tiene ninguna devolución
  // detrás siempre filtraría a cero.
  const operadores = useMemo(
    () => Array.from(new Set(devoluciones.map((d) => d.operador).filter(Boolean))).sort(),
    [devoluciones]
  );

  const pharmacias = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of devoluciones) {
      const p = d.pharmacies?.[0];
      if (p?.documentId) map.set(p.documentId, p.nombre);
    }
    return Array.from(map, ([documentId, nombre]) => ({ documentId, nombre }));
  }, [devoluciones]);

  // Arrancan en quien usa el POS y en la farmacia de esta computadora (ver el hook).
  const { operadorFilter, pharmacyFilter, setOperadorFilter, setPharmacyFilter } =
    useFiltrosIniciales(operadores, pharmacias);

  const range = useMemo(() => resolveRange(period, dateRange), [period, dateRange]);

  const filtered = useMemo(() => {
    // Encuentra la devolución por su folio o por el de la venta que devolvió: quien busca
    // suele tener el ticket de la venta en la mano, no el folio de la devolución.
    const folio = search.trim().replace(/^#/, "");
    return devoluciones.filter((d) => {
      if (!inRange(d.fecha, range)) return false;
      if (pharmacyFilter !== TODAS && d.pharmacies?.[0]?.documentId !== pharmacyFilter) return false;
      if (operadorFilter !== TODOS && d.operador !== operadorFilter) return false;
      if (estadoFilter !== TODOS && d.estado !== estadoFilter) return false;
      if (
        folio &&
        !fmtFolio(d.id).includes(folio) &&
        !(d.venta && fmtFolio(d.venta.id).includes(folio))
      ) {
        return false;
      }
      return true;
    });
  }, [devoluciones, range, pharmacyFilter, operadorFilter, estadoFilter, search]);

  // Una devolución cancelada no regresó dinero: no entra en el total, igual que las ventas
  // canceladas no entran en los reportes.
  const completadas = filtered.filter((d) => d.estado === "Completada");
  const totalReembolsado = completadas.reduce((sum, d) => sum + d.montoReembolso, 0);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Los botones de CSV solo con la casilla Pos-admin → exportarCSV.
  const puedeCSV = usePermisos().puede(PERMISO_EXPORTAR_CSV);

  function exportCSV() {
    downloadCSV(
      `devoluciones_${csvStamp(range.from, range.to)}.csv`,
      ["Folio", "Fecha", "Venta", "Sucursal", "Operador", "Método", "Motivo", "Reembolso", "Estado"],
      filtered.map((d) => [
        fmtFolio(d.id),
        new Date(d.fecha).toLocaleString("es-MX"),
        d.venta ? fmtFolio(d.venta.id) : "",
        d.pharmacies?.[0]?.nombre ?? "",
        d.operador ?? "",
        d.metodo,
        d.motivo ?? "",
        d.montoReembolso.toFixed(2),
        d.estado,
      ])
    );
  }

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
          placeholder="# devolución o venta"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-48"
        />
        <SucursalFilter pharmacias={pharmacias} value={pharmacyFilter} onChange={handlePharmacy} fija={sucursalFija} />
        <Select value={operadorFilter} onValueChange={handleOperador}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Operador" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos los operadores</SelectItem>
            {operadores.map((op) => (
              <SelectItem key={op} value={op}>
                {op}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={estadoFilter} onValueChange={handleEstado}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos los estados</SelectItem>
            <SelectItem value="Completada">Completada</SelectItem>
            <SelectItem value="Cancelada">Cancelada</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto">
          {puedeCSV && (
            <Button variant="outline" onClick={exportCSV} disabled={filtered.length === 0}>
              <Download className="mr-1.5 h-4 w-4" />
              CSV
            </Button>
          )}
        </div>
      </PeriodFilter>

      <ResumenTabla>
        {completadas.length} {completadas.length === 1 ? "devolución" : "devoluciones"} · Reembolsado:{" "}
        <ResumenCifra>{fmtMoney(totalReembolsado)}</ResumenCifra>
        {filtered.length > completadas.length &&
          ` · ${filtered.length - completadas.length} cancelada${filtered.length - completadas.length !== 1 ? "s" : ""}`}
      </ResumenTabla>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Folio</TableHead>
              <TableHead>Fecha / Hora</TableHead>
              <TableHead>Venta</TableHead>
              <TableHead>Sucursal</TableHead>
              <TableHead>Operador</TableHead>
              <TableHead>Método</TableHead>
              <TableHead>Motivo</TableHead>
              <TableHead className="text-right">Reembolso</TableHead>
              <TableHead className="text-center">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="py-8 text-center text-muted-foreground">
                  No hay devoluciones que coincidan con los filtros
                </TableCell>
              </TableRow>
            ) : (
              paginated.map((dev) => (
                <TableRow
                  key={dev.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => setSelected(dev)}
                >
                  <TableCell className="font-mono text-sm font-medium">{fmtFolio(dev.id)}</TableCell>
                  <TableCell>
                    <FechaHora iso={dev.fecha} />
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {dev.venta ? fmtFolio(dev.venta.id) : "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {dev.pharmacies?.[0]?.nombre ?? "—"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {dev.operador ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{dev.metodo}</Badge>
                  </TableCell>
                  <TableCell
                    className="max-w-40 truncate text-sm text-muted-foreground"
                    title={dev.motivo || undefined}
                  >
                    {dev.motivo || "—"}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {fmtMoney(dev.montoReembolso)}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant={dev.estado === "Completada" ? "default" : "destructive"}>
                      {dev.estado}
                    </Badge>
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
          label={`${filtered.length} ${filtered.length === 1 ? "devolución" : "devoluciones"}`}
        />
      )}

      <DevolucionDetailDialog
        devolucion={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
