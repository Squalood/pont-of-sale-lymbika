"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DrugType, ProductType } from "@/types/product";

/** "todos" = sin filtro. */
export type DrugTypeFilterValue = DrugType | "todos";

const OPCIONES: { value: DrugTypeFilterValue; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "branded", label: "Patente" },
  { value: "generic", label: "Genéricos" },
];

interface DrugTypeFilterProps {
  products: ProductType[];
  /** Categoría elegida en el carril de categorías: los contadores cuentan dentro de ella. */
  selectedCategory: string;
  selected: DrugTypeFilterValue;
  onSelect: (value: DrugTypeFilterValue) => void;
  /** Con Consultas o Estudios a la vista no aplica: se ve en gris y no responde. */
  disabled?: boolean;
}

/**
 * Todos / Patente / Genéricos del grid de venta, como control segmentado (Tabs). Se combina
 * con la categoría (Antibióticos + Genéricos), así que cada contador dice cuántos se verían al
 * elegirlo. Un producto sin `drug_type` capturado solo sale en "Todos".
 */
export function DrugTypeFilter({ products, selectedCategory, selected, onSelect, disabled }: DrugTypeFilterProps) {
  const enCategoria =
    selectedCategory === "todos"
      ? products
      : products.filter((p) => p.category?.slug === selectedCategory);

  function contar(value: DrugTypeFilterValue): number {
    return value === "todos"
      ? enCategoria.length
      : enCategoria.filter((p) => p.drug_type === value).length;
  }

  return (
    <Tabs value={selected} onValueChange={(v) => onSelect(v as DrugTypeFilterValue)}>
      <TabsList className="w-full">
        {OPCIONES.map((op) => (
          <TabsTrigger key={op.value} value={op.value} disabled={disabled}>
            {op.label}
            <span className="text-xs text-muted-foreground tabular-nums">[{contar(op.value)}]</span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
