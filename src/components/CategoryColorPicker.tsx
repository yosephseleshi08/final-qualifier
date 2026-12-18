import { useEffect, useState } from 'react';
import { Check, Pipette } from 'lucide-react';
import {
  CATEGORY_COLORS,
  CATEGORY_COLOR_ORDER,
  type VaultCategoryColor,
} from '../types/vault';
import {
  isPresetColor,
  normalizeHexColor,
  resolveCategoryHex,
} from '../utils/categoryTheme';

interface CategoryColorPickerProps {
  value?: VaultCategoryColor;
  onChange: (color: VaultCategoryColor) => void;
  onDone?: () => void;
}

export function CategoryColorPicker({
  value = 'emerald',
  onChange,
  onDone,
}: CategoryColorPickerProps) {
  const currentHex = resolveCategoryHex(value);
  const [hexDraft, setHexDraft] = useState(currentHex);

  useEffect(() => {
    setHexDraft(resolveCategoryHex(value));
  }, [value]);

  const applyHexDraft = () => {
    const normalized = normalizeHexColor(hexDraft);
    if (normalized) {
      onChange(normalized);
      onDone?.();
    } else {
      setHexDraft(currentHex);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
          Category color
        </p>
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
          {isPresetColor(value) ? CATEGORY_COLORS[value].label : currentHex}
        </span>
      </div>

      {/* 8 Quick Presets */}
      <div className="grid grid-cols-4 gap-2">
        {CATEGORY_COLOR_ORDER.map((colorId) => {
          const option = CATEGORY_COLORS[colorId];
          const selected = value === colorId;
          return (
            <button
              key={colorId}
              type="button"
              role="menuitemradio"
              aria-checked={selected}
              aria-label={option.label}
              title={option.label}
              onClick={() => {
                onChange(colorId);
                onDone?.();
              }}
              className={`h-8 rounded-md flex items-center justify-center border transition-transform hover:scale-105 cursor-pointer ${
                selected
                  ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full ${option.swatchClass} flex items-center justify-center`}
              >
                {selected && <Check className="w-2.5 h-2.5 text-white" />}
              </span>
            </button>
          );
        })}
      </div>

      {/* Custom Color Spectrum + Hex Input */}
      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Custom color
        </p>

        <div className="flex items-center gap-2">
          <label
            title="Pick any custom color"
            className="relative w-8 h-8 rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 cursor-pointer flex items-center justify-center"
            style={{ backgroundColor: currentHex }}
          >
            <Pipette className="w-3.5 h-3.5 text-white drop-shadow" />
            <input
              type="color"
              value={currentHex}
              aria-label="Pick custom category color"
              onChange={(e) => {
                const nextHex = e.target.value.toUpperCase();
                setHexDraft(nextHex);
                onChange(nextHex);
              }}
              className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
            />
          </label>

          <input
            type="text"
            value={hexDraft}
            maxLength={7}
            onChange={(e) => setHexDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyHexDraft();
              }
            }}
            placeholder="#3B82F6"
            aria-label="Custom hex color code"
            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono uppercase bg-slate-50 dark:bg-[#080c14] border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
          />

          <button
            type="button"
            onClick={applyHexDraft}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors shrink-0 cursor-pointer"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}
