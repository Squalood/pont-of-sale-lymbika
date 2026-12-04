import type { HojaConteo, HojaConteoItem } from "@/lib/hoja-conteo";
import { hasRealExpiration, isExpired } from "@/lib/lotes";
import { fmtInt } from "@/lib/format";

/**
 * Hoja de conteo físico para imprimir y llenar a mano (docs/inventario-fisico.md). Un renglón por
 * lote más uno en blanco por producto para lo que no tenga lote o traiga un lote que el sistema no
 * conoce. Al final, renglones libres para productos que no vienen en la lista.
 */

export interface HojaConteoPrintOptions {
  locationName: string;
  /** Categoría elegida, o null si son todas. */
  category: string | null;
  /** Qué incluye la hoja, en palabras ("Con existencia en …" / "Todo el catálogo activo"). */
  alcanceLabel: string;
  /** false = conteo ciego: no se imprime lo que marca el sistema. */
  showSystem: boolean;
  /** Momento de la foto del sistema. */
  fetchedAt: string;
}

/** Los nombres de producto traen "&", comillas, "<" (ej. "Crema <30 g>"): se escapan siempre. */
function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Para texto dentro de `content: "…"` del CSS de la página. */
function cssString(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/[\r\n]/g, " ");
}

function fmtCaducidad(iso: string | null): string {
  if (!iso || !hasRealExpiration({ expirationDate: iso })) return '<span class="muted">Sin caducidad</span>';
  const [y, m, d] = iso.slice(0, 10).split("-");
  const fecha = `${d}/${m}/${y}`;
  // Un lote activo ya vencido sigue en el anaquel: quien cuenta debe separarlo.
  return isExpired({ expirationDate: iso }) ? `${fecha} <span class="vencido">VENCIDO</span>` : fecha;
}

function itemRows(item: HojaConteoItem, n: number, showSystem: boolean): string {
  const span = item.lots.length + 1;
  const sys = (v: number) => (showSystem ? `<td class="num sys">${fmtInt(v)}</td>` : "");
  const head = `
      <td class="n" rowspan="${span}">${n}</td>
      <td class="prod" rowspan="${span}">
        ${esc(item.productName)}
        ${showSystem && item.lots.length > 0 ? `<span class="total">Sistema en total: ${fmtInt(item.stock)}</span>` : ""}
      </td>
      <td class="code" rowspan="${span}">${item.code ? esc(item.code) : ""}</td>`;
  const lotRows = item.lots.map(
    (l, i) => `
    <tr>
      ${i === 0 ? head : ""}
      <td class="lote">${l.lotNumber ? esc(l.lotNumber) : '<span class="muted">Sin número</span>'}</td>
      <td class="cad">${fmtCaducidad(l.expirationDate)}</td>
      ${sys(l.currentAmount)}
      <td class="box"></td>
    </tr>`
  );
  // Renglón en blanco: piezas sin lote, o un lote que no está en el sistema (se escribe a mano).
  const blank = `
    <tr class="blank">
      ${item.lots.length === 0 ? head : ""}
      <td class="lote"><span class="hint">${item.lots.length ? "Otro lote / sin lote" : "Lote (si tiene)"}</span></td>
      <td class="cad"></td>
      ${sys(item.unlotted)}
      <td class="box"></td>
    </tr>`;
  return `<tbody class="item">${lotRows.join("")}${blank}</tbody>`;
}

export function buildHojaConteoHtml(hoja: HojaConteo, opts: HojaConteoPrintOptions): string {
  const generada = new Date(opts.fetchedAt).toLocaleString("es-MX", { dateStyle: "long", timeStyle: "short" });
  const cols = opts.showSystem ? 7 : 6;
  let n = 0;
  const body = hoja.groups
    .map(
      (g) =>
        `<tbody class="cat"><tr><td colspan="${cols}">${esc(g.category)} <span class="muted">· ${fmtInt(g.items.length)}</span></td></tr></tbody>` +
        g.items.map((item) => itemRows(item, ++n, opts.showSystem)).join("")
    )
    .join("");

  const extraRows = Array.from(
    { length: 12 },
    () => `<tr><td></td><td></td><td></td><td></td><td class="box"></td></tr>`
  ).join("");

  const pie = cssString(`Conteo físico · ${opts.locationName} · ${generada}`);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Hoja de conteo — ${esc(opts.locationName)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 9.5pt; color: #111; background: #fff; padding: 24px; }
    h1 { font-size: 16pt; font-weight: 700; }
    h2 { font-size: 10pt; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: #374151; margin: 18px 0 6px; }
    .subtitle { color: #374151; font-size: 11pt; margin-bottom: 10px; }
    .meta { display: grid; grid-template-columns: auto 1fr auto 1fr; gap: 3px 12px; font-size: 9pt; margin-bottom: 10px; }
    .meta span:nth-child(odd) { color: #6b7280; }
    .firmas { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin: 14px 0 18px; font-size: 9pt; color: #6b7280; }
    .firmas div { border-top: 1px solid #111; padding-top: 3px; margin-top: 22px; }
    .instr { font-size: 8.5pt; color: #374151; border: 1px solid #d1d5db; border-radius: 4px; padding: 6px 8px; margin-bottom: 12px; }
    .instr li { margin-left: 16px; }
    table { width: 100%; border-collapse: collapse; }
    thead { display: table-header-group; }
    th { text-align: left; font-weight: 600; color: #374151; border-bottom: 1.5px solid #111; padding: 4px 5px; font-size: 8pt; text-transform: uppercase; }
    td { padding: 4px 5px; border-bottom: 1px solid #d1d5db; vertical-align: top; }
    tbody.item { break-inside: avoid; page-break-inside: avoid; }
    tbody.item tr:last-child td { border-bottom: 1px solid #9ca3af; }
    tbody.cat td { background: #f3f4f6; font-weight: 700; font-size: 9pt; padding: 5px; border-bottom: 1px solid #9ca3af; }
    tbody.cat { break-after: avoid; page-break-after: avoid; }
    .n { width: 28px; color: #6b7280; text-align: right; }
    .prod { width: 34%; }
    .prod .total { display: block; font-size: 8pt; color: #6b7280; }
    .code { width: 14%; font-family: Consolas, monospace; font-size: 8.5pt; word-break: break-all; }
    .lote { width: 16%; }
    .cad { width: 14%; white-space: nowrap; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .sys { width: 56px; color: #6b7280; }
    .box { width: 90px; border-left: 1px solid #9ca3af; border-right: 1px solid #9ca3af; }
    tr.blank td { height: 24px; }
    .hint { color: #9ca3af; font-size: 8pt; font-style: italic; }
    .muted { color: #9ca3af; font-weight: 400; }
    .vencido { color: #dc2626; font-weight: 700; font-size: 8pt; }
    .extra td { height: 26px; }
    @page {
      size: letter;
      margin: 14mm 12mm;
      @bottom-left { content: "${pie}"; font-size: 8pt; color: #6b7280; }
      @bottom-right { content: "Página " counter(page) " de " counter(pages); font-size: 8pt; color: #6b7280; }
    }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <h1>Hoja de conteo físico</h1>
  <p class="subtitle">${esc(opts.locationName)}${opts.category ? ` · ${esc(opts.category)}` : ""}</p>

  <div class="meta">
    <span>Generada</span><span>${esc(generada)}</span>
    <span>Incluye</span><span>${esc(opts.alcanceLabel)}</span>
    <span>Productos</span><span>${fmtInt(hoja.products)}</span>
    <span>Lotes</span><span>${fmtInt(hoja.lots)}</span>
  </div>

  <ul class="instr">
    <li>Cuenta en la misma unidad en que se vende el producto. Anota <strong>0</strong> si no hay; no dejes casillas vacías.</li>
    <li>Cada lote va en su renglón. Lo que no tenga lote, o traiga un lote que no aparece, va en el renglón en blanco del producto (escribe el número y la caducidad).</li>
    <li>Separa y marca lo vencido o dañado. Lo que no esté en la lista va al final, en <em>Productos no listados</em>.</li>
    ${opts.showSystem ? `<li>Las cantidades del sistema son de la hora de arriba: las ventas posteriores no están incluidas.</li>` : ""}
  </ul>

  <div class="firmas">
    <div>Contó</div>
    <div>Revisó</div>
    <div>Hora de inicio</div>
    <div>Hora de fin</div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="n">#</th>
        <th class="prod">Producto</th>
        <th class="code">Código</th>
        <th class="lote">Lote</th>
        <th class="cad">Caducidad</th>
        ${opts.showSystem ? `<th class="num sys">Sistema</th>` : ""}
        <th class="box">Contado</th>
      </tr>
    </thead>
    ${body || `<tbody><tr><td colspan="${cols}" style="text-align:center;color:#9ca3af;padding:16px">Sin productos para este filtro</td></tr></tbody>`}
  </table>

  <h2>Productos no listados</h2>
  <table class="extra">
    <thead>
      <tr>
        <th>Producto</th>
        <th class="code">Código</th>
        <th class="lote">Lote</th>
        <th class="cad">Caducidad</th>
        <th class="box">Contado</th>
      </tr>
    </thead>
    <tbody>${extraRows}</tbody>
  </table>
</body>
</html>`;
}

/**
 * Abre la hoja en una pestaña nueva y lanza la impresión. Hay que llamarla directo desde el clic
 * (sin `await` antes): si no, el navegador bloquea la ventana emergente. Devuelve false si se
 * bloqueó igual.
 */
export function printHojaConteo(hoja: HojaConteo, opts: HojaConteoPrintOptions): boolean {
  const win = window.open("", "_blank");
  if (!win) return false;
  win.document.write(buildHojaConteoHtml(hoja, opts));
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
  return true;
}
