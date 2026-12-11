"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, LogOut, Settings } from "lucide-react";
import { clearAuth } from "@/lib/auth";
import { usePermisos } from "@/lib/permisos-context";
import { GRUPOS_ADMIN, estadoSeccion, permisosFaltantes } from "@/lib/admin-secciones";

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { listo, puede } = usePermisos();

  // Las secciones con su casilla verX: las que abren normal y, en gris, las que tienen la
  // casilla pero les falta un permiso de datos (con cuál). Sin la casilla no se pintan; un grupo
  // sin ninguna tampoco. Mientras cargan los permisos no se muestra nada.
  const grupos = listo
    ? GRUPOS_ADMIN.map((g) => ({
        ...g,
        items: g.items
          .map((s) => ({ ...s, estado: estadoSeccion(s, puede), faltan: permisosFaltantes(s, puede) }))
          .filter((s) => s.estado !== "oculta"),
      })).filter((g) => g.items.length > 0)
    : [];

  function handleLogout() {
    clearAuth();
    router.push("/login");
  }

  return (
    <aside className="flex h-screen w-56 shrink-0 flex-col border-r bg-white">
      {/* Header */}
      <div className="flex items-center gap-2 border-b px-4 py-4">
        <Settings className="h-5 w-5 text-primary" />
        <span className="font-bold">Admin Panel</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-4 overflow-y-auto p-3">
        {grupos.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
              {group.title}
            </p>
            {group.items.map((item) => {
              const isActive = pathname === item.href;
              if (item.estado === "faltanDatos") {
                return (
                  <div
                    key={item.href}
                    title={`Tu rol tiene la casilla de esta sección pero le falta: ${item.faltan.join(", ")}`}
                    className="flex cursor-not-allowed items-start gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground/50"
                  >
                    <item.icon className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="min-w-0">
                      <p>{item.label}</p>
                      <p className="text-xs font-normal">Falta: {item.faltan.join(", ")}</p>
                    </div>
                  </div>
                );
              }
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t p-3 space-y-1">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al POS
        </Link>
        <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50">
          <LogOut className="h-4 w-4" />
          Cerrar Sesión
        </button>
      </div>
    </aside>
  );
}
