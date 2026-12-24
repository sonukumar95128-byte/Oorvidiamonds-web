"use client";

import { formatRupee } from "@/lib/dummy-images";

type DualRangeSliderProps = {
  min: number;
  max: number;
  step?: number;
  low: number;
  high: number;
  onChange: (low: number, high: number) => void;
};

export function DualRangeSlider({ min, max, step = 100, low, high, onChange }: DualRangeSliderProps) {
  const span = max - min || 1;
  const lowPercent = ((low - min) / span) * 100;
  const highPercent = ((high - min) / span) * 100;

  return (
    <div>
      <div className="relative h-1.5 rounded-full bg-beige">
        <div
          className="absolute h-1.5 rounded-full bg-gold"
          style={{ left: `${lowPercent}%`, right: `${100 - highPercent}%` }}
        />
        <input
          type="range"
          aria-label="Minimum price"
          min={min}
          max={max}
          step={step}
          value={low}
          onChange={(e) => onChange(Math.min(Number(e.target.value), high - step), high)}
          className="range-thumb absolute inset-0 w-full appearance-none bg-transparent"
        />
        <input
          type="range"
          aria-label="Maximum price"
          min={min}
          max={max}
          step={step}
          value={high}
          onChange={(e) => onChange(low, Math.max(Number(e.target.value), low + step))}
          className="range-thumb absolute inset-0 w-full appearance-none bg-transparent"
        />
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-ink/60">
        <span className="rounded-full border border-beige px-2.5 py-1">{formatRupee(low)}</span>
        <span className="rounded-full border border-beige px-2.5 py-1">{formatRupee(high)}</span>
      </div>
    </div>
  );
}
