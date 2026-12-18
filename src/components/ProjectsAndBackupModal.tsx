import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  FolderOpen,
  Plus,
  Copy,
  Trash2,
  Download,
  Upload,
  Palette,
  Check,
  HardDrive,
  RotateCcw,
  Share2,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  RefreshCw,
  Smartphone,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  BrandKitPreset,
  SavedCarouselProject,
  StorageBackendUsed,
} from '../utils/projectStorageLogic';
import { apiFetch } from '../utils/apiClient';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface ProjectsAndBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeProjectId: string;
  activeProjectName: string;
  storageBackend: StorageBackendUsed;
  lastSavedAt: string | null;
  projects: SavedCarouselProject[];
  brandKits: BrandKitPreset[];
  onRenameActiveProject: (name: string) => void;
  onSaveProjectSnapshot: () => void;
  onCreateNewProject: () => void;
  onDuplicateProject: (projectId: string) => void;
  onLoadProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onSaveCurrentBrandKit: (name: string) => void;
  onApplyBrandKit: (kit: BrandKitPreset) => void;
  onDeleteBrandKit: (kitId: string) => void;
  onExportBackupJson: () => void;
  onImportBackupJson: (file: File) => void;
  onResetWorkspaceToDefault: () => void;
  cloudUser?: User | null;
  isSigningIn?: boolean;
  authError?: string | null;
  suggestGoogleRedirect?: boolean;
  cloudSyncState?: 'idle' | 'syncing' | 'synced' | 'error';
  cloudSyncError?: string | null;
  onSignInWithGoogle?: () => void;
  onSignInWithGoogleRedirect?: () => void;
  onOpenAccountModal?: () => void;
  onSignOut?: () => void;
  onSyncNowToCloud?: () => void;
}

export const ProjectsAndBackupModal: React.FC<ProjectsAndBackupModalProps> = ({
  isOpen,
  onClose,
  activeProjectId,
  activeProjectName,
  storageBackend,
  lastSavedAt,
  projects,
  brandKits,
  onRenameActiveProject,
  onSaveProjectSnapshot,
  onCreateNewProject,
  onDuplicateProject,
  onLoadProject,
  onDeleteProject,
  onSaveCurrentBrandKit,
  onApplyBrandKit,
  onDeleteBrandKit,
  onExportBackupJson,
  onImportBackupJson,
  onResetWorkspaceToDefault,
  cloudUser = null,
  isSigningIn = false,
  authError = null,
  suggestGoogleRedirect = false,
  cloudSyncState = 'idle',
  cloudSyncError = null,
  onSignInWithGoogle,
  onSignInWithGoogleRedirect,
  onOpenAccountModal,
  onSignOut,
  onSyncNowToCloud,
}) => {
  const [activeTab, setActiveTab] = useState<'projects' | 'brand_kits' | 'backup'>('projects');
  const [newKitName, setNewKitName] = useState('');
  const [downloadingPkg, setDownloadingPkg] = useState<
    'html' | 'build' | 'android' | 'android-native' | 'source' | null
  >(null);
  const [pkgDownloadStatus, setPkgDownloadStatus] = useState<string | null>(null);
  const [readyPkgDownload, setReadyPkgDownload] = useState<{
    url: string;
    filename: string;
    sizeMb: string;
    file: File;
  } | null>(null);
  const [copiedAndroidPrompt, setCopiedAndroidPrompt] = useState(false);
  const { isInstallable: isPwaInstallable, isInstalled: isPwaInstalled, install: installPwa } =
    usePWAInstall();
  const backupFileRef = useRef<HTMLInputElement | null>(null);

  const handleCopyAiStudioAndroidPrompt = async () => {
    const liveUrl =
      typeof window !== 'undefined' && window.location.protocol.startsWith('http')
        ? window.location.origin
        : 'https://ais-pre-rbadjrli33o54fodw224c7-287070935420.us-west2.run.app';
    const prompt = `Crie um aplicativo Android nativo em Kotlin (package com.maestrosdaia.carrosselia, nome "Carrossel IA", tema escuro #020617 com destaque #FBBF24) que encapsula em tela cheia o estúdio Carrossel IA — Maestros da IA:\n\nURL principal: ${liveUrl}\n\nRequisitos:\n1. MainActivity com WebView em tela cheia (#020617), JavaScript, DOM Storage, Database, CookieManager (incluindo third-party cookies), MIXED_CONTENT_NEVER_ALLOW e Edge-to-Edge com WindowInsetsCompat (systemBars + ime).\n2. Ponte nativa @JavascriptInterface "AndroidDownloadBridge" com saveBase64File(filename, mimeType, base64Data) salvando PNG, JPEG, WebP, PDF, ZIP e JSON em MediaStore.Downloads (Downloads/CarrosselIA/).\n3. Upload de fotos da galeria via WebChromeClient.onShowFileChooser e permissão RECORD_AUDIO para o Mentor de Voz.\n4. Botão Voltar navegando no histórico da WebView e links sociais externos abrindo no app/navegador do celular.`;
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedAndroidPrompt(true);
      setTimeout(() => setCopiedAndroidPrompt(false), 3000);
    } catch {
      setPkgDownloadStatus('Prompt disponível dentro do arquivo PROMPT-AI-STUDIO-ANDROID.txt no ZIP Android.');
    }
  };

  useEffect(() => {
    return () => {
      if (readyPkgDownload?.url) {
        URL.revokeObjectURL(readyPkgDownload.url);
      }
    };
  }, [readyPkgDownload]);

  const handleDownloadAppPackage = async (
    variant: 'html' | 'build' | 'android' | 'android-native' | 'source'
  ) => {
    const variantMeta: Record<
      'html' | 'build' | 'android' | 'android-native' | 'source',
      { filename: string; mime: string; preparing: string }
    > = {
      html: {
        filename: 'carrossel-ia-app-html5.html',
        mime: 'text/html;charset=utf-8',
        preparing: 'Preparando Aplicativo HTML5 Independente (.HTML único)...',
      },
      build: {
        filename: 'carrossel-ia-build-html.zip',
        mime: 'application/zip',
        preparing: 'Preparando Pacote Web HTML5 Completo (.ZIP)...',
      },
      android: {
        filename: 'carrossel-ia-android-apk-projeto.zip',
        mime: 'application/zip',
        preparing: 'Preparando Projeto Android Híbrido / APK (.ZIP)...',
      },
      'android-native': {
        filename: 'carrossel-ia-android-nativo-compose.zip',
        mime: 'application/zip',
        preparing: 'Preparando Projeto Android NATIVO Kotlin + Jetpack Compose (.ZIP)...',
      },
      source: {
        filename: 'carrossel-ia-projeto-completo.zip',
        mime: 'application/zip',
        preparing: 'Preparando Projeto Completo Node + IA (.ZIP)...',
      },
    };
    const meta = variantMeta[variant];
    setDownloadingPkg(variant);
    setPkgDownloadStatus(meta.preparing);
    try {
      const response = await apiFetch(`/api/download/app-package?type=${variant}`, {
        method: 'GET',
        credentials: 'same-origin',
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const sizeMb = (blob.size / (1024 * 1024)).toFixed(2);
      const file = new File([blob], meta.filename, { type: meta.mime });
      const url = URL.createObjectURL(blob);

      setReadyPkgDownload((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return { url, filename: meta.filename, sizeMb, file };
      });

      const link = document.createElement('a');
      link.href = url;
      link.download = meta.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setPkgDownloadStatus(
        `Arquivo pronto (${meta.filename} · ${sizeMb} MB)! Se o download não iniciar automaticamente no celular, toque em "Salvar / Enviar pelo Celular" abaixo.`
      );
    } catch {
      setPkgDownloadStatus(
        'Não foi possível baixar agora. Recarregue a prévia do aplicativo e tente novamente.'
      );
    } finally {
      setDownloadingPkg(null);
    }
  };

  const handleShareReadyPackage = async () => {
    if (!readyPkgDownload) return;
    try {
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (nav.share && (!nav.canShare || nav.canShare({ files: [readyPkgDownload.file] }))) {
        await nav.share({
          title: 'Carrossel IA — Pacote do Aplicativo',
          text: `Pacote compilado (${readyPkgDownload.filename})`,
          files: [readyPkgDownload.file],
        });
        setPkgDownloadStatus('Arquivo enviado pelo compartilhamento do dispositivo!');
        return;
      }
    } catch {
      // User cancelled or WebView blocked share; fall back to anchor click
    }
    const link = document.createElement('a');
    link.href = readyPkgDownload.url;
    link.download = readyPkgDownload.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const backendLabel =
    storageBackend === 'indexeddb'
      ? 'Auto-save local (IndexedDB · suporta fotos em alta resolução)'
      : storageBackend === 'localstorage'
      ? 'Auto-save local (Modo fallback localStorage)'
      : 'Modo sessão (use Exportar Backup JSON para salvar em arquivo)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Projetos Salvos, Kits de Marca e Backup"
      data-testid="projects-backup-modal"
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4"
    >
      <button
        type="button"
        aria-label="Fechar janela de projetos"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm cursor-pointer"
      />

      <div className="relative z-10 w-full md:max-w-2xl max-h-[90vh] bg-slate-950 border border-slate-800 rounded-t-2xl md:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-slate-900/90">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-100">
              Projetos, Kits de Marca &amp; Backup
            </h2>
            <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
              <HardDrive className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate">{backendLabel}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:text-slate-100 hover:bg-slate-700 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-4 sm:px-5 pt-3">
          <div
            role="tablist"
            className="grid grid-cols-3 gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg"
          >
            {(
              [
                { id: 'projects', label: `Projetos (${projects.length})` },
                { id: 'brand_kits', label: `Kits de Marca (${brandKits.length})` },
                { id: 'backup', label: 'Backup & Recuperação' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[38px] px-2 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer truncate ${
                  activeTab === tab.id
                    ? 'bg-amber-400 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 pb-safe">
          {activeTab === 'projects' && (
            <div className="space-y-4">
              {/* Firebase Cloud Sync Panel */}
              <div
                data-testid="firebase-cloud-panel"
                className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {cloudUser ? (
                      <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <CloudOff className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {cloudUser
                          ? `Nuvem Firebase · ${cloudUser.displayName || cloudUser.email || 'Conta Google'}`
                          : 'Sincronização na Nuvem (Firebase)'}
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {cloudUser
                          ? !cloudUser.emailVerified
                            ? 'Confirme seu e-mail na janela Minha Conta para ativar a sincronização no Firestore.'
                            : cloudSyncState === 'syncing'
                            ? 'Sincronizando projetos e kits de marca com o Firestore...'
                            : cloudSyncState === 'error'
                            ? 'Atenção: erro parcial de sincronização (cópia local preservada).'
                            : 'Projetos e Kits de Marca sincronizados entre seus dispositivos.'
                          : 'Entre com Google ou e-mail e senha para salvar e acessar seus carrosséis e Kits de Marca em qualquer dispositivo.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {!cloudUser ? (
                      <>
                        <button
                          type="button"
                          disabled={isSigningIn || !onSignInWithGoogle}
                          onClick={onSignInWithGoogle}
                          data-testid="modal-google-signin"
                          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                        >
                          <LogIn className="w-3.5 h-3.5" />
                          <span>{isSigningIn ? 'Entrando...' : 'Entrar com Google'}</span>
                        </button>
                        {onOpenAccountModal && (
                          <button
                            type="button"
                            disabled={isSigningIn}
                            onClick={onOpenAccountModal}
                            data-testid="modal-open-account-auth"
                            className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                          >
                            <span>E-mail / Conta</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        {!cloudUser.emailVerified && onOpenAccountModal ? (
                          <button
                            type="button"
                            onClick={onOpenAccountModal}
                            data-testid="modal-verify-email-account"
                            className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer whitespace-nowrap"
                          >
                            <span>Verificar E-mail</span>
                          </button>
                        ) : (
                          onSyncNowToCloud && (
                            <button
                              type="button"
                              disabled={cloudSyncState === 'syncing'}
                              onClick={onSyncNowToCloud}
                              data-testid="modal-cloud-sync-now"
                              className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-emerald-300 border border-emerald-500/35 hover:bg-slate-700 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${cloudSyncState === 'syncing' ? 'animate-spin' : ''}`}
                              />
                              <span>Sincronizar</span>
                            </button>
                          )
                        )}
                        {onSignOut && (
                          <button
                            type="button"
                            onClick={onSignOut}
                            data-testid="modal-google-signout"
                            className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 hover:text-slate-100 cursor-pointer whitespace-nowrap"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Sair</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {(authError || cloudSyncError) && (
                  <div className="text-[11px] text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-lg px-2.5 py-2 space-y-2">
                    <p>{authError || cloudSyncError}</p>
                    {suggestGoogleRedirect && !cloudUser && onSignInWithGoogleRedirect && (
                      <button
                        type="button"
                        disabled={isSigningIn}
                        onClick={onSignInWithGoogleRedirect}
                        className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 cursor-pointer"
                      >
                        <span>Entrar com Google via redirecionamento</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Active Project Rename & Quick Save */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-amber-300">Projeto Ativo</span>
                  {lastSavedAt && (
                    <span className="text-[11px] font-mono tabular-nums text-emerald-400">
                      Salvo às {lastSavedAt}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={activeProjectName}
                    onChange={(e) => onRenameActiveProject(e.target.value)}
                    aria-label="Nome do projeto ativo"
                    placeholder="Nome do projeto..."
                    className="flex-1 min-w-[180px] bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={onSaveProjectSnapshot}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Salvar Agora</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onCreateNewProject();
                      onClose();
                    }}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 text-amber-300 border border-slate-700 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Novo Projeto</span>
                  </button>
                </div>
              </div>

              {/* Saved Projects List */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-400">
                  Biblioteca Local ({projects.length})
                </div>
                {projects.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-900/60 border border-slate-800 rounded-lg p-4">
                    Clique em &ldquo;Salvar Agora&rdquo; para guardar este carrossel na sua biblioteca de projetos.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {projects.map((proj) => {
                      const isCurrent = proj.id === activeProjectId;
                      return (
                        <div
                          key={proj.id}
                          className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                            isCurrent
                              ? 'bg-amber-500/10 border-amber-500/45'
                              : 'bg-slate-900/70 border-slate-800'
                          }`}
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="text-xs font-semibold text-slate-100 truncate">
                              {proj.name}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                              {proj.carouselResult.slides.length} slides ·{' '}
                              {new Date(proj.updatedAt).toLocaleString('pt-BR', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {!isCurrent ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onLoadProject(proj.id);
                                  onClose();
                                }}
                                className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
                              >
                                <FolderOpen className="w-3.5 h-3.5" />
                                <span>Abrir</span>
                              </button>
                            ) : (
                              <span className="text-[11px] font-medium text-emerald-400 px-2">
                                Ativo
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => onDuplicateProject(proj.id)}
                              title="Duplicar projeto"
                              aria-label={`Duplicar ${proj.name}`}
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:text-amber-300 hover:bg-slate-700 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>

                            {projects.length > 1 && (
                              <button
                                type="button"
                                onClick={() => onDeleteProject(proj.id)}
                                title="Excluir projeto"
                                aria-label={`Excluir ${proj.name}`}
                                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-slate-800 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'brand_kits' && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newKitName.trim()) return;
                  onSaveCurrentBrandKit(newKitName.trim());
                  setNewKitName('');
                }}
                className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 space-y-2.5"
              >
                <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5" />
                  <span>Salvar Identidade Visual Atual como Kit de Marca</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Guarda @perfil, paleta, fontes Google Fonts, estilo do Texto de Apoio e posição padrão para reutilizar em 1 clique.
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newKitName}
                    onChange={(e) => setNewKitName(e.target.value)}
                    placeholder="Ex: Marca Principal Escura, Cliente Clínica, Papiro Editorial..."
                    className="flex-1 min-w-[200px] bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={!newKitName.trim()}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Salvar Kit</span>
                  </button>
                </div>
              </form>

              {brandKits.length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-900/60 border border-slate-800 rounded-lg p-4">
                  Nenhum Kit de Marca salvo ainda. Configure suas cores e fontes e salve acima para padronizar todos os próximos carrosséis.
                </p>
              ) : (
                <div className="space-y-2">
                  {brandKits.map((kit) => (
                    <div
                      key={kit.id}
                      className="p-3 rounded-xl bg-slate-900/75 border border-slate-800 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex shrink-0">
                          <span
                            className="w-4 h-7 rounded-l border border-white/15"
                            style={{ backgroundColor: kit.customColors.bg }}
                          />
                          <span
                            className="w-4 h-7 rounded-r border border-white/15"
                            style={{ backgroundColor: kit.customColors.accent }}
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-100 truncate">
                            {kit.name}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {kit.profileHandle} · {kit.typography.headingFont} +{' '}
                            {kit.typography.bodyFont}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onApplyBrandKit(kit);
                            onClose();
                          }}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer"
                        >
                          Aplicar Kit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBrandKit(kit.id)}
                          aria-label={`Remover kit ${kit.name}`}
                          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-slate-800 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'backup' && (
            <div className="space-y-4">
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-semibold text-slate-100">
                  Exportação e Restauração Completa (.JSON)
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Gere um arquivo de backup com seu projeto atual, todos os projetos salvos, fotos locais e Kits de Marca — ideal para transferir entre computador, celular Android, iPhone ou TV, ou recuperar tudo em qualquer navegador.
                </p>

                <input
                  ref={backupFileRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) {
                      onImportBackupJson(file);
                      onClose();
                    }
                  }}
                  className="hidden"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onExportBackupJson}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Baixar Backup Completo (.JSON)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => backupFileRef.current?.click()}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-emerald-300 border border-emerald-500/40 hover:bg-slate-700 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Restaurar Backup (.JSON)</span>
                  </button>
                </div>
              </div>

              <div className="bg-slate-900/90 border border-emerald-500/35 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-semibold text-emerald-300">
                  Pacotes Portáteis do Aplicativo — HTML5 Independente &amp; Android (APK)
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Baixe a versão HTML5 autônoma (arquivo único pronto para abrir direto no navegador), o pacote Web HTML5 (.ZIP), o projeto Android Studio/Gradle pronto para gerar o APK nativo com 100% de paridade (incluindo GitHub Actions automático) ou o código-fonte completo com servidor Node + IA.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={downloadingPkg !== null}
                    data-testid="btn-download-android-native-zip"
                    onClick={() => handleDownloadAppPackage('android-native')}
                    className="sm:col-span-2 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4 shrink-0" />
                    <span>
                      {downloadingPkg === 'android-native'
                        ? 'Baixando App Nativo Kotlin + Compose...'
                        : 'App Nativo Android — Kotlin + Jetpack Compose (.ZIP)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={downloadingPkg !== null}
                    data-testid="btn-download-standalone-html"
                    onClick={() => handleDownloadAppPackage('html')}
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>
                      {downloadingPkg === 'html'
                        ? 'Baixando HTML5 Único...'
                        : 'App HTML5 Único (.HTML)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={downloadingPkg !== null}
                    data-testid="btn-download-android-zip"
                    onClick={() => handleDownloadAppPackage('android')}
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-amber-300 border border-amber-500/40 hover:bg-slate-700 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>
                      {downloadingPkg === 'android'
                        ? 'Baixando Android Híbrido...'
                        : 'Android Híbrido WebView / APK (.ZIP)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={downloadingPkg !== null}
                    data-testid="btn-download-build-zip"
                    onClick={() => handleDownloadAppPackage('build')}
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-emerald-300 border border-emerald-500/40 hover:bg-slate-700 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>
                      {downloadingPkg === 'build'
                        ? 'Baixando Pacote Web...'
                        : 'Build Web HTML5 (.ZIP)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={downloadingPkg !== null}
                    data-testid="btn-download-source-zip"
                    onClick={() => handleDownloadAppPackage('source')}
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-800 text-amber-300 border border-amber-500/40 hover:bg-slate-700 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>
                      {downloadingPkg === 'source'
                        ? 'Baixando Projeto...'
                        : 'Código-Fonte Completo (.ZIP)'}
                    </span>
                  </button>
                </div>
                <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
                  {isPwaInstallable && !isPwaInstalled && (
                    <button
                      type="button"
                      onClick={installPwa}
                      data-testid="btn-install-pwa-modal"
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Instalar Direto no Android (PWA)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleCopyAiStudioAndroidPrompt}
                    data-testid="btn-copy-aistudio-android-prompt"
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-950 text-amber-300 border border-amber-500/40 hover:bg-slate-800 cursor-pointer"
                  >
                    {copiedAndroidPrompt ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Prompt Android Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar Prompt p/ Emulador USB do AI Studio</span>
                      </>
                    )}
                  </button>
                </div>

                {pkgDownloadStatus && (
                  <p
                    role="status"
                    data-testid="pkg-download-status"
                    className="text-[11px] text-emerald-300 leading-snug"
                  >
                    {pkgDownloadStatus}
                  </p>
                )}

                {readyPkgDownload && (
                  <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleShareReadyPackage}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Salvar / Enviar pelo Celular</span>
                    </button>

                    <a
                      href={readyPkgDownload.url}
                      download={readyPkgDownload.filename}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-950 text-emerald-300 border border-emerald-500/40 hover:bg-slate-800 underline underline-offset-2"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>
                        Toque aqui para baixar ({readyPkgDownload.filename} · {readyPkgDownload.sizeMb} MB)
                      </span>
                    </a>
                  </div>
                )}
              </div>

              <div className="bg-rose-950/25 border border-rose-500/30 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 max-w-md">
                  <div className="text-xs font-semibold text-rose-300">
                    Recuperação de Fábrica (Fallback Seguro)
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Restaura o projeto ativo para o modelo inicial do estúdio mantendo seus projetos salvos intactos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onResetWorkspaceToDefault();
                    onClose();
                  }}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-rose-500/15 text-rose-300 border border-rose-500/40 hover:bg-rose-500/25 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar Modelo Padrão</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
