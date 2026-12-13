import React, { useEffect, useState } from 'react';
import { Upload, CopyCheck, Check, Trash2, Image as ImageIcon, Layers } from 'lucide-react';

interface SlideLocalImageControlProps {
  slideNumber: number;
  totalSlides: number;
  customImageDataUrl?: string | null;
  customImageName?: string | null;
  globalImageDataUrl?: string | null;
  globalImageName?: string | null;
  slidesSharingThisImageCount: number;
  applyUploadToAllSlides: boolean;
  onToggleApplyUploadToAllSlides: (enabled: boolean) => void;
  onTriggerUpload: () => void;
  onApplyImageToAllSlides: (dataUrl: string, imageName: string) => void;
  onRemoveImageFromSlide: () => void;
  onRemoveImageFromAllSlides: () => void;
}

export const SlideLocalImageControl: React.FC<SlideLocalImageControlProps> = ({
  slideNumber,
  totalSlides,
  customImageDataUrl,
  customImageName,
  globalImageDataUrl,
  globalImageName,
  slidesSharingThisImageCount,
  applyUploadToAllSlides,
  onToggleApplyUploadToAllSlides,
  onTriggerUpload,
  onApplyImageToAllSlides,
  onRemoveImageFromSlide,
  onRemoveImageFromAllSlides,
}) => {
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const activeLocalUrl = customImageDataUrl || globalImageDataUrl || null;
  const activeLocalName = customImageDataUrl
    ? customImageName || 'foto-local.png'
    : globalImageDataUrl
    ? globalImageName || 'foto-global.png'
    : null;
  const isAppliedToAll =
    Boolean(activeLocalUrl) &&
    totalSlides > 1 &&
    (slidesSharingThisImageCount >= totalSlides ||
      (!customImageDataUrl && Boolean(globalImageDataUrl)));

  useEffect(() => {
    if (!feedbackMessage) return;
    const timer = setTimeout(() => setFeedbackMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [feedbackMessage]);

  const handleApplyCurrentPhotoToAll = () => {
    if (!activeLocalUrl || !activeLocalName) return;
    onApplyImageToAllSlides(activeLocalUrl, activeLocalName);
    setFeedbackMessage(
      `Foto "${activeLocalName}" aplicada com sucesso em todos os ${totalSlides} slides!`
    );
  };

  return (
    <div
      aria-label={`Imagem de fundo local do Slide ${slideNumber}`}
      className="border border-slate-800 rounded-lg bg-slate-950/95 p-3 space-y-2.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <ImageIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Foto Local de Fundo</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">
            {activeLocalName ? (
              <>
                <span className="text-slate-200 font-medium break-all">{activeLocalName}</span>
                {totalSlides > 1 && (
                  <span className="font-mono tabular-nums text-emerald-400 ml-1.5">
                    · {isAppliedToAll ? `Todos os ${totalSlides} slides` : `${slidesSharingThisImageCount}/${totalSlides} slides`}
                  </span>
                )}
              </>
            ) : (
              <span>Envie uma foto só para este slide ou marque para aplicar em todos.</span>
            )}
          </p>
        </div>

        {activeLocalUrl && (
          <img
            src={activeLocalUrl}
            alt={`Miniatura da foto local do Slide ${slideNumber}`}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-md object-cover border border-slate-700 shrink-0"
          />
        )}
      </div>

      {/* Optional toggle: apply uploaded local image to all slides automatically */}
      {totalSlides > 1 && (
        <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300 cursor-pointer select-none">
          <span className="inline-flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Ao enviar foto, aplicar em todos os slides (opcional)</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={applyUploadToAllSlides}
            aria-label="Ao enviar foto local, aplicar em todos os slides"
            onClick={() => onToggleApplyUploadToAllSlides(!applyUploadToAllSlides)}
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
              applyUploadToAllSlides
                ? 'bg-amber-400 border-amber-400'
                : 'bg-slate-800 border-slate-700'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full bg-slate-950 transition-transform ${
                applyUploadToAllSlides ? 'translate-x-4' : 'translate-x-0.5'
              }`}
            />
          </button>
        </label>
      )}

      {/* Primary Upload + Optional Apply-to-All & Remove Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onTriggerUpload}
          className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-amber-300 border border-slate-700 hover:bg-slate-800 hover:border-amber-500/50 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Upload className="w-3.5 h-3.5 shrink-0" />
          <span>{activeLocalUrl ? 'Trocar Foto Local' : 'Enviar Foto Local'}</span>
        </button>

        {activeLocalUrl && totalSlides > 1 && (
          <button
            type="button"
            onClick={handleApplyCurrentPhotoToAll}
            data-testid={`apply-photo-all-slide-${slideNumber}`}
            className={`flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              feedbackMessage || isAppliedToAll
                ? 'bg-emerald-400 text-slate-950 border-emerald-400 hover:bg-emerald-300'
                : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/45 hover:bg-emerald-400 hover:text-slate-950'
            }`}
          >
            {feedbackMessage || isAppliedToAll ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Em todos ({totalSlides})</span>
              </>
            ) : (
              <>
                <CopyCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Aplicar a todos ({totalSlides})</span>
              </>
            )}
          </button>
        )}
      </div>

      {activeLocalUrl && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          {customImageDataUrl && (
            <button
              type="button"
              onClick={() => {
                onRemoveImageFromSlide();
                setFeedbackMessage(`Foto removida do Slide ${slideNumber}.`);
              }}
              className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300 hover:underline cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remover deste slide</span>
            </button>
          )}

          {totalSlides > 1 && (slidesSharingThisImageCount > 1 || Boolean(globalImageDataUrl)) && (
            <button
              type="button"
              onClick={() => {
                onRemoveImageFromAllSlides();
                setFeedbackMessage(`Foto local removida de todos os ${totalSlides} slides.`);
              }}
              className="inline-flex items-center gap-1 text-[11px] text-rose-400/90 hover:text-rose-300 hover:underline cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remover de todos os slides</span>
            </button>
          )}
        </div>
      )}

      {feedbackMessage && (
        <p
          role="status"
          aria-live="polite"
          className="text-[11px] text-emerald-300 font-medium leading-snug"
        >
          {feedbackMessage}
        </p>
      )}
    </div>
  );
};
