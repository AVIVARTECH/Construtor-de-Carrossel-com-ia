import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  FileCode2,
  FileDown,
  Image as ImageIcon,
  Share2,
  Copy,
  Check,
  Download,
  Loader2,
  FileType2,
} from 'lucide-react';
import {
  buildAuditExportFilename,
  buildAuditPlainText,
  buildAuditMarkdown,
  buildAuditHtmlDocument,
  generateAuditPdfBlob,
  renderAuditInfographicPngBlob,
  getSortModeLabel,
  type AuditExportFormat,
  type AuditExportInput,
} from '../utils/auditExportLogic';

interface AuditExportShareBarProps extends AuditExportInput {
  onNotify?: (message: string) => void;
}

interface ReadyExportFile {
  format: AuditExportFormat;
  label: string;
  filename: string;
  url: string;
  sizeLabel: string;
  file: File;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const FORMAT_META: Record<
  AuditExportFormat,
  { label: string; mime: string; shortLabel: string }
> = {
  txt: { label: 'Texto (.TXT)', shortLabel: 'Texto', mime: 'text/plain;charset=utf-8' },
  md: { label: 'Markdown (.MD)', shortLabel: 'Markdown', mime: 'text/markdown;charset=utf-8' },
  html: { label: 'HTML (.HTML)', shortLabel: 'HTML', mime: 'text/html;charset=utf-8' },
  pdf: { label: 'PDF (.PDF)', shortLabel: 'PDF', mime: 'application/pdf' },
  png: { label: 'Imagem (.PNG)', shortLabel: 'Imagem PNG', mime: 'image/png' },
};

export const AuditExportShareBar: React.FC<AuditExportShareBarProps> = ({
  report,
  sortMode,
  briefing,
  slides,
  heuristics,
  qualityMeta,
  hookAlternatives,
  onNotify,
}) => {
  const [busyFormat, setBusyFormat] = useState<AuditExportFormat | null>(null);
  const [copiedMode, setCopiedMode] = useState<'txt' | 'md' | null>(null);
  const [readyFile, setReadyFile] = useState<ReadyExportFile | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const activeUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
        activeUrlRef.current = null;
      }
    };
  }, []);

  const buildInputPayload = (): AuditExportInput => ({
    report,
    sortMode,
    briefing,
    slides,
    heuristics,
    qualityMeta,
    hookAlternatives,
    generatedAt: new Date().toISOString(),
  });

  const handleExportFormat = async (format: AuditExportFormat) => {
    setBusyFormat(format);
    setExportError(null);
    try {
      const payload = buildInputPayload();
      const meta = FORMAT_META[format];
      const filename = buildAuditExportFilename(briefing?.theme, format);

      let blob: Blob;
      if (format === 'txt') {
        blob = new Blob([buildAuditPlainText(payload)], { type: meta.mime });
      } else if (format === 'md') {
        blob = new Blob([buildAuditMarkdown(payload)], { type: meta.mime });
      } else if (format === 'html') {
        blob = new Blob([buildAuditHtmlDocument(payload)], { type: meta.mime });
      } else if (format === 'pdf') {
        blob = await generateAuditPdfBlob(payload);
      } else {
        blob = await renderAuditInfographicPngBlob(payload);
      }

      if (activeUrlRef.current) {
        URL.revokeObjectURL(activeUrlRef.current);
      }
      const objectUrl = URL.createObjectURL(blob);
      activeUrlRef.current = objectUrl;

      const file = new File([blob], filename, { type: meta.mime.split(';')[0] });
      setReadyFile({
        format,
        label: meta.label,
        filename,
        url: objectUrl,
        sizeLabel: formatFileSize(blob.size),
        file,
      });

      // Trigger standard browser download (plus persistent clickable link below for mobile WebViews)
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      onNotify?.(`Relatório de auditoria exportado em ${meta.label} (${filename})!`);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o arquivo de auditoria neste dispositivo.';
      setExportError(message);
      onNotify?.(message);
    } finally {
      setBusyFormat(null);
    }
  };

  const handleCopyContent = async (mode: 'txt' | 'md') => {
    setExportError(null);
    try {
      const payload = buildInputPayload();
      const content =
        mode === 'txt' ? buildAuditPlainText(payload) : buildAuditMarkdown(payload);

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(content);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = content;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }

      setCopiedMode(mode);
      window.setTimeout(() => {
        setCopiedMode((prev) => (prev === mode ? null : prev));
      }, 2200);

      onNotify?.(
        mode === 'txt'
          ? 'Resumo completo da auditoria copiado em Texto!'
          : 'Relatório completo da auditoria copiado em Markdown!'
      );
    } catch {
      const msg = 'Não foi possível copiar automaticamente. Use os botões de download abaixo.';
      setExportError(msg);
      onNotify?.(msg);
    }
  };

  const handleNativeShare = async (fileToShare?: File) => {
    setExportError(null);
    const payload = buildInputPayload();
    const shareTitle = `Auditoria Editorial — ${briefing?.theme || 'Carrossel'}`;
    const shareText = buildAuditPlainText(payload);

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        if (
          fileToShare &&
          typeof navigator.canShare === 'function' &&
          navigator.canShare({ files: [fileToShare] })
        ) {
          await navigator.share({
            title: shareTitle,
            text: `Relatório de auditoria e ranking dos slides (${fileToShare.name}).`,
            files: [fileToShare],
          });
          onNotify?.(`Arquivo ${fileToShare.name} enviado para compartilhamento!`);
          return;
        }

        await navigator.share({
          title: shareTitle,
          text: shareText,
        });
        onNotify?.('Resultado da auditoria compartilhado com sucesso!');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    // Graceful fallback when native Web Share API is unavailable (e.g. desktop browsers)
    await handleCopyContent('txt');
  };

  const isCalibrated = Boolean(report);

  return (
    <div
      data-testid="audit-export-share-bar"
      className="bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 sm:p-4 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-100">
            <Share2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Exportar &amp; Compartilhar Auditoria, Pontuação e Ordenação</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            {isCalibrated ? (
              <>
                Inclui nota geral, verificações Sim/Não, rubricas, roteamento e ranking na ordem ativa:{' '}
                <span className="text-amber-300 font-medium">{getSortModeLabel(sortMode)}</span>.
              </>
            ) : (
              <>
                Modo Raio-X Heurístico ativo — execute a auditoria calibrada para incluir também notas por rubrica e ranking calibrado.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleCopyContent('txt')}
            data-testid="audit-copy-txt"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-900 text-slate-200 border border-slate-700 hover:border-amber-400/60 hover:text-amber-300 transition-colors cursor-pointer"
          >
            {copiedMode === 'txt' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>{copiedMode === 'txt' ? 'Texto Copiado' : 'Copiar Texto'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleCopyContent('md')}
            data-testid="audit-copy-md"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-900 text-slate-200 border border-slate-700 hover:border-amber-400/60 hover:text-amber-300 transition-colors cursor-pointer"
          >
            {copiedMode === 'md' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <FileCode2 className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>{copiedMode === 'md' ? 'Markdown Copiado' : 'Copiar Markdown'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNativeShare(readyFile?.file)}
            data-testid="audit-native-share"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/40 hover:bg-amber-400 hover:text-slate-950 transition-colors cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Compartilhar</span>
          </button>
        </div>
      </div>

      {/* 5 Export Format Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {(
          [
            {
              id: 'txt' as const,
              title: 'Texto',
              ext: '.TXT',
              hint: 'WhatsApp / Chat',
              icon: FileText,
            },
            {
              id: 'md' as const,
              title: 'Markdown',
              ext: '.MD',
              hint: 'Notion / Docs',
              icon: FileType2,
            },
            {
              id: 'html' as const,
              title: 'HTML',
              ext: '.HTML',
              hint: 'Painel Visual Web',
              icon: FileCode2,
            },
            {
              id: 'pdf' as const,
              title: 'PDF',
              ext: '.PDF',
              hint: 'Relatório Executivo',
              icon: FileDown,
            },
            {
              id: 'png' as const,
              title: 'Imagem',
              ext: '.PNG',
              hint: 'Card Infográfico',
              icon: ImageIcon,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const isLoading = busyFormat === item.id;
          return (
            <button
              key={item.id}
              type="button"
              disabled={busyFormat !== null}
              onClick={() => handleExportFormat(item.id)}
              data-testid={`audit-export-${item.id}`}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-left bg-slate-900/90 border border-slate-800 hover:border-amber-400/60 hover:bg-slate-900 disabled:opacity-60 transition-colors cursor-pointer min-w-0"
            >
              <div className="w-7 h-7 rounded-md bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0 text-amber-400">
                {isLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Icon className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100 leading-tight">
                  <span className="truncate">{item.title}</span>
                  <span className="text-[10px] font-mono text-amber-400/90">{item.ext}</span>
                </div>
                <div className="text-[10px] text-slate-400 truncate">{item.hint}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Persistent Clickable Download & Mobile Share Fallback Strip */}
      {readyFile && (
        <div
          role="status"
          data-testid="audit-export-ready-strip"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-emerald-500/10 border border-emerald-500/35 rounded-lg px-3 py-2.5 text-xs"
        >
          <div className="min-w-0 text-emerald-100">
            <span className="font-semibold text-emerald-300">{readyFile.label} pronto:</span>{' '}
            <span className="font-mono text-[11px] break-all">{readyFile.filename}</span>{' '}
            <span className="text-emerald-300/80 text-[11px]">({readyFile.sizeLabel})</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={readyFile.url}
              download={readyFile.filename}
              data-testid="audit-export-fallback-link"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar Arquivo</span>
            </a>
            <button
              type="button"
              onClick={() => handleNativeShare(readyFile.file)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium bg-slate-900 text-emerald-200 border border-emerald-500/40 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Enviar / Salvar</span>
            </button>
          </div>
        </div>
      )}

      {exportError && (
        <div
          role="alert"
          className="text-xs text-rose-300 bg-rose-950/60 border border-rose-500/40 rounded-lg px-3 py-2"
        >
          {exportError}
        </div>
      )}
    </div>
  );
};
