"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DualRangeSlider } from "@/components/DualRangeSlider";
import { useAdmin } from "@/lib/admin-store";
import { categories, categoryToSlug } from "@/lib/dummy-images";

type FilterSectionProps = {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
};

function FilterSection({ title, children, defaultOpen = true }: FilterSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-beige py-5 last:border-b-0">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between text-xs tracking-[2px] uppercase text-ink/50"
      >
        {title}
        <span className="text-ink/30 text-[10px]">{open ? "▾" : "▸"}</span>
      </button>
      {open && <div className="mt-3.5 space-y-2.5">{children}</div>}
    </div>
  );
}

function PillGroup({
  options,
  selected,
  onChange,
}: {
  options: string[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = selected.includes(option);
        return (
          <button
            key={option}
            aria-pressed={active}
            onClick={() => onChange(active ? selected.filter((o) => o !== option) : [...selected, option])}
            className={
              "rounded-full border px-3.5 py-1.5 text-xs transition-colors " +
              (active ? "border-brand bg-brand text-gold-light" : "border-[#D8C6A4] text-ink/70 hover:border-brand")
            }
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

export type ProductFilters = {
  price: [number, number] | null; // null = full range
  colours: string[];
  karats: string[];
};

export const noFilters: ProductFilters = { price: null, colours: [], karats: [] };

type FilterSidebarProps = {
  priceMin: number;
  priceMax: number;
  colourOptions: string[];
  karatOptions: string[];
  filters: ProductFilters;
  onChange: (filters: ProductFilters) => void;
  activeCategories?: string[];
  mobileMode?: boolean; // inside drawer — hide heading, remove sticky/border styles
};

export function FilterSidebar({
  priceMin,
  priceMax,
  colourOptions,
  karatOptions,
  filters,
  onChange,
  activeCategories = [],
  mobileMode = false,
}: FilterSidebarProps) {
  const router = useRouter();
  const { products } = useAdmin();

  const toggleCategory = (slug: string) => {
    const next = activeCategories.includes(slug)
      ? activeCategories.filter((s) => s !== slug)
      : [...activeCategories, slug];

    if (next.length === 0) router.push("/jewellery");
    else if (next.length === 1) router.push(`/jewellery/${next[0]}`);
    else router.push(`/jewellery?category=${next.join(",")}`);
  };

  const [low, high] = filters.price ?? [priceMin, priceMax];

  const clearAll = () => {
    onChange(noFilters);
    if (activeCategories.length > 0) router.push("/jewellery");
  };

  return (
    <aside
      className={mobileMode
        ? "w-full"
        : "w-full rounded-xl border border-beige bg-white p-6 sticky top-[100px] self-start max-h-[calc(100vh-120px)] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:var(--color-beige)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-beige [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-track]:bg-transparent"}
    >
      {!mobileMode && (
        <div className="flex items-center justify-between mb-5">
          <span className="text-xs tracking-[2.5px] uppercase text-brand">Filters</span>
          <button onClick={clearAll} className="text-[12.5px] text-gold border-b border-[#D8C6A4] hover:text-brand transition-colors">
            Clear all
          </button>
        </div>
      )}

      <div className="pb-5 border-b border-beige">
        <div className="text-xs tracking-[2px] uppercase text-ink/50 mb-3.5">Category</div>
        <div className="flex flex-col gap-2.5">
          {categories.map((c) => {
            const slug = categoryToSlug(c);
            const active = activeCategories.includes(slug);
            const count = products.filter((p) => p.category === c).length;
            return (
              <button
                key={c}
                onClick={() => toggleCategory(slug)}
                className={
                  "flex items-center justify-between text-sm transition-colors " +
                  (active ? "text-[#7A1220] font-medium" : "text-ink/70 hover:text-brand")
                }
              >
                {c}
                <span className="text-xs text-ink/30">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <FilterSection title="Price">
        <DualRangeSlider
          min={priceMin}
          max={priceMax}
          low={low}
          high={high}
          onChange={(lo, hi) => onChange({ ...filters, price: lo <= priceMin && hi >= priceMax ? null : [lo, hi] })}
        />
      </FilterSection>

      {colourOptions.length > 1 && (
        <FilterSection title="Gold colour">
          <PillGroup options={colourOptions} selected={filters.colours} onChange={(colours) => onChange({ ...filters, colours })} />
        </FilterSection>
      )}

      {karatOptions.length > 1 && (
        <FilterSection title="Gold karat">
          <PillGroup options={karatOptions} selected={filters.karats} onChange={(karats) => onChange({ ...filters, karats })} />
        </FilterSection>
      )}

      {mobileMode && (
        <button onClick={clearAll} className="mt-5 text-sm text-gold border-b border-[#D8C6A4]">Clear all</button>
      )}
    </aside>
  );
}
