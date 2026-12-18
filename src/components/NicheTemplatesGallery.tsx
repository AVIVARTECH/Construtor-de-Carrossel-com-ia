import React, { useMemo, useState } from 'react';
import { Check, LayoutTemplate, Palette, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { COLOR_PALETTES, getImageFormatSpec } from '../utils/carouselLogic';
import {
  EDITORIAL_NICHE_TEMPLATES,
  NICHE_TEMPLATE_CATEGORIES,
  type EditorialNicheTemplate,
  type NicheTemplateCategory,
} from '../utils/editorialNicheTemplates';

interface NicheTemplatesGalleryProps {
  activeTemplateId: string | null;
  defaultExpanded?: boolean;
  compactHeader?: boolean;
  onApplyTemplate: (
    template: EditorialNicheTemplate,
    mode: 'full_template' | 'style_only'
  ) => void;
}

export const NicheTemplatesGallery: React.FC<NicheTemplatesGalleryProps> = ({
  activeTemplateId,
  defaultExpanded = true,
  compactHeader = false,
  onApplyTemplate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | NicheTemplateCategory>('all');
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const visibleTemplates = useMemo(() => {
    if (selectedCategory === 'all') return EDITORIAL_NICHE_TEMPLATES;
    return EDITORIAL_NICHE_TEMPLATES.filter((t) => t.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <section
      aria-label="Templates Editoriais Prontos por Nicho"
      data-testid="niche-templates-gallery"
      className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden"
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-3 ${
          compactHeader ? 'px-4 py-3' : 'px-4 sm:px-5 py-3.5'
        } border-b border-slate-800/90`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <LayoutTemplate className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-semibold text-slate-100 truncate">
              Templates Editoriais por Nicho (1 Clique)
            </h2>
            <p className="text-[11px] text-slate-400 truncate">
              Aplique visual + estrutura validada em 1 clique ou aplique só o estilo preservando seu texto.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          data-testid="toggle-niche-templates"
          className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-950 text-slate-200 border border-slate-800 hover:border-amber-500/40 cursor-pointer shrink-0"
        >
          <span>{isExpanded ? 'Recolher Templates' : `Ver ${EDITORIAL_NICHE_TEMPLATES.length} Templates`}</span>
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {isExpanded && (
        <div className="p-4 sm:p-5 space-y-4">
          {/* Niche Filter Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {NICHE_TEMPLATE_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-slate-100'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Template Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {visibleTemplates.map((tpl) => {
              const palette = COLOR_PALETTES.find((p) => p.id === tpl.paletteId) || COLOR_PALETTES[0];
              const formatSpec = getImageFormatSpec(tpl.imageFormat);
              const isApplied = activeTemplateId === tpl.id;

              return (
                <article
                  key={tpl.id}
                  data-testid={`niche-template-card-${tpl.id}`}
                  className={`rounded-xl border transition-colors flex flex-col overflow-hidden bg-slate-950 ${
                    isApplied
                      ? 'border-emerald-400/70 ring-1 ring-emerald-400/30'
                      : 'border-slate-800 hover:border-amber-500/40'
                  }`}
                >
                  {/* Live Miniature Slide Preview */}
                  <div
                    className="p-3.5 border-b border-slate-800/80 min-h-[116px] flex flex-col justify-between"
                    style={{ backgroundColor: palette.bg, color: palette.text }}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                      <span
                        className="font-bold uppercase tracking-wider truncate"
                        style={{ color: palette.accent }}
                      >
                        {tpl.nicheLabel}
                      </span>
                      <span className="opacity-70 tabular-nums shrink-0">
                        {formatSpec.ratioLabel} · {tpl.slides.length}s
                      </span>
                    </div>

                    <div className="my-2 space-y-1">
                      <div
                        className="w-7 h-0.5"
                        style={{ backgroundColor: palette.accent }}
                      />
                      <div className="text-xs font-bold leading-snug line-clamp-2">
                        {tpl.slides[0]?.headline}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] opacity-75">
                      <span className="truncate">{tpl.typographyPatch.headingFont}</span>
                      <span className="flex items-center gap-1 shrink-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm border border-white/20"
                          style={{ backgroundColor: palette.bg }}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-sm border border-white/20"
                          style={{ backgroundColor: palette.accent }}
                        />
                      </span>
                    </div>
                  </div>

                  {/* Card Info & 1-Click Actions */}
                  <div className="p-3 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold text-slate-100 truncate">
                          {tpl.name}
                        </h3>
                        {isApplied && (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                        {tpl.tagline}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        data-testid={`apply-template-full-${tpl.id}`}
                        onClick={() => onApplyTemplate(tpl, 'full_template')}
                        className="min-h-[34px] inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 shrink-0" />
                        <span>Aplicar 1 Clique</span>
                      </button>

                      <button
                        type="button"
                        data-testid={`apply-template-style-${tpl.id}`}
                        onClick={() => onApplyTemplate(tpl, 'style_only')}
                        title="Aplica paleta, estilo visual, tipografia e formato mantendo seus textos atuais"
                        className="min-h-[34px] inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium bg-slate-900 text-slate-200 border border-slate-700 hover:border-amber-500/50 hover:text-amber-200 transition-colors cursor-pointer"
                      >
                        <Palette className="w-3 h-3 shrink-0" />
                        <span>Só Visual</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
