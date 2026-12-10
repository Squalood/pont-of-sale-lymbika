import type { PharmacyPosConfig } from "@/types/pharmacy";
import type { PriceMode } from "@/lib/pricing";

/**
 * Configuración del POS por farmacia (componente `pharmacy.pos-config` en Strapi).
 *
 * Todo viene encendido por defecto: una farmacia sin capturar se comporta como antes
 * de que existiera esta configuración. Solo un `false` explícito apaga algo.
 * El efectivo en pesos no se configura: siempre se acepta (la caja se cuadra en MXN).
 */
export interface PosConfig {
  precioMiembro: boolean;
  precioProveedor: boolean;
  pagoUSD: boolean;
  pagoTarjeta: boolean;
  pagoTransferencia: boolean;
}

export const DEFAULT_POS_CONFIG: PosConfig = {
  precioMiembro: true,
  precioProveedor: true,
  pagoUSD: true,
  pagoTarjeta: true,
  pagoTransferencia: true,
};

/** Junta lo capturado en Strapi con los defaults; `null` en un campo = no capturado = encendido. */
export function resolvePosConfig(raw: PharmacyPosConfig | null | undefined): PosConfig {
  return {
    precioMiembro: raw?.precioMiembro ?? DEFAULT_POS_CONFIG.precioMiembro,
    precioProveedor: raw?.precioProveedor ?? DEFAULT_POS_CONFIG.precioProveedor,
    pagoUSD: raw?.pagoUSD ?? DEFAULT_POS_CONFIG.pagoUSD,
    pagoTarjeta: raw?.pagoTarjeta ?? DEFAULT_POS_CONFIG.pagoTarjeta,
    pagoTransferencia: raw?.pagoTransferencia ?? DEFAULT_POS_CONFIG.pagoTransferencia,
  };
}

/**
 * Tarifa que de verdad aplica al carrito. Los carritos viven en sessionStorage, así que
 * uno puede traer una tarifa que la farmacia ya no ofrece (se apagó a media jornada):
 * en ese caso se cobra a precio regular en vez de respetar la tarifa guardada.
 */
export function allowedPriceMode(mode: PriceMode, config: PosConfig): PriceMode {
  if (mode === "member" && !config.precioMiembro) return "regular";
  if (mode === "proveedor" && !config.precioProveedor) return "regular";
  return mode;
}
