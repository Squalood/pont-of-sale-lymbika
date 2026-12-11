"use client";

import { useState, useMemo } from "react";
import { Download } from "lucide-react";
import { type DateRange } from "react-day-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { CajaDetailDialog } from "@/components/admin/caja-detail-dialog";
import { PeriodFilter } from "@/components/admin/period-filter";
import { TablePagination } from "@/components/admin/table-pagination";
import { FechaHora } from "@/components/admin/fecha-hora";
import { ResumenCifra, ResumenTabla } from "@/components/admin/resumen-tabla";
import { CajaType } from "@/types/caja";
import { inRange, resolveRange, type Period } from "@/lib/date-range";
import { csvStamp, downloadCSV } from "@/lib/csv";
import { fmtMoney } from "@/lib/format";
import { TODAS, TODOS, useFiltrosIniciales } from "@/hooks/useFiltrosIniciales";
import { PERMISO_EXPORTAR_CSV, usePermisos } from "@/lib/permisos-context";
import { SucursalFilter, type SucursalOpcion } from "@/components/admin/sucursal-filter";

const PAGE_SIZE = 20;
// Una caja por sucursal al día: con "Hoy" casi siempre se vería una sola fila.
const DEFAULT_PERIOD: Period = "semana";

function totalDiff(caja: CajaType): number {
  return (
    Math.abs(caja.diffMXN ?? 0) +
    Math.abs(caja.diffUSD ?? 0) +
    Math.abs(caja.diffCard ?? 0) +
    Math.abs(caja.diffTransfe ?? 0)
  );
}

interface CajasTableProps {
  cajas: CajaType[];
  /** Sin Pos-admin → verTodasSucursales: el filtro de sucursal se muestra fijo en esta. */
  sucursalFija?: SucursalOpcion | null;
}

export function CajasTable({ cajas, sucursalFija }: CajasTableProps) {
  const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD);
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [estadoFilter, setEstadoFilter] = useState(TODOS);
  const [page, setPage] = useState(1);
  const [selectedCaja, setSelectedCaja] = useState<CajaType | null>(null);

  function handlePeriod(p: Period) { setPeriod(p); setDateRange(undefined); setPage(1); }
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

  // Solo las opciones que aparecen en el historial: una que no tiene ninguna caja detrás
  // siempre filtraría a cero.
  const operadores = useMemo(
    () => Array.from(new Set(cajas.map((c) => c.operador).filter(Boolean))).sort(),
    [cajas]
  );

  const pharmacias = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of cajas) {
      if (c.pharmacy?.documentId) map.set(c.pharmacy.documentId, c.pharmacy.nombre);
    }
    return Array.from(map, ([documentId, nombre]) => ({ documentId, nombre }));
  }, [cajas]);

  // Arrancan en quien usa el POS y en la farmacia de esta computadora (ver el hook).
  const { operadorFilter, pharmacyFilter, setOperadorFilter, setPharmacyFilter } =
    useFiltrosIniciales(operadores, pharmacias);

  const range = useMemo(() => resolveRange(period, dateRange), [period, dateRange]);

  const filteredCajas = useMemo(
    () =>
      cajas.filter((c) => {
        if (!inRange(c.fecha, range)) return false;
        if (pharmacyFilter !== TODAS && c.pharmacy?.documentId !== pharmacyFilter) return false;
        if (operadorFilter !== TODOS && c.operador !== operadorFilter) return false;
        if (estadoFilter !== TODOS && c.estado !== estadoFilter) return false;
        return true;
      }),
    [cajas, range, pharmacyFilter, operadorFilter, estadoFilter]
  );

  const resumen = useMemo(() => {
    const cerradas = filteredCajas.filter((c) => c.estado === "Cerrada");
    return {
      abiertas: filteredCajas.length - cerradas.length,
      conDiferencias: cerradas.filter((c) => totalDiff(c) !== 0).length,
    };
  }, [filteredCajas]);

  const totalPages = Math.max(1, Math.ceil(filteredCajas.length / PAGE_SIZE));
  const paginatedCajas = filteredCajas.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Los botones de CSV solo con la casilla Pos-admin → exportarCSV.
  const puedeCSV = usePermisos().puede(PERMISO_EXPORTAR_CSV);

  function exportCSV() {
    downloadCSV(
      `cajas_${csvStamp(range.from, range.to)}.csv`,
      [
        "Apertura",
        "Cierre",
        "Sucursal",
        "Operador",
        "Cerrado por",
        "Fondo inicial (MXN)",
        "Diferencias totales",
        "Estado",
      ],
      filteredCajas.map((c) => [
        new Date(c.fecha).toLocaleString("es-MX"),
        c.closedAt ? new Date(c.closedAt).toLocaleString("es-MX") : "",
        c.pharmacy?.nombre ?? "",
        c.operador ?? "",
        c.closedBy ?? "",
        c.fondoInicial.toFixed(2),
        c.estado === "Cerrada" ? totalDiff(c).toFixed(2) : "",
        c.estado,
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
            <SelectItem value="Abierta">Abierta</SelectItem>
            <SelectItem value="Cerrada">Cerrada</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto">
          {puedeCSV && (
            <Button variant="outline" onClick={exportCSV} disabled={filteredCajas.length === 0}>
              <Download className="mr-1.5 h-4 w-4" />
              CSV
            </Button>
          )}
        </div>
      </PeriodFilter>

      <ResumenTabla>
        <ResumenCifra>{filteredCajas.length}</ResumenCifra> {filteredCajas.length === 1 ? "caja" : "cajas"}
        {resumen.abiertas > 0 && (
          <>
            {" · "}
            <ResumenCifra>{resumen.abiertas}</ResumenCifra> abierta{resumen.abiertas !== 1 ? "s" : ""}
          </>
        )}
        {" · "}
        <ResumenCifra>{resumen.conDiferencias}</ResumenCifra> con diferencias
      </ResumenTabla>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Apertura</TableHead>
              <TableHead>Cierre</TableHead>
              <TableHead>Sucursal</TableHead>
              <TableHead>Operador</TableHead>
              <TableHead>Cerrado por</TableHead>
              <TableHead className="text-right">Fondo inicial</TableHead>
              <TableHead className="text-center">Diferencias</TableHead>
              <TableHead className="text-center">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCajas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                  No hay cajas que coincidan con los filtros
                </TableCell>
              </TableRow>
            ) : (
              paginatedCajas.map((caja) => {
                const diff = caja.estado === "Cerrada" ? totalDiff(caja) : null;
                return (
                  <TableRow
                    key={caja.documentId}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => setSelectedCaja(caja)}
                  >
                    <TableCell>
                      <FechaHora iso={caja.fecha} />
                    </TableCell>
                    <TableCell>
                      {caja.closedAt ? (
                        <FechaHora iso={caja.closedAt} />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {caja.pharmacy?.nombre ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {caja.operador ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {caja.closedBy ?? "—"}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {fmtMoney(caja.fondoInicial)}
                    </TableCell>
                    <TableCell className="text-center">
                      {diff === null ? (
                        <span className="text-muted-foreground">—</span>
                      ) : diff === 0 ? (
                        <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200 font-normal text-xs">
                          Sin diferencias
                        </Badge>
                      ) : (
                        <Badge variant="destructive" className="text-xs">
                          Con diferencias
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={caja.estado === "Abierta" ? "default" : "secondary"}
                        className={caja.estado === "Abierta" ? "bg-emerald-500 hover:bg-emerald-500" : ""}
                      >
                        {caja.estado}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <TablePagination
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
          label={`${filteredCajas.length} ${filteredCajas.length === 1 ? "caja" : "cajas"}`}
        />
      )}

      <CajaDetailDialog
        caja={selectedCaja}
        open={selectedCaja !== null}
        onClose={() => setSelectedCaja(null)}
      />
    </div>
  );
}
