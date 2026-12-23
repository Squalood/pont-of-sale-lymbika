"use client";

import {
  Baby,
  HeartPulse,
  Package,
  Pill,
  ScanLine,
  Sparkles,
  Stethoscope,
  Syringe,
  Tablets,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { CategoryIcon, CategoryType } from "@/types/category";
import { ProductType } from "@/types/product";

/**
 * Enum `icon` de Strapi resuelto a componente. Se enumeran uno a uno a
 * propósito: importar lucide por nombre dinámico arrastraría el paquete entero
 * al bundle en vez de estos seis iconos.
 */
const ICONOS: Record<CategoryIcon, LucideIcon> = {
  Tablets,
  HeartPulse,
  Syringe,
  Baby,
  Pill,
  Sparkles,
};

/** Categorías sin `icon` capturado en Strapi (hoy 3 de 9). */
const ICONO_POR_DEFECTO = Package;

/**
 * `dragFree` para poder arrastrar el carril con el dedo sin que encaje en
 * posiciones fijas, y `slidesToScroll: "auto"` para que las flechas avancen lo
 * que quepa a la vista en vez de un chip cada vez.
 */
const OPCIONES_CARRUSEL = {
  align: "start",
  dragFree: true,
  slidesToScroll: "auto",
  containScroll: "trimSnaps",
} as const;

/** `disabled:hidden`: embla deshabilita la flecha al llegar al extremo. */
const CLASE_FLECHA =
  "size-7 border-none bg-sidebar shadow-none hover:bg-secondary disabled:hidden";

interface FilterChipProps {
  icon: LucideIcon;
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}

/** Chip de filtro del grid con su contador (Consultas, Estudios y cada categoría). */
export function FilterChip({ icon: Icono, label, count, active, onClick }: FilterChipProps) {
  return (
    <Button
      variant={active ? "default" : "ghost"}
      size="sm"
      onClick={onClick}
      className={
        active
          ? "bg-primary text-primary-foreground hover:bg-primary/90"
          : "text-muted-foreground hover:bg-secondary"
      }
    >
      <Icono className="h-3.5 w-3.5" />
      {label}
      <span className="ml-1 rounded-full bg-black/10 px-1.5 text-xs">{count}</span>
    </Button>
  );
}

interface CategoryFilterProps {
  categories: CategoryType[];
  products: ProductType[];
  serviceRateCount?: number;
  /** Estudios que cobra la farmacia de la caja; con 0 no sale el chip. */
  estudiosCount?: number;
  selected: string;
  onSelect: (category: string) => void;
}

/**
 * Sin chip "Todos": el "Todos" de las Tabs de arriba es de Patente / Genéricos, no de categoría.
 * Para volver a ver todas las categorías se pulsa otra vez la categoría activa.
 */
export function CategoryFilter({ categories, products, serviceRateCount, estudiosCount = 0, selected, onSelect }: CategoryFilterProps) {
  function toggle(value: string) {
    onSelect(selected === value ? "todos" : value);
  }

  return (
    // Una sola fila que se desplaza: con 11 categorías, envolver ocupaba tres
    // renglones de la cabecera y comía sitio a las tarjetas.
    <Carousel opts={OPCIONES_CARRUSEL} className="w-full">
      {/* -ml-2 / pl-2 sustituyen al hueco de 16 px que trae el componente, que
          para chips es demasiado aire. */}
      <CarouselContent className="-ml-2">
        {/* Consultas va primera, no al final: es el único chip que no es una
            categoría de producto y al final quedaba fuera de la vista. */}
        {serviceRateCount !== undefined && (
          <CarouselItem className="basis-auto pl-2">
            <FilterChip
              icon={Stethoscope}
              label="Consultas"
              count={serviceRateCount}
              active={selected === "consultas"}
              onClick={() => toggle("consultas")}
            />
          </CarouselItem>
        )}

        {estudiosCount > 0 && (
          <CarouselItem className="basis-auto pl-2">
            <FilterChip
              icon={ScanLine}
              label="Estudios"
              count={estudiosCount}
              active={selected === "estudios"}
              onClick={() => toggle("estudios")}
            />
          </CarouselItem>
        )}

        {categories.map((cat) => (
          <CarouselItem key={cat.id} className="basis-auto pl-2">
            <FilterChip
              icon={(cat.icon && ICONOS[cat.icon]) || ICONO_POR_DEFECTO}
              label={cat.categoryName}
              count={products.filter((p) => p.category?.slug === cat.slug).length}
              active={selected === cat.slug}
              onClick={() => toggle(cat.slug)}
            />
          </CarouselItem>
        ))}
      </CarouselContent>

      {/* Pegadas a los bordes: el componente las pone por defecto a -48 px,
          fuera del sidebar, donde quedarían recortadas. */}
      <CarouselPrevious className={`left-0 ${CLASE_FLECHA}`} />
      <CarouselNext className={`right-0 ${CLASE_FLECHA}`} />
    </Carousel>
  );
}
