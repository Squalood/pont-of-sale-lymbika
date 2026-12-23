"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProductsTable } from "@/components/admin/products-table";
import { ServicesTable } from "@/components/admin/services-table";
import { ExportProductsButton } from "@/components/admin/export-products-button";
import { ImportProductsButton } from "@/components/admin/import-products-dialog";
import { useGetServiceRates } from "@/api/getServiceRates";
import { usePermisos } from "@/lib/permisos-context";

type Tab = "productos" | "consultas" | "estudios";

/** Cada pestaña abre su propia colección en el content manager. */
const STRAPI_COLLECTION: Record<Tab, string> = {
  productos: "api::product.product?page=1&pageSize=10&sort=productName%3AASC",
  consultas: "api::service-rate.service-rate?page=1&pageSize=10",
  estudios: "api::service-rate.service-rate?page=1&pageSize=10",
};

export default function ProductosPage() {
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const [tab, setTab] = useState<Tab>("productos");
  // Cada botón solo para el rol que lo puede usar: el cajero ve el catálogo, no lo administra.
  const { puede } = usePermisos();
  const puedeAdministrar = puede(
    tab === "productos" ? "api::product.product.update" : "api::service-rate.service-rate.update"
  );
  // Aquí y no en la tabla, para que la pestaña muestre el conteo antes de abrirla.
  const services = useGetServiceRates("consultation");
  const studies = useGetServiceRates("study");
  // La tabla pide sus datos al montarse; después de importar se vuelve a montar para que
  // muestre lo nuevo (se pierden los filtros, pero los datos cambiaron en masa).
  const [tablaVersion, setTablaVersion] = useState(0);

  const strapiUrl = `${backendUrl}/admin/content-manager/collection-types/${STRAPI_COLLECTION[tab]}`;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-6">
      <div className="flex items-center justify-between shrink-0">
        <h1 className="text-2xl font-bold">Productos</h1>
        <div className="flex items-center gap-2">
          {tab === "productos" && (
            <>
              {puede("api::export.export.importProducts") && (
                <ImportProductsButton onImported={() => setTablaVersion((v) => v + 1)} />
              )}
              {puede("api::export.export.exportProducts") && <ExportProductsButton />}
            </>
          )}
          {puedeAdministrar && (
            <a href={strapiUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm" className="gap-2">
                <ExternalLink className="h-4 w-4" />
                Administrar en Strapi
              </Button>
            </a>
          )}
        </div>
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as Tab)}
        className="flex-1 min-h-0 gap-4"
      >
        <TabsList className="shrink-0">
          <TabsTrigger value="productos">Productos</TabsTrigger>
          <TabsTrigger value="consultas">
            Consultas{!services.loading && ` (${services.result.length})`}
          </TabsTrigger>
          <TabsTrigger value="estudios">
            Estudios{!studies.loading && ` (${studies.result.length})`}
          </TabsTrigger>
        </TabsList>

        {/* forceMount: cambiar de pestaña no debe tirar la página, filtros ni la
            edición en curso de la tabla de productos. */}
        <TabsContent
          value="productos"
          forceMount
          className="min-h-0 flex flex-col data-[state=inactive]:hidden"
        >
          {/* La tabla pide su propia página al backend: carga y errores viven ahí. */}
          <ProductsTable key={tablaVersion} />
        </TabsContent>
        <TabsContent
          value="consultas"
          forceMount
          className="min-h-0 flex flex-col data-[state=inactive]:hidden"
        >
          <ServicesTable
            services={services.result}
            loading={services.loading}
            error={services.error}
          />
        </TabsContent>
        <TabsContent
          value="estudios"
          forceMount
          className="min-h-0 flex flex-col data-[state=inactive]:hidden"
        >
          <ServicesTable
            nombre="estudio"
            services={studies.result}
            loading={studies.loading}
            error={studies.error}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
