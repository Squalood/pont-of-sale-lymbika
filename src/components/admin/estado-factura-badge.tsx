import { Badge } from "@/components/ui/badge";
import type { FacturaType } from "@/types/factura";

export const ESTADO_FACTURA_LABEL: Record<FacturaType["estado"], string> = {
  borrador: "Borrador",
  emitida: "Emitida",
  cancelada: "Cancelada",
};

export function EstadoFacturaBadge({ estado }: { estado: FacturaType["estado"] | null | undefined }) {
  if (estado === "borrador") {
    return (
      <Badge variant="outline" className="border-dashed text-muted-foreground">
        {ESTADO_FACTURA_LABEL.borrador}
      </Badge>
    );
  }
  return (
    <Badge variant={estado === "cancelada" ? "destructive" : "default"}>
      {ESTADO_FACTURA_LABEL[estado ?? "emitida"]}
    </Badge>
  );
}
