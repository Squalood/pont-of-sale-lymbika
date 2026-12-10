"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Info, AlertTriangle, RotateCw } from "lucide-react";
import { postCaja } from "@/api/postCaja";
import { fetchCajaAbierta } from "@/api/getCajaAbierta";
import { fetchPharmacies } from "@/api/getPharmacies";
import { ForbiddenError, getUser } from "@/lib/auth";
import { PharmacyType } from "@/types/pharmacy";
import { fmtMoney } from "@/lib/format";
import { resolvePosConfig } from "@/lib/pos-config";

/** Texto para el operador: el 403 llega como ForbiddenError con mensaje "403", que no dice nada. */
function describirError(err: unknown): string {
  if (err instanceof ForbiddenError) return "tu usuario no tiene permiso para esta consulta";
  return err instanceof Error ? err.message : "error desconocido";
}

interface AperturaCajaDialogProps {
  open: boolean;
  onSuccess: (pharmacyId: string) => void;
  /** Farmacia guardada en la computadora: si ya tiene caja abierta se conecta sin preguntar. */
  defaultPharmacyId?: string;
  /**
   * Modo "cambiar sucursal" (con una caja ya abierta): se puede cancelar y no se conecta
   * solo. `currentPharmacyId` marca la sucursal actual en la lista.
   */
  onCancel?: () => void;
  currentPharmacyId?: string;
  /** Si viene, no deja elegir: muestra el motivo y solo el botón de cancelar. */
  bloqueo?: string;
  /**
   * El rol no puede cambiar de sucursal: el selector se queda en `defaultPharmacyId`.
   * Si la computadora aún no tiene farmacia (o la guardada ya no está activa) sí deja elegir,
   * para no dejar a nadie sin poder abrir caja.
   */
  fijarFarmacia?: boolean;
}

export function AperturaCajaDialog({
  open,
  onSuccess,
  defaultPharmacyId,
  onCancel,
  currentPharmacyId,
  bloqueo,
  fijarFarmacia = false,
}: AperturaCajaDialogProps) {
  const cambiando = !!onCancel;
  const [fondoInicial, setFondoInicial] = useState("");
  const [tipoCambio, setTipoCambio] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [cajaYaAbierta, setCajaYaAbierta] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pharmacies, setPharmacies] = useState<PharmacyType[]>([]);
  const [pharmacyId, setPharmacyId] = useState<string>(defaultPharmacyId ?? "");
  const [cargandoFarmacias, setCargandoFarmacias] = useState(true);
  const [errorFarmacias, setErrorFarmacias] = useState<string | null>(null);
  const [intentoFarmacias, setIntentoFarmacias] = useState(0);

  // Auto-check al abrir: si defaultPharmacyId tiene caja, conectar directo
  useEffect(() => {
    if (!open) return;
    if (!defaultPharmacyId) {
      setChecking(false);
      return;
    }
    setChecking(true);
    fetchCajaAbierta(defaultPharmacyId)
      .then((existente) => { if (existente) onSuccess(defaultPharmacyId); })
      .catch((err) =>
        setError(`No se pudo revisar si esta farmacia ya tiene caja abierta: ${describirError(err)}.`),
      )
      .finally(() => setChecking(false));
  }, [open, onSuccess, defaultPharmacyId]);

  // Antes el error se tragaba y el selector quedaba vacío sin explicación.
  useEffect(() => {
    if (!open) return;
    setCargandoFarmacias(true);
    setErrorFarmacias(null);
    fetchPharmacies()
      .then((data) => {
        setPharmacies(data);
        if (data.length === 1) setPharmacyId(data[0].documentId);
      })
      .catch((err) => setErrorFarmacias(describirError(err)))
      .finally(() => setCargandoFarmacias(false));
  }, [open, intentoFarmacias]);

  function handlePharmacyChange(id: string) {
    setPharmacyId(id);
    setCajaYaAbierta(false);
    setError(null);
    setChecking(true);
    fetchCajaAbierta(id)
      .then((existente) => { if (existente) setCajaYaAbierta(true); })
      .catch((err) =>
        setError(`No se pudo revisar si esta farmacia ya tiene caja abierta: ${describirError(err)}.`),
      )
      .finally(() => setChecking(false));
  }

  const farmaciaFija =
    fijarFarmacia && !!defaultPharmacyId && pharmacies.some((p) => p.documentId === defaultPharmacyId);

  // Una farmacia que no acepta dólares no necesita tipo de cambio: la caja lo guarda vacío.
  const pideTipoCambio = resolvePosConfig(
    pharmacies.find((p) => p.documentId === pharmacyId)?.posConfig,
  ).pagoUSD;
  const fondoNum = parseFloat(fondoInicial);
  const tipoCambioNum = parseFloat(tipoCambio);
  const canSubmit =
    fondoNum > 0 && (!pideTipoCambio || tipoCambioNum > 0) && !!pharmacyId && !loading && !checking;

  async function handleSubmit() {
    if (!canSubmit) return;
    setLoading(true);
    setError(null);

    try {
      const existente = await fetchCajaAbierta(pharmacyId);
      if (existente) {
        onSuccess(pharmacyId);
        return;
      }
      const user = getUser();
      await postCaja({
        fecha: new Date().toISOString(),
        fondoInicial: fondoNum,
        tipoCambio: pideTipoCambio ? tipoCambioNum : null,
        estado: "Abierta",
        operador: user?.username ?? "desconocido",
        pharmacy: pharmacyId,
      });
      onSuccess(pharmacyId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al abrir la caja");
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v && onCancel && !loading) onCancel(); }}>
      <DialogContent
        className="sm:max-w-md"
        aria-describedby={undefined}
        // Sin caja no hay a dónde regresar: la apertura no se puede cerrar.
        onEscapeKeyDown={(e) => { if (!cambiando) e.preventDefault(); }}
        onPointerDownOutside={(e) => { if (!cambiando) e.preventDefault(); }}
        onInteractOutside={(e) => { if (!cambiando) e.preventDefault(); }}
        showCloseButton={cambiando}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">{cambiando ? "Cambiar de sucursal" : "Apertura de Caja"}</DialogTitle>
          {!checking && (
            <p className="text-sm text-muted-foreground">
              {cambiando
                ? "Si la sucursal ya tiene caja abierta te conectas a ella; si no, abres una nueva. La caja de la sucursal actual sigue abierta."
                : "Ingresa los datos para abrir la caja del día."}
            </p>
          )}
        </DialogHeader>

        {bloqueo && (
          <div className="space-y-4 py-2">
            <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{bloqueo}</p>
            </div>
            <Button variant="outline" className="w-full" onClick={onCancel}>
              Regresar a la venta
            </Button>
          </div>
        )}

        {checking && (
          <div className="flex flex-col items-center gap-3 py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Verificando caja...</p>
          </div>
        )}

        <div className={checking || bloqueo ? "hidden" : "space-y-5 py-2"}>
          <div className="space-y-2">
            <Label>Farmacia</Label>
            <Select value={pharmacyId} onValueChange={handlePharmacyChange} disabled={farmaciaFija}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Selecciona una farmacia" />
              </SelectTrigger>
              <SelectContent>
                {pharmacies.map((p) => (
                  <SelectItem key={p.documentId} value={p.documentId}>
                    {p.nombre}
                    {p.documentId === currentPharmacyId && " (actual)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {farmaciaFija && (
              <p className="text-xs text-muted-foreground">
                Esta computadora está asignada a esta farmacia. Para cambiarla, pide ayuda a un
                administrador.
              </p>
            )}

            {errorFarmacias && (
              <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <p>
                    No se pudieron cargar las farmacias: {errorFarmacias}. Sin la lista no se
                    puede abrir ni cambiar de caja.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1.5 border-red-300 text-red-700 hover:bg-red-100"
                    onClick={() => setIntentoFarmacias((n) => n + 1)}
                    disabled={cargandoFarmacias}
                  >
                    <RotateCw className={`h-3.5 w-3.5 ${cargandoFarmacias ? "animate-spin" : ""}`} />
                    Reintentar
                  </Button>
                </div>
              </div>
            )}

            {!errorFarmacias && !cargandoFarmacias && pharmacies.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No hay farmacias activas. Revisa en Strapi que alguna tenga estado &quot;activo&quot;.
              </p>
            )}
          </div>

          {cajaYaAbierta ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-700">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <p>Esta farmacia ya tiene una caja abierta. ¿Deseas conectarte a ella?</p>
              </div>
              <Button onClick={() => onSuccess(pharmacyId)} disabled={loading}>
                Conectar a caja existente
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="fondo-inicial">Fondo inicial</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    $
                  </span>
                  <Input
                    id="fondo-inicial"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    className="pl-7"
                    value={fondoInicial}
                    onChange={(e) => setFondoInicial(e.target.value)}
                  />
                </div>
              </div>

              {pideTipoCambio && (
                <div className="space-y-2">
                  <Label htmlFor="tipo-cambio">Tipo de cambio (USD → MXN)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                      $
                    </span>
                    <Input
                      id="tipo-cambio"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      className="pl-7"
                      value={tipoCambio}
                      onChange={(e) => setTipoCambio(e.target.value)}
                    />
                  </div>
                  {tipoCambioNum > 0 && (
                    <p className="text-xs text-muted-foreground">
                      1 USD = {fmtMoney(tipoCambioNum)} MXN
                    </p>
                  )}
                </div>
              )}

              {error && (
                <p className="text-sm text-destructive">{error}</p>
              )}

              <Button
                className="w-full"
                disabled={!canSubmit}
                onClick={handleSubmit}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Abriendo caja...
                  </>
                ) : (
                  "Abrir Caja"
                )}
              </Button>
            </>
          )}

          {cambiando && (
            <Button variant="ghost" className="w-full" onClick={onCancel} disabled={loading}>
              Cancelar
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
