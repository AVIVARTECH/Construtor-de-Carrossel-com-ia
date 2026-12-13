import React, { useEffect, useRef } from 'react';
import {
  getImageFormatSpec,
  type CarouselBriefing,
  type SlideItem,
} from '../utils/carouselLogic';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  type TypographySettings,
} from '../utils/typographyLogic';
import type { DesignCopilotPlan } from '../utils/designCopilotLogic';
import { renderSlideToCanvas } from '../utils/slideCanvasEngine';
import { getSocialSafeZoneGuide } from '../utils/editorialWorkflowLogic';

interface CanvasSlideRendererProps {
  slide: SlideItem;
  totalSlides: number;
  briefing: CarouselBriefing;
  typography?: TypographySettings;
  designPlan?: DesignCopilotPlan | null;
  onRenderedDataUrl?: (slideId: string, dataUrl: string) => void;
  /** Optional preview scale (<1 for ultra-fast filmstrip thumbnails; 1 for full studio stage/export) */
  previewScale?: number;
  /** Debounce live slider/typing redraws (ms) after first immediate render */
  debounceMs?: number;
  /** Pure visual CSS guide showing social app UI safe zones (never exported in image) */
  showSafeZoneOverlay?: boolean;
  className?: string;
}

export const CanvasSlideRenderer: React.FC<CanvasSlideRendererProps> = ({
  slide,
  totalSlides,
  briefing,
  typography = DEFAULT_TYPOGRAPHY_SETTINGS,
  designPlan = null,
  onRenderedDataUrl,
  previewScale = 1,
  debounceMs = 80,
  showSafeZoneOverlay = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hasRenderedOnceRef = useRef(false);

  useEffect(() => {
    let isCancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const runRender = async () => {
      try {
        await renderSlideToCanvas(canvas, {
          slide,
          totalSlides,
          briefing,
          typography,
          designPlan,
          resolutionScale: previewScale,
        });
        hasRenderedOnceRef.current = true;
        if (!isCancelled && onRenderedDataUrl && previewScale >= 1) {
          onRenderedDataUrl(slide.id, canvas.toDataURL('image/png'));
        }
      } catch {
        // Ignore transient canvas errors on rapid unmount
      }
    };

    const delay = hasRenderedOnceRef.current ? debounceMs : 0;
    if (delay > 0) {
      const timer = window.setTimeout(() => {
        if (!isCancelled) {
          runRender();
        }
      }, delay);
      return () => {
        isCancelled = true;
        window.clearTimeout(timer);
      };
    }

    runRender();

    return () => {
      isCancelled = true;
    };
  }, [
    slide,
    totalSlides,
    briefing.imageFormat,
    briefing.visualStyle,
    briefing.overlayTextOnImage,
    briefing.paletteId,
    briefing.customColors.bg,
    briefing.customColors.text,
    briefing.customColors.accent,
    briefing.profileHandle,
    briefing.globalBackgroundImageDataUrl,
    typography,
    designPlan,
    onRenderedDataUrl,
    previewScale,
    debounceMs,
  ]);

  const formatSpec = getImageFormatSpec(briefing.imageFormat);
  const safeZone = showSafeZoneOverlay
    ? getSocialSafeZoneGuide(briefing.platform, briefing.imageFormat)
    : null;

  return (
    <div
      className="relative w-full overflow-hidden rounded-lg"
      style={{ aspectRatio: formatSpec.aspectCss }}
    >
      <canvas
        ref={canvasRef}
        data-testid={`slide-canvas-${slide.slideNumber}`}
        style={{ aspectRatio: formatSpec.aspectCss }}
        className={`w-full h-full rounded-lg border border-slate-800 bg-slate-950 shadow-sm block ${className}`}
      />

      {safeZone && (
        <div
          aria-hidden="true"
          data-testid={`safe-zone-overlay-${slide.slideNumber}`}
          className="pointer-events-none absolute inset-0"
        >
          {/* Non-exported translucent UI hazard bands */}
          <div
            className="absolute inset-x-0 top-0 bg-rose-500/15 border-b border-dashed border-rose-400/75"
            style={{ height: `${safeZone.topPercent}%` }}
          />
          <div
            className="absolute inset-x-0 bottom-0 bg-rose-500/15 border-t border-dashed border-rose-400/75"
            style={{ height: `${safeZone.bottomPercent}%` }}
          />
          <div
            className="absolute border border-dashed border-emerald-400/80 rounded-sm"
            style={{
              top: `${safeZone.topPercent}%`,
              bottom: `${safeZone.bottomPercent}%`,
              left: `${safeZone.leftPercent}%`,
              right: `${safeZone.rightPercent}%`,
            }}
          >
            <span className="absolute top-1 left-1.5 text-[10px] font-mono font-semibold text-emerald-300 bg-slate-950/85 px-1.5 py-0.5 rounded">
              Área Segura
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
