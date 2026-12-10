"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Spinner } from "@/components/ui/spinner";
import { Unauthorized } from "@/components/unauthorized";
import { usePermisos } from "@/lib/permisos-context";
import { SECCIONES_ADMIN, seccionDeRuta, seccionPermitida } from "@/lib/admin-secciones";

/**
 * No deja abrir una sección del admin que el rol no puede usar (p. ej. un cajero que escribe
 * /admin/compras a mano): lo manda a la primera sección que sí puede. Sin ninguna, muestra
 * "Acceso denegado". Los datos los sigue protegiendo Strapi; esto evita pantallas a medias.
 */
export function AdminGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { listo, puede } = usePermisos();

  const seccion = seccionDeRuta(pathname);
  const permitida = !seccion || seccionPermitida(seccion, puede);
  const alternativa = SECCIONES_ADMIN.find((s) => seccionPermitida(s, puede));

  useEffect(() => {
    if (listo && !permitida && alternativa) router.replace(alternativa.href);
  }, [listo, permitida, alternativa, router]);

  if (!listo || (!permitida && alternativa)) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner />
      </div>
    );
  }
  if (!permitida) return <Unauthorized />;
  return <>{children}</>;
}
