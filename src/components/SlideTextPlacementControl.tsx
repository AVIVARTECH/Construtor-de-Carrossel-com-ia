import React, { useEffect, useState } from 'react';
import {
  Move,
  RotateCcw,
  AlignLeft,
  AlignCenter,
  AlignRight,
  SlidersHorizontal,
  CopyCheck,
  Check,
  Layers,
} from 'lucide-react';
import {
  TEXT_BACKDROP_MODES,
  TEXT_BOX_WIDTH_PRESETS,
  TEXT_PLACEMENT_ZONES,
  getTextPlacementZoneSpec,
  type PlacementAlignOverride,
  type SlideTextPlacement,
  type TextBackdropMode,
  type TextBoxWidthPreset,
  type TextPlacementZoneId,
} from '../utils/textPlacementLogic';

interface SlideTextPlacementControlProps {
  slideNumber: number;
  totalSlides: number;
  matchingSlidesCount: number;
  placement?: SlideTextPlacement;
  syncAllSlides: boolean;
  onToggleSyncAllSlides: (enabled: boolean) => void;
  onChangePlacement: (next: SlideTextPlacement | undefined) => void;
  onApplyToAllSlides: (placement: SlideTextPlacement | undefined) => void;
  idPrefix?: string;
}

function ZoneMiniBars({
  row,
  col,
  active,
}: {
  row: 'top' | 'middle' | 'bottom';
  col: 'left' | 'center' | 'right';
  active: boolean;
}) {
  const justifyClass =
    row === 'top' ? 'justify-start' : row === 'bottom' ? 'justify-end' : 'justify-center';
  const alignClass =
    col === 'left' ? 'items-start' : col === 'right' ? 'items-end' : 'items-center';

  return (
    <span
      aria-hidden="true"
      className={`w-7 h-5 rounded-[3px] border p-0.5 flex flex-col gap-[2px] ${justifyClass} ${alignClass} ${
        active
          ? 'bg-slate-950/35 border-slate-950/40'
          : 'bg-slate-950/80 border-slate-700/80'
      }`}
    >
      <span
        className={`h-[2px] w-4 rounded-full ${active ? 'bg-slate-950' : 'bg-amber-400/90'}`}
      />
      <span
        className={`h-[2px] w-2.5 rounded-full ${active ? 'bg-slate-950/75' : 'bg-slate-400/80'}`}
      />
    </span>
  );
}

export const SlideTextPlacementControl: React.FC<SlideTextPlacementControlProps> = ({
  slideNumber,
  totalSlides,
  matchingSlidesCount,
  placement,
  syncAllSlides,
  onToggleSyncAllSlides,
  onChangePlacement,
  onApplyToAllSlides,
  idPrefix = 'slide-placement',
}) => {
  const [showFineNudge, setShowFineNudge] = useState(false);
  const [justAppliedMessage, setJustAppliedMessage] = useState<string | null>(null);

  const activeZone: TextPlacementZoneId | null = placement?.zone ?? null;
  const activeZoneSpec = activeZone ? getTextPlacementZoneSpec(activeZone) : null;
  const currentWidth: TextBoxWidthPreset = placement?.boxWidth ?? 'auto';
  const currentBackdrop: TextBackdropMode = placement?.backdropMode ?? 'auto';
  const currentAlign: PlacementAlignOverride = placement?.textAlign ?? 'auto';
  const offsetX = placement?.offsetXPercent ?? 0;
  const offsetY = placement?.offsetYPercent ?? 0;

  const allSlidesSynced = totalSlides > 1 && matchingSlidesCount >= totalSlides;

  useEffect(() => {
    if (!justAppliedMessage) return;
    const timer = setTimeout(() => setJustAppliedMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [justAppliedMessage]);

  const updatePlacement = (patch: Partial<SlideTextPlacement>) => {
    const base: SlideTextPlacement = placement ?? {
      zone: 'middle-center',
      textAlign: 'auto',
      boxWidth: 'auto',
      backdropMode: 'auto',
      offsetXPercent: 0,
      offsetYPercent: 0,
    };
    const next: SlideTextPlacement = {
      ...base,
      ...patch,
    };
    if (syncAllSlides && totalSlides > 1) {
      onApplyToAllSlides(next);
      setJustAppliedMessage(
        `Sincronizado automaticamente nos ${totalSlides} slides.`
      );
    } else {
      onChangePlacement(next);
      setJustAppliedMessage(null);
    }
  };

  const handleResetToDefault = () => {
    if (syncAllSlides && totalSlides > 1) {
      onApplyToAllSlides(undefined);
      setJustAppliedMessage(`Posição padrão restaurada em todos os ${totalSlides} slides.`);
    } else {
      onChangePlacement(undefined);
      setJustAppliedMessage(null);
    }
  };

  const handleApplyAllClick = () => {
    onApplyToAllSlides(placement);
    const label = activeZoneSpec ? activeZoneSpec.label : 'Posição padrão do estúdio';
    setJustAppliedMessage(`"${label}" aplicada com sucesso em todos os ${totalSlides} slides!`);
  };

  const handleToggleAutoSync = () => {
    const nextValue = !syncAllSlides;
    onToggleSyncAllSlides(nextValue);
    if (nextValue && totalSlides > 1) {
      // Immediately align all slides with the active slide's current placement when enabling auto-sync
      onApplyToAllSlides(placement);
      setJustAppliedMessage(
        `Modo sincronizado ativo: ajustes agora aplicam nos ${totalSlides} slides.`
      );
    } else {
      setJustAppliedMessage(null);
    }
  };

  return (
    <div
      aria-label={`Posição do texto na imagem do Slide ${slideNumber}`}
      className="border border-emerald-500/35 rounded-lg bg-slate-950/95 p-3 space-y-3"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
            <Move className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Posição do Texto na Imagem</span>
          </div>
          <div className="text-[11px] text-slate-400">
            {activeZoneSpec ? (
              <span className="text-slate-200 font-medium">
                {activeZoneSpec.label}
                {(offsetX !== 0 || offsetY !== 0) && (
                  <span className="font-mono text-emerald-300 ml-1 tabular-nums">
                    ({offsetX >= 0 ? `+${offsetX}` : offsetX}%, {offsetY >= 0 ? `+${offsetY}` : offsetY}%)
                  </span>
                )}
              </span>
            ) : (
              <span>Padrão do estúdio — escolha um canto ou centro para adaptar à foto</span>
            )}
          </div>
          {totalSlides > 1 && (
            <div className="text-[10px] font-mono tabular-nums text-slate-400">
              {allSlidesSynced ? (
                <span className="text-emerald-400">
                  Igual em todos os {totalSlides} slides
                </span>
              ) : (
                <span>
                  Em {matchingSlidesCount}/{totalSlides} slides · Slide {String(slideNumber).padStart(2, '0')}
                </span>
              )}
            </div>
          )}
        </div>

        {placement && (
          <button
            type="button"
            onClick={handleResetToDefault}
            title="Voltar para a posição padrão do estúdio"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium bg-slate-900 text-slate-300 border border-slate-700 hover:text-amber-300 hover:border-amber-500/40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Padrão</span>
          </button>
        )}
      </div>

      {/* 3x3 Interactive Spatial Grid (All 9 zones: corners, top-center, center, bottom, sides) */}
      <div
        role="group"
        aria-label={`Grade de posicionamento do texto do Slide ${slideNumber}`}
        className="grid grid-cols-3 gap-1.5 bg-slate-900/75 border border-slate-800 rounded-lg p-2"
      >
        {TEXT_PLACEMENT_ZONES.map((zone) => {
          const isSelected = activeZone === zone.id;
          return (
            <button
              key={`${idPrefix}-zone-${zone.id}`}
              type="button"
              title={`${zone.label} — ${zone.photoTip}`}
              aria-label={zone.label}
              aria-pressed={isSelected}
              onClick={() =>
                updatePlacement({
                  zone: zone.id,
                  offsetXPercent: 0,
                  offsetYPercent: 0,
                })
              }
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-md border text-center transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-amber-400 text-slate-950 border-amber-400 font-semibold shadow-sm'
                  : 'bg-slate-950/90 text-slate-300 border-slate-800 hover:border-emerald-500/50 hover:text-slate-100'
              }`}
            >
              <ZoneMiniBars row={zone.row} col={zone.col} active={isSelected} />
              <span className="text-[10px] leading-tight">{zone.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Context Tip for Selected Zone */}
      {activeZoneSpec && (
        <p className="text-[11px] text-emerald-300/90 leading-snug">
          {activeZoneSpec.photoTip}
        </p>
      )}

      {/* Complementary Controls: Zone Width, Reading Box Backdrop & Text Align */}
      <div className="space-y-2.5 pt-1 border-t border-slate-800/80">
        {/* Largura da Área do Texto */}
        <div className="space-y-1">
          <span className="text-[11px] text-slate-400 block">
            Largura da Área de Texto (libera espaço para a foto)
          </span>
          <div className="grid grid-cols-4 gap-1">
            {TEXT_BOX_WIDTH_PRESETS.map((preset) => {
              const isSelected = currentWidth === preset.id;
              return (
                <button
                  key={`${idPrefix}-width-${preset.id}`}
                  type="button"
                  title={preset.description}
                  aria-pressed={isSelected}
                  onClick={() => updatePlacement({ boxWidth: preset.id })}
                  className={`py-1.5 px-1.5 rounded text-[11px] font-mono tabular-nums border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-400 text-slate-950 border-emerald-400 font-semibold'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Fundo de Leitura + Alinhamento */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="space-y-1">
            <span className="text-[11px] text-slate-400 block">Fundo sob o Texto</span>
            <div className="grid grid-cols-3 gap-1">
              {TEXT_BACKDROP_MODES.map((mode) => {
                const isSelected = currentBackdrop === mode.id;
                return (
                  <button
                    key={`${idPrefix}-backdrop-${mode.id}`}
                    type="button"
                    title={mode.description}
                    aria-pressed={isSelected}
                    onClick={() => updatePlacement({ backdropMode: mode.id })}
                    className={`py-1.5 px-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-400 text-slate-950 border-emerald-400 font-semibold'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {mode.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] text-slate-400 block">Alinhamento Interno</span>
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                title="Alinhamento automático conforme a posição escolhida"
                aria-pressed={currentAlign === 'auto'}
                onClick={() => updatePlacement({ textAlign: 'auto' })}
                className={`py-1.5 rounded text-[10px] font-medium border transition-colors cursor-pointer ${
                  currentAlign === 'auto'
                    ? 'bg-emerald-400 text-slate-950 border-emerald-400 font-semibold'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                Auto
              </button>
              {(
                [
                  { id: 'left', label: 'Alinhar à esquerda', Icon: AlignLeft },
                  { id: 'center', label: 'Centralizar texto', Icon: AlignCenter },
                  { id: 'right', label: 'Alinhar à direita', Icon: AlignRight },
                ] as const
              ).map(({ id, label, Icon }) => {
                const isSelected = currentAlign === id;
                return (
                  <button
                    key={`${idPrefix}-align-${id}`}
                    type="button"
                    title={label}
                    aria-label={label}
                    aria-pressed={isSelected}
                    onClick={() => updatePlacement({ textAlign: id })}
                    className={`py-1.5 rounded border flex items-center justify-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-400 text-slate-950 border-emerald-400'
                        : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Fine Nudge Trigger */}
        <div className="pt-0.5">
          <button
            type="button"
            onClick={() => setShowFineNudge((prev) => !prev)}
            className="inline-flex items-center gap-1.5 py-1 text-[11px] font-medium text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{showFineNudge ? 'Ocultar Ajuste Fino X/Y' : 'Ajuste Fino X/Y'}</span>
          </button>
        </div>

        {showFineNudge && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 bg-slate-900/70 border border-slate-800 rounded-md p-2.5">
            <label className="space-y-1">
              <div className="flex justify-between text-[10px] text-slate-300">
                <span>Deslocamento Horizontal (X)</span>
                <span className="font-mono text-emerald-300 tabular-nums">
                  {offsetX >= 0 ? `+${offsetX}%` : `${offsetX}%`}
                </span>
              </div>
              <input
                type="range"
                min={-15}
                max={15}
                step={1}
                value={offsetX}
                aria-label="Deslocamento horizontal do texto"
                onChange={(e) => updatePlacement({ offsetXPercent: Number(e.target.value) })}
                className="w-full accent-emerald-400"
              />
            </label>

            <label className="space-y-1">
              <div className="flex justify-between text-[10px] text-slate-300">
                <span>Deslocamento Vertical (Y)</span>
                <span className="font-mono text-emerald-300 tabular-nums">
                  {offsetY >= 0 ? `+${offsetY}%` : `${offsetY}%`}
                </span>
              </div>
              <input
                type="range"
                min={-15}
                max={15}
                step={1}
                value={offsetY}
                aria-label="Deslocamento vertical do texto"
                onChange={(e) => updatePlacement({ offsetYPercent: Number(e.target.value) })}
                className="w-full accent-emerald-400"
              />
            </label>
          </div>
        )}

        {/* Dedicated Optional Apply-to-All Controls (Always Accessible + Instant Inline Feedback) */}
        {totalSlides > 1 && (
          <div className="pt-2.5 border-t border-slate-800/90 space-y-2">
            <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300 cursor-pointer select-none">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Sincronizar próximos ajustes em todos os slides (opcional)</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={syncAllSlides}
                aria-label="Sincronizar próximos ajustes de posição em todos os slides"
                onClick={handleToggleAutoSync}
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  syncAllSlides
                    ? 'bg-emerald-400 border-emerald-400'
                    : 'bg-slate-800 border-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full bg-slate-950 transition-transform ${
                    syncAllSlides ? 'translate-x-4' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </label>

            <button
              type="button"
              onClick={handleApplyAllClick}
              data-testid={`apply-placement-all-slide-${slideNumber}`}
              className={`w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                justAppliedMessage || allSlidesSynced
                  ? 'bg-emerald-400 text-slate-950 border-emerald-400 hover:bg-emerald-300'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/45 hover:bg-emerald-400 hover:text-slate-950'
              }`}
            >
              {justAppliedMessage || allSlidesSynced ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>
                    {justAppliedMessage
                      ? `Aplicado em todos os ${totalSlides} slides!`
                      : `Aplicado em todos os ${totalSlides} slides (Reaplicar)`}
                  </span>
                </>
              ) : (
                <>
                  <CopyCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {placement
                      ? `Aplicar esta posição a todos os ${totalSlides} slides`
                      : `Aplicar posição padrão a todos os ${totalSlides} slides`}
                  </span>
                </>
              )}
            </button>

            {justAppliedMessage && (
              <p
                role="status"
                aria-live="polite"
                className="text-[11px] text-emerald-300 font-medium leading-snug"
              >
                {justAppliedMessage}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
