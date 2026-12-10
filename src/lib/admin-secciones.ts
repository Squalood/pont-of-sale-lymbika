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

export interface SeccionAdmin {
  href: string;
  label: string;
  icon: LucideIcon;
  /**
   * Permisos de Strapi sin los que la sección no carga (lo que pide al abrir, no sus botones).
   * Si el rol no tiene alguno, la sección no sale en el menú y la ruta no abre.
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
        requiere: [api("venta-pos", "find"), api("compra-pos", "find"), api("product", "find")],
      },
      { href: "/admin/ventas", label: "Historial de Ventas", icon: Receipt, requiere: [api("venta-pos", "find")] },
      { href: "/admin/cajas", label: "Historial de Cajas", icon: Vault, requiere: [api("caja-pos", "find")] },
      { href: "/admin/devoluciones", label: "Devoluciones", icon: RotateCcw, requiere: [api("devolucion-pos", "find")] },
      { href: "/admin/facturas", label: "Facturas", icon: FileText, requiere: [api("factura", "find")] },
    ],
  },
  {
    title: "Inventario",
    items: [
      { href: "/admin/compras", label: "Compras", icon: ShoppingBag, requiere: [api("compra-pos", "find")] },
      { href: "/admin/productos", label: "Productos", icon: Package, requiere: [api("product", "find")] },
      { href: "/admin/traspasos", label: "Traspasos", icon: ArrowLeftRight, requiere: [api("stock-transfer", "find")] },
      { href: "/admin/stock", label: "Stock por farmacia", icon: Warehouse, requiere: [api("pos-stock", "levels")] },
      { href: "/admin/caducidades", label: "Caducidades", icon: CalendarClock, requiere: [api("inventory-lot", "find")] },
      { href: "/admin/lotes", label: "Rastreo de lotes", icon: ScanSearch, requiere: [api("pos-stock", "lotTrace")] },
    ],
  },
];

export const SECCIONES_ADMIN = GRUPOS_ADMIN.flatMap((g) => g.items);

export function seccionPermitida(seccion: SeccionAdmin, puede: (accion: string) => boolean): boolean {
  return seccion.requiere.every(puede);
}

/** Sección a la que pertenece una ruta del admin (también sus subrutas). */
export function seccionDeRuta(pathname: string): SeccionAdmin | undefined {
  return SECCIONES_ADMIN.find((s) => pathname === s.href || pathname.startsWith(`${s.href}/`));
}
