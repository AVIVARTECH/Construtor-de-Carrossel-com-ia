import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mergeBrandDnaWithLocalColors,
  parseBrandDnaJson,
  stripJsonMarkdownFences,
} from './brandDnaSchema.ts';
import type { ExtractedBrandColor } from './brandDnaColorExtractor.ts';

test('stripJsonMarkdownFences and parseBrandDnaJson clean fenced JSON and validate HEX integrity', () => {
  const raw = [
    '```json',
    JSON.stringify({
      marca: { nome: 'Atelier Sol', segmento: 'Arquitetura', publico_alvo: 'Clientes residenciais' },
      cores: [
        { hex: '#0f172a', rgb: [1, 2, 3], papel: 'fundo', origem: 'imagem' },
        { hex: 'NOT_A_HEX', rgb: [999, -1, 0], papel: 'primaria', origem: 'inferido' },
        { hex: '#f59e0b', rgb: [245, 158, 11], papel: 'destaque', origem: 'site' },
      ],
      tipografia: { titulo: 'Playfair Display', corpo: 'Inter', estimado: true },
      estilo_visual: {
        descricao: 'Editorial limpo',
        tom: 'Sofisticado',
        layout: 'Assimetria minimalista',
        uso_de_imagens: 'Fotografia natural',
      },
      dna: {
        valores: ['Clareza', 'Precisão'],
        missao: 'Projetar espaços atemporais',
        objetivo: 'Autoridade local',
        metas: ['Gerar consultas'],
        tom_de_voz: 'Consultivo e sereno',
      },
      confianca: { geral: 85, marca: 0.9 },
      nao_encontrado: ['tipografia.corpo exata'],
    }),
    '```',
  ].join('\n');

  assert.ok(stripJsonMarkdownFences(raw).startsWith('{'));
  const parsed = parseBrandDnaJson(raw);

  assert.equal(parsed.marca.nome, 'Atelier Sol');
  // Invalid HEX entry dropped; valid HEX normalized uppercase with accurate RGB recomputed
  assert.equal(parsed.cores.length, 2);
  assert.equal(parsed.cores[0].hex, '#0F172A');
  assert.deepEqual(parsed.cores[0].rgb, [15, 23, 42]);
  assert.equal(parsed.cores[1].hex, '#F59E0B');
  assert.equal(parsed.confianca.geral, 0.85);
  assert.equal(parsed.confianca.marca, 0.9);
  assert.deepEqual(parsed.nao_encontrado, ['tipografia.corpo exata']);
});

test('mergeBrandDnaWithLocalColors gives strict precedence to locally measured HEX/RGB while preserving AI roles', () => {
  const aiProfile = parseBrandDnaJson(
    JSON.stringify({
      marca: { nome: 'Marca Teste', segmento: 'Tech', publico_alvo: 'Founders' },
      cores: [
        // Slightly inaccurate AI estimate near #0F172A
        { hex: '#141B30', rgb: [20, 27, 48], papel: 'fundo', origem: 'imagem' },
        // Slightly inaccurate AI estimate near #F59E0B
        { hex: '#F09A10', rgb: [240, 154, 16], papel: 'destaque', origem: 'imagem' },
      ],
      tipografia: { titulo: 'Space Grotesk', corpo: 'Inter', estimado: true },
      estilo_visual: { descricao: 'Tech', tom: 'Direto', layout: 'Grid', uso_de_imagens: 'Minimal' },
      dna: { valores: ['Agilidade'], missao: '', objetivo: '', metas: [], tom_de_voz: 'Objetivo' },
      confianca: { geral: 0.8 },
      nao_encontrado: ['dna.missao'],
    })
  );

  const localColors: ExtractedBrandColor[] = [
    { id: 'c1', hex: '#0F172A', rgb: [15, 23, 42], percentage: 52 },
    { id: 'c2', hex: '#F59E0B', rgb: [245, 158, 11], percentage: 28 },
    { id: 'c3', hex: '#F8FAFC', rgb: [248, 250, 252], percentage: 20 },
  ];

  const merged = mergeBrandDnaWithLocalColors(aiProfile, localColors);

  assert.equal(merged.cores.length, 3);
  // Exact local HEX prevailed over AI estimate #141B30 and kept AI role 'fundo'
  assert.equal(merged.cores[0].hex, '#0F172A');
  assert.deepEqual(merged.cores[0].rgb, [15, 23, 42]);
  assert.equal(merged.cores[0].papel, 'fundo');
  assert.equal(merged.cores[0].origem, 'imagem');

  // Exact local HEX prevailed over AI estimate #F09A10 and kept AI role 'destaque'
  assert.equal(merged.cores[1].hex, '#F59E0B');
  assert.equal(merged.cores[1].papel, 'destaque');

  // Remaining local color preserved automatically
  assert.equal(merged.cores[2].hex, '#F8FAFC');
  assert.equal(merged.cores[2].origem, 'imagem');
});
