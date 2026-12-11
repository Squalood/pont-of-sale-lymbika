import {
  ArrowLeftRight,
  CalendarClock,
  FileText,
  LayoutDashboard,
  Package,
  Receipt,
  RotateCcw,
  ScanSearch,
  ShoppingBag,
  Vault,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

/** Acción de Users & Permissions de un content type: `api::venta-pos.venta-pos.find`. */
const api = (ct: string, accion: string) => `api::${ct}.${ct}.${accion}`;

/**
 * Casilla Pos-admin → verX: el rol puede ver esa sección. Va aparte de los permisos de datos
 * porque el cajero necesita leer ventas y cajas para vender, y aun así se le puede ocultar el
 * historial. Las casillas viven en `Lymbika-Backend/src/api/pos-admin/utils/secciones.ts`.
 */
const ver = (seccion: string) => `api::pos-admin.pos-admin.ver${seccion}`;

export interface SeccionAdmin {
  href: string;
  label: string;
  icon: LucideIcon;
  /**
   * Lo que pide la sección para mostrarse: su casilla Pos-admin → verX (lo decide quien
   * configura el rol) y los permisos de Strapi sin los que no carga (lo que lee al abrir, no sus
   * botones; así una sección marcada nunca abre a medias). Si falta alguno, no sale en el menú
   * y la ruta no abre.
   */
  requiere: string[];
}

// Dos bloques: lo que pasa en caja (ventas, dinero) y lo que hay en anaqueles (inventario).
export const GRUPOS_ADMIN: { title: string; items: SeccionAdmin[] }[] = [
  {
    title: "Ventas",
    items: [
      {
        href: "/admin/dashboard",
        label: "Dashboard",
        icon: LayoutDashboard,
        requiere: [ver("Dashboard"), api("venta-pos", "find"), api("compra-pos", "find"), api("product", "find")],
      },
      { href: "/admin/ventas", label: "Historial de Ventas", icon: Receipt, requiere: [ver("Ventas"), api("venta-pos", "find")] },
      { href: "/admin/cajas", label: "Historial de Cajas", icon: Vault, requiere: [ver("Cajas"), api("caja-pos", "find")] },
      { href: "/admin/devoluciones", label: "Devoluciones", icon: RotateCcw, requiere: [ver("Devoluciones"), api("devolucion-pos", "find")] },
      { href: "/admin/facturas", label: "Facturas", icon: FileText, requiere: [ver("Facturas"), api("factura", "find")] },
    ],
  },
  {
    title: "Inventario",
    items: [
      { href: "/admin/compras", label: "Compras", icon: ShoppingBag, requiere: [ver("Compras"), api("compra-pos", "find")] },
      { href: "/admin/productos", label: "Productos", icon: Package, requiere: [ver("Productos"), api("product", "find")] },
      { href: "/admin/traspasos", label: "Traspasos", icon: ArrowLeftRight, requiere: [ver("Traspasos"), api("stock-transfer", "find")] },
      { href: "/admin/stock", label: "Stock por farmacia", icon: Warehouse, requiere: [ver("Stock"), api("pos-stock", "levels")] },
      { href: "/admin/caducidades", label: "Caducidades", icon: CalendarClock, requiere: [ver("Caducidades"), api("inventory-lot", "find")] },
      { href: "/admin/lotes", label: "Rastreo de lotes", icon: ScanSearch, requiere: [ver("Lotes"), api("pos-stock", "lotTrace")] },
    ],
  },
];

export const SECCIONES_ADMIN = GRUPOS_ADMIN.flatMap((g) => g.items);

export function seccionPermitida(seccion: SeccionAdmin, puede: (accion: string) => boolean): boolean {
  return seccion.requiere.every(puede);
}

const esCasillaSeccion = (accion: string) => accion.startsWith("api::pos-admin.");

/**
 * Cómo va la sección en el menú:
 * - "visible": tiene su casilla verX y todos los permisos de datos.
 * - "faltanDatos": tiene la casilla pero le falta algún permiso para leer sus datos. Sale en gris
 *   con lo que falta, para que quien configura el rol vea qué casilla marcar (antes la sección
 *   simplemente no aparecía y no había cómo saber por qué).
 * - "oculta": no tiene la casilla: el rol no debe ver esa sección.
 */
export function estadoSeccion(
  seccion: SeccionAdmin,
  puede: (accion: string) => boolean
): "visible" | "faltanDatos" | "oculta" {
  if (!seccion.requiere.filter(esCasillaSeccion).every(puede)) return "oculta";
  return seccion.requiere.every(puede) ? "visible" : "faltanDatos";
}

/** Permisos de datos que le faltan al rol para la sección, como se ven en Strapi: "Inventory-lot → find". */
export function permisosFaltantes(seccion: SeccionAdmin, puede: (accion: string) => boolean): string[] {
  return seccion.requiere.filter((a) => !esCasillaSeccion(a) && !puede(a)).map(etiquetaPermiso);
}

/** "api::inventory-lot.inventory-lot.find" → "Inventory-lot → find", como en Users & Permissions. */
export function etiquetaPermiso(accion: string): string {
  const m = accion.match(/^api::([^.]+)\.[^.]+\.(.+)$/);
  if (!m) return accion;
  return `${m[1].charAt(0).toUpperCase()}${m[1].slice(1)} → ${m[2]}`;
}

/** Sección a la que pertenece una ruta del admin (también sus subrutas). */
export function seccionDeRuta(pathname: string): SeccionAdmin | undefined {
  return SECCIONES_ADMIN.find((s) => pathname === s.href || pathname.startsWith(`${s.href}/`));
}
