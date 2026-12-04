# Inventario físico

*4-dic-2026*

Cómo se cuenta la mercancía de una ubicación (bodega o farmacia) y se deja el sistema igual a lo
que hay en el anaquel. Va en fases; hoy solo existe la 1.

Modelo de stock y lotes: [stock-por-farmacia.md](stock-por-farmacia.md).

---

## Fase 1: hoja de conteo para imprimir (hecha)

Stock por farmacia → **Hoja de conteo**. Solo lee: no cambia nada en el sistema.

| Opción | Qué hace |
|---|---|
| Ubicación | Bodega o una farmacia. Abre en la ubicación que se está viendo (desde "Todas", en la farmacia de la computadora). |
| Incluir | *Lo que el sistema marca aquí* (stock ≠ 0 o lotes activos con existencia) o *Todo el catálogo activo* (para encontrar lo que el sistema cree que no está). |
| Categoría | Una hoja por categoría, para contar por partes. Solo salen categorías con algo que contar. |
| Mostrar lo que marca el sistema | Marcado por defecto (decisión de Adrian, 4-dic-2026): normalmente cuenta alguien de confianza y ver el número esperado permite recontar en el momento lo que no cuadra. Desmarcado = **conteo ciego**, para cuando cuenta alguien de la misma farmacia: no puede "confirmar" ni acomodar el número esperado. |

La hoja trae, agrupado por categoría y en orden alfabético natural:
- un renglón por **lote activo con existencia** (número y caducidad; los lotes activos ya vencidos
  dicen VENCIDO, el lote de apertura 2099 dice "Sin caducidad");
- un **renglón en blanco** por producto, para piezas sin lote o un lote que el sistema no conoce;
- al final, **Productos no listados**: renglones libres para lo que aparezca y no esté en la lista;
- firmas de quién contó y revisó, horas de inicio y fin, y la hora de la foto del sistema.

Los productos con existencia entran aunque estén inactivos: si hay mercancía, se cuenta.

Lo contado se captura después a mano con **Cuadrar**, producto por producto.

Archivos: `api/getHojaConteo.ts` (datos), `lib/hoja-conteo.ts` (armado, lógica pura),
`lib/print-hoja-conteo.ts` (HTML), `components/admin/count-sheet-dialog.tsx`.

**Límite:** con todo el catálogo la hoja es larga (~11 productos por página carta). Para una
farmacia completa conviene imprimir por categoría.

---

## Fase 2: inventario como documento en el sistema (pendiente de decidir)

Capturar el conteo en pantalla o importar la hoja llenada, revisar diferencias (valuadas a costo,
`priceMember`) y aplicar todo de una vez. Antes de construirla hay que resolver:

1. **Ventas durante el conteo.** `/pos-stock/count` deja el stock en un valor absoluto. Si entre
   contar y aplicar se vende, esas ventas se "regresan". El documento debe guardar el stock del
   sistema al contar cada línea y aplicar solo la diferencia (contado − sistema de ese momento).
   Requiere cambio en el backend.
2. **Aplicar en bloque.** `/count` es por producto; para cientos de productos hace falta un
   endpoint por tandas e idempotente, como `move-all`.
3. **Lo no contado:** ¿cuenta como 0 o se deja igual?
4. **Aprobación:** ¿alguien revisa las diferencias antes de aplicar?
5. Content type nuevo (`inventario-fisico` + líneas) primero en el backend; cada movimiento queda
   en Stock Operation ligado al documento.
