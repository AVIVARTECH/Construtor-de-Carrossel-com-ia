import React, { useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  Play,
  Square,
  Check,
  Compass,
  Send,
  ChevronRight,
} from 'lucide-react';
import type { BriefingFieldId, FieldCopilotGuide } from '../utils/carouselLogic';

interface VoiceCopilotPanelProps {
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

export const VoiceCopilotPanel: React.FC<VoiceCopilotPanelProps> = ({
  activeGuide,
  isSpeaking,
  voiceEnabled,
  isListeningMic,
  isLoadingCopilot,
  guidedStepIndex,
  totalGuidedSteps,
  lastMentorReply,
  onToggleVoiceEnabled,
  onSpeakText,
  onStopSpeaking,
  onToggleMicrophone,
  onApplySuggestion,
  onAskCopilotQuestion,
  onStartGuidedTour,
  onNextGuidedStep,
  onStopGuidedTour,
}) => {
  const [questionInput, setQuestionInput] = useState('');

  const handleQuestionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionInput.trim()) return;
    onAskCopilotQuestion(questionInput.trim());
    setQuestionInput('');
  };

  return (
    <section
      aria-label="Copiloto de Voz e Texto"
      className="bg-slate-900/95 border border-slate-800 rounded-xl p-5 space-y-4"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
            {isSpeaking ? (
              <div className="flex items-end gap-0.5 h-4" aria-hidden="true">
                <span className="w-1 h-4 bg-amber-400 rounded-full animate-voice-bar-1" />
                <span className="w-1 h-4 bg-amber-400 rounded-full animate-voice-bar-2" />
                <span className="w-1 h-4 bg-amber-400 rounded-full animate-voice-bar-3" />
                <span className="w-1 h-4 bg-amber-400 rounded-full animate-voice-bar-4" />
              </div>
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs text-amber-400 font-medium">
              <span>Olá, Maestro</span>
              <span aria-hidden="true">·</span>
              <span>Copiloto de Voz e Texto</span>
            </div>
            <h2 className="text-base font-semibold text-slate-100">
              {activeGuide.mentorTitle}
            </h2>
          </div>
        </div>

        {/* Voice Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {guidedStepIndex === null ? (
            <button
              type="button"
              onClick={onStartGuidedTour}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Preenchimento Guiado por Voz</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onNextGuidedStep}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>
                  Próximo Campo ({guidedStepIndex + 1}/{totalGuidedSteps})
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onStopGuidedTour}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Encerrar Guia
              </button>
            </div>
          )}

          {isSpeaking ? (
            <button
              type="button"
              onClick={onStopSpeaking}
              aria-label="Parar leitura em voz alta"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Parar Voz</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSpeakText(activeGuide.voiceExplanation)}
              aria-label="Ouvir orientação por voz deste campo"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 text-amber-400" />
              <span>Ouvir Orientação</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleVoiceEnabled}
            aria-label={voiceEnabled ? 'Desativar voz automática do Copiloto' : 'Ativar voz automática do Copiloto'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              voiceEnabled
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{voiceEnabled ? 'Voz Ativa' : 'Voz Muda'}</span>
          </button>
        </div>
      </div>

      {/* Active Field Guidance Box */}
      <div className="bg-slate-950/90 border border-slate-800/90 rounded-lg p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            Campo em foco: <strong className="text-amber-300">{activeGuide.fieldLabel}</strong>
          </span>
          {isLoadingCopilot && (
            <span className="text-amber-400 font-mono">Gerando novas ideias com IA...</span>
          )}
        </div>
        <p className="text-sm text-slate-200 leading-relaxed">
          {activeGuide.voiceExplanation}
        </p>
        <p className="text-xs text-amber-300/90">
          Dica de Mestre: {activeGuide.proTip}
        </p>
      </div>

      {/* Clickable Field Suggestions */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-slate-400">
          Sugestões da IA para <span className="text-slate-200">{activeGuide.fieldLabel}</span> (clique para aplicar):
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {activeGuide.suggestions.map((sug, index) => (
            <button
              key={`${activeGuide.fieldId}-sug-${index}`}
              type="button"
              onClick={() => onApplySuggestion(activeGuide.fieldId, sug.value, sug.label)}
              className="text-left p-3 rounded-lg bg-slate-950/80 border border-slate-800 hover:border-amber-500/50 hover:bg-slate-900 transition-all group cursor-pointer flex flex-col justify-between gap-2"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-amber-400 group-hover:text-amber-300">
                    {sug.label}
                  </span>
                  <Check className="w-3.5 h-3.5 text-slate-600 group-hover:text-amber-400 shrink-0" />
                </div>
                <p className="text-xs text-slate-100 font-medium line-clamp-2">
                  {sug.value}
                </p>
              </div>
              <span className="text-[11px] text-slate-400 leading-snug">
                {sug.reason}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Free-form Voice & Text Mentor Input */}
      <form onSubmit={handleQuestionSubmit} className="pt-1 space-y-2">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleMicrophone}
            aria-label={isListeningMic ? 'Parar gravação de voz' : 'Falar com o Copiloto por microfone'}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isListeningMic
                ? 'bg-rose-500 text-white border-rose-400'
                : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
            }`}
          >
            {isListeningMic ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-amber-400" />}
            <span>{isListeningMic ? 'Ouvindo você...' : 'Falar por Voz'}</span>
          </button>

          <input
            type="text"
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder="Ou peça ao Copiloto: ex. 'Monte um briefing para clínica de estética no WhatsApp Status'..."
            aria-label="Conversar com o Copiloto de IA"
            className="flex-1 min-w-0 bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />

          <button
            type="submit"
            disabled={!questionInput.trim() || isLoadingCopilot}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-800 text-amber-300 border border-slate-700 hover:bg-slate-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Enviar</span>
          </button>
        </div>

        {lastMentorReply && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg px-3.5 py-2.5 text-xs text-amber-100 flex items-start justify-between gap-3">
            <p className="leading-relaxed">{lastMentorReply}</p>
            <button
              type="button"
              onClick={() => onSpeakText(lastMentorReply)}
              className="text-amber-300 hover:text-amber-200 underline shrink-0 cursor-pointer"
            >
              Ouvir
            </button>
          </div>
        )}
      </form>
    </section>
  );
};
