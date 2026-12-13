import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Check,
  Sparkles,
  Plus,
  PenLine,
  Loader2,
  Star,
} from 'lucide-react';
import {
  combineStrategyFieldValue,
  type StrategyFieldKey,
  type StrategyPresetOption,
} from '../utils/briefingStrategyPresets';

interface StrategicPresetFieldProps {
  id: string;
  fieldKey: StrategyFieldKey;
  label: string;
  placeholder: string;
  value: string;
  onChange: (nextValue: string) => void;
  options: StrategyPresetOption[];
  allowCombine?: boolean;
  isAiPack?: boolean;
  isLoadingAi?: boolean;
  onRequestAiPresets?: () => void;
  headerRightSlot?: React.ReactNode;
}

export const StrategicPresetField: React.FC<StrategicPresetFieldProps> = ({
  id,
  fieldKey,
  label,
  placeholder,
  value,
  onChange,
  options,
  allowCombine = true,
  isAiPack = false,
  isLoadingAi = false,
  onRequestAiPresets,
  headerRightSlot,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const normalizedVal = value.trim().toLowerCase();
  const quickOptions = options.slice(0, 2);

  const handleSelectOption = (opt: StrategyPresetOption) => {
    onChange(opt.value);
    setIsOpen(false);
  };

  const handleCombineOption = (e: React.MouseEvent, opt: StrategyPresetOption) => {
    e.stopPropagation();
    const combined = combineStrategyFieldValue(value, opt.value);
    onChange(combined);
  };

  const handleFocusManual = () => {
    setIsOpen(false);
    inputRef.current?.focus();
    inputRef.current?.select();
  };

  return (
    <div className="space-y-1.5 min-w-0" data-testid={`strategic-field-${fieldKey}`}>
      {/* Label + Existing Voice Mentor Trigger */}
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-slate-200 truncate">
          {label}
        </label>
        {headerRightSlot}
      </div>

      {/* Free Manual Input + Preset Selector Toggle */}
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-3.5 pr-11 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
        />
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls={`${id}-presets-panel`}
          data-testid={`toggle-presets-${fieldKey}`}
          title={`Abrir ${options.length} sugestões predefinidas para ${label}`}
          className={`absolute right-1.5 inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
            isOpen
              ? 'bg-amber-400 text-slate-950'
              : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-amber-500/50 hover:text-amber-300'
          }`}
        >
          <span className="font-mono tabular-nums">{options.length}</span>
          {isOpen ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Compact Quick-Pick Row (Top 2 Recommended + Expand All Trigger) */}
      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        {quickOptions.map((opt) => {
          const isSelected = normalizedVal === opt.value.trim().toLowerCase();
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelectOption(opt)}
              title={`${opt.value} — ${opt.reason}`}
              className={`inline-flex items-center gap-1 max-w-full px-2 py-1 rounded-md text-[11px] border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-medium'
                  : 'bg-slate-950/90 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100'
              }`}
            >
              {opt.recommended && (
                <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400 shrink-0" />
              )}
              <span className="truncate max-w-[190px]">{opt.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-amber-300/90 hover:text-amber-200 bg-slate-950/60 border border-slate-800/80 hover:border-amber-500/40 transition-colors cursor-pointer"
        >
          <span>{isOpen ? 'Ocultar lista' : `Ver todas (${options.length})`}</span>
        </button>
      </div>

      {/* Expanded Inline Catalog (All 7 Theme-Coherent Options + Manual Focus + AI Refresh) */}
      {isOpen && (
        <div
          id={`${id}-presets-panel`}
          data-testid={`presets-panel-${fieldKey}`}
          className="bg-slate-950 border border-slate-700/80 rounded-xl p-2.5 space-y-2 shadow-xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2 px-0.5">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="font-medium truncate">
                {options.length} opções {isAiPack ? 'geradas pela IA' : 'coerentes ao tema'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onRequestAiPresets && (
                <button
                  type="button"
                  disabled={isLoadingAi}
                  onClick={onRequestAiPresets}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/40 hover:bg-amber-400 hover:text-slate-950 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isLoadingAi ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3" />
                  )}
                  <span>{isLoadingAi ? 'Gerando...' : 'Refinar com IA'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleFocusManual}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-600 hover:text-slate-100 transition-colors cursor-pointer"
              >
                <PenLine className="w-3 h-3" />
                <span>Digitar</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
            {options.map((opt) => {
              const isSelected = normalizedVal === opt.value.trim().toLowerCase();
              const isIncluded =
                !isSelected &&
                normalizedVal.length > 0 &&
                normalizedVal.includes(opt.value.trim().toLowerCase());

              return (
                <div
                  key={opt.id}
                  onClick={() => handleSelectOption(opt)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectOption(opt);
                    }
                  }}
                  className={`group rounded-lg border p-2.5 transition-colors cursor-pointer space-y-1 ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500/60'
                      : 'bg-slate-900/70 border-slate-800/90 hover:border-amber-500/40 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                      <span
                        className={`text-xs font-semibold leading-snug ${
                          isSelected ? 'text-amber-200' : 'text-slate-100'
                        }`}
                      >
                        {opt.label}
                      </span>
                      {opt.recommended && (
                        <span className="text-[10px] font-semibold text-amber-400">
                          ★ Recomendado
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-mono text-slate-400 bg-slate-950 border border-slate-800 px-1.5 py-0.5 rounded">
                        {opt.tag}
                      </span>
                      {allowCombine && value.trim().length > 0 && !isSelected && !isIncluded && (
                        <button
                          type="button"
                          onClick={(e) => handleCombineOption(e, opt)}
                          title="Somar esta opção ao texto atual do campo"
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-950 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/20 transition-colors cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5" />
                          <span>Somar</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-200 leading-relaxed">{opt.value}</p>
                  <p className="text-[10px] text-slate-400 leading-snug">{opt.reason}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
