import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_BRIEFING, getActiveColors } from './carouselLogic.ts';
import { DEFAULT_TYPOGRAPHY_SETTINGS } from './typographyLogic.ts';
import {
  buildBrandDnaArtApplication,
  buildBrandDnaCopilotContext,
  suggestHighContrastTextForBg,
} from './brandDnaApplication.ts';
import type { BrandDnaProfile } from './brandDnaSchema.ts';

const SAMPLE_DNA_HIGH_CONTRAST: BrandDnaProfile = {
  marca: {
    nome: 'Atelier Sol',
    segmento: 'Arquitetura Minimalista',
    publico_alvo: 'Clientes residenciais premium',
  },
  cores: [
    { hex: '#0F172A', rgb: [15, 23, 42], papel: 'fundo', origem: 'imagem' },
    { hex: '#F8FAFC', rgb: [248, 250, 252], papel: 'texto', origem: 'imagem' },
    { hex: '#F59E0B', rgb: [245, 158, 11], papel: 'destaque', origem: 'imagem' },
  ],
  tipografia: { titulo: 'Playfair Display', corpo: 'Inter', estimado: true },
  estilo_visual: {
    descricao: 'Minimalismo sofisticado de luxo',
    tom: 'Elegante',
    layout: 'Galeria limpa',
    uso_de_imagens: 'Fotografia arquitetônica',
  },
  dna: {
    valores: ['Clareza', 'Atemporalidade'],
    missao: 'Criar espaços serenos',
    objetivo: 'Autoridade',
    metas: ['Gerar consultas'],
    tom_de_voz: 'Sereno, consultivo e preciso',
  },
  confianca: { geral: 0.9 },
  nao_encontrado: [],
};

test('buildBrandDnaArtApplication creates Marca palette, maps style/fonts/tone, and passes WCAG AA for high contrast', () => {
  const result = buildBrandDnaArtApplication(
    SAMPLE_DNA_HIGH_CONTRAST,
    DEFAULT_BRIEFING,
    DEFAULT_TYPOGRAPHY_SETTINGS
  );

  assert.equal(result.palette.name, 'Marca: Atelier Sol');
  assert.equal(result.palette.id, 'brand-dna-atelier_sol');
  assert.equal(result.palette.bg, '#0F172A');
  assert.equal(result.palette.text, '#F8FAFC');
  assert.equal(result.palette.accent, '#F59E0B');
  assert.equal(result.visualStyle, 'luxury_minimal_quiet');
  assert.equal(result.headingFont, 'Playfair Display');
  assert.equal(result.bodyFont, 'Inter');
  assert.equal(result.tone, 'Sereno, consultivo e preciso');
  assert.equal(result.wcagPassAA, true);
  assert.equal(result.wcagAlert, null);
  assert.ok(result.contrastRatio >= 15);

  // Confirm getActiveColors resolves brand-dna-* paletteId directly from customColors
  const resolved = getActiveColors({
    ...DEFAULT_BRIEFING,
    paletteId: result.palette.id,
    customColors: {
      bg: result.palette.bg,
      text: result.palette.text,
      accent: result.palette.accent,
    },
  });
  assert.equal(resolved.bg, '#0F172A');
  assert.equal(resolved.accent, '#F59E0B');
});

test('buildBrandDnaArtApplication emits WCAG alert when bg/text contrast is below 4.5:1', () => {
  const lowContrastDna: BrandDnaProfile = {
    ...SAMPLE_DNA_HIGH_CONTRAST,
    cores: [
      { hex: '#64748B', rgb: [100, 116, 139], papel: 'fundo', origem: 'imagem' },
      { hex: '#94A3B8', rgb: [148, 163, 184], papel: 'texto', origem: 'imagem' },
      { hex: '#F59E0B', rgb: [245, 158, 11], papel: 'destaque', origem: 'imagem' },
    ],
  };

  const result = buildBrandDnaArtApplication(
    lowContrastDna,
    DEFAULT_BRIEFING,
    DEFAULT_TYPOGRAPHY_SETTINGS
  );
  assert.equal(result.wcagPassAA, false);
  assert.ok(result.contrastRatio < 4.5);
  assert.ok(result.wcagAlert !== null);
  assert.match(result.wcagAlert!.message, /4\.5:1/);

  const suggested = suggestHighContrastTextForBg('#64748B');
  assert.equal(suggested, '#F8FAFC');
});

test('buildBrandDnaCopilotContext packs passive brand context cleanly for Copilot prompts', () => {
  const ctx = buildBrandDnaCopilotContext(SAMPLE_DNA_HIGH_CONTRAST);
  assert.equal(ctx.brandName, 'Atelier Sol');
  assert.equal(ctx.paletteName, 'Marca: Atelier Sol');
  assert.equal(ctx.colors.length, 3);
  assert.equal(ctx.voiceTone, 'Sereno, consultivo e preciso');
});

test('buildBrandDnaArtApplication keeps neutral background when Brand DNA only provides a vibrant accent color', () => {
  const accentOnlyDna: BrandDnaProfile = {
    ...SAMPLE_DNA_HIGH_CONTRAST,
    marca: {
      nome: 'Normatel',
      segmento: 'Material de Construção',
      publico_alvo: 'Consumidores e profissionais',
    },
    cores: [{ hex: '#FC7F3F', rgb: [252, 127, 63], papel: 'destaque', origem: 'site' }],
  };

  const result = buildBrandDnaArtApplication(
    accentOnlyDna,
    DEFAULT_BRIEFING,
    DEFAULT_TYPOGRAPHY_SETTINGS
  );

  // Must NOT flood the slide background with orange; keeps neutral background and sets brand orange as accent
  assert.notEqual(result.palette.bg, '#FC7F3F');
  assert.equal(result.palette.accent, '#FC7F3F');
  assert.equal(result.wcagPassAA, true);
});
