import React from 'react';
import { Volume2, Sparkles } from 'lucide-react';
import type { BriefingFieldId } from '../utils/carouselLogic';

interface FieldCopilotTriggerProps {
  fieldId: BriefingFieldId;
  fieldLabel: string;
  activeFieldId: BriefingFieldId | null;
  isLoadingField: BriefingFieldId | null;
  onTriggerCopilot: (fieldId: BriefingFieldId) => void;
}

export const FieldCopilotTrigger: React.FC<FieldCopilotTriggerProps> = ({
  fieldId,
  fieldLabel,
  activeFieldId,
  isLoadingField,
  onTriggerCopilot,
}) => {
  const isActive = activeFieldId === fieldId;
  const isLoading = isLoadingField === fieldId;

  return (
    <button
      type="button"
      onClick={() => onTriggerCopilot(fieldId)}
      aria-label={`Copiloto IA e Voz para ${fieldLabel}`}
      title={`Pedir sugestão e explicação por voz da IA para: ${fieldLabel}`}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
        isActive
          ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-xs'
          : 'bg-slate-800/90 text-amber-400/90 border-slate-700 hover:bg-amber-500/15 hover:text-amber-300 hover:border-amber-500/40'
      }`}
    >
      <Sparkles className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
      <span>{isLoading ? 'Consultando IA...' : 'IA Sugerir'}</span>
      <Volume2 className="w-3.5 h-3.5 opacity-80" />
    </button>
  );
};
