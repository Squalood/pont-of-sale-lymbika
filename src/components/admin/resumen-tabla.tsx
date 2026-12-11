/**
 * Línea de resumen arriba a la derecha de las tablas del admin ("12 devoluciones ·
 * Reembolsado: $1,234.00"). Resume lo filtrado, no solo la página visible.
 */
export function ResumenTabla({ children }: { children: React.ReactNode }) {
  return <p className="text-right text-sm text-muted-foreground">{children}</p>;
}

/** Cifra destacada dentro del resumen. */
export function ResumenCifra({ children }: { children: React.ReactNode }) {
  return <span className="font-semibold tabular-nums text-foreground">{children}</span>;
}
