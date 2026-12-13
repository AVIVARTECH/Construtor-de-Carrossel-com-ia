import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { VoiceCopilotPanel } from './VoiceCopilotPanel';
import type { BriefingFieldId, FieldCopilotGuide } from '../utils/carouselLogic';

interface VoiceMentorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeGuide: FieldCopilotGuide;
  isSpeaking: boolean;
  voiceEnabled: boolean;
  isListeningMic: boolean;
  isLoadingCopilot: boolean;
  guidedStepIndex: number | null;
  totalGuidedSteps: number;
  lastMentorReply: string | null;
  onToggleVoiceEnabled: () => void;
  onSpeakText: (text: string) => void;
  onStopSpeaking: () => void;
  onToggleMicrophone: () => void;
  onApplySuggestion: (fieldId: BriefingFieldId, value: string, label: string) => void;
  onAskCopilotQuestion: (question: string) => void;
  onStartGuidedTour: () => void;
  onNextGuidedStep: () => void;
  onStopGuidedTour: () => void;
}

export const VoiceMentorDrawer: React.FC<VoiceMentorDrawerProps> = ({
  isOpen,
  onClose,
  ...voiceProps
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mentor IA por Voz e Texto"
      data-testid="voice-mentor-drawer"
      className="fixed inset-0 z-50 flex justify-end items-end md:items-stretch"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Fechar gaveta do Mentor IA"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm cursor-pointer"
      />

      {/* Slide-over panel (Right Drawer on Desktop/TV, Bottom Sheet on Mobile) */}
      <div className="relative z-10 w-full md:max-w-xl lg:max-w-2xl max-h-[88vh] md:max-h-full bg-slate-950 border-t md:border-t-0 md:border-l border-slate-800 rounded-t-2xl md:rounded-none shadow-2xl flex flex-col overflow-hidden">
        {/* Mobile drag affordance */}
        <div className="md:hidden pt-2.5 pb-1 flex justify-center">
          <span className="w-10 h-1 rounded-full bg-slate-700" aria-hidden="true" />
        </div>

        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-800 bg-slate-900/90 shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Mentor IA — Voz &amp; Texto</h2>
            <p className="text-[11px] text-slate-400">
              Mentoria contextual sob demanda sem ocupar a tela principal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Mentor IA"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 pb-safe">
          <VoiceCopilotPanel {...voiceProps} />
        </div>
      </div>
    </div>
  );
};
