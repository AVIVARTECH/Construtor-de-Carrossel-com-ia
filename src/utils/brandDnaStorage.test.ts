import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSavedBrandDnaRecord,
  deleteSavedBrandDna,
  mergeImportedBrandDnas,
  parseBrandDnaImportJson,
  serializeBrandDnaExport,
  upsertSavedBrandDna,
} from './brandDnaStorage.ts';
import type { BrandDnaProfile } from './brandDnaSchema.ts';

const SAMPLE_DNA: BrandDnaProfile = {
  marca: {
    nome: 'Atelier Sol',
    segmento: 'Arquitetura Minimalista',
    publico_alvo: 'Clientes residenciais',
  },
  cores: [
    { hex: '#0F172A', rgb: [15, 23, 42], papel: 'fundo', origem: 'imagem' },
    { hex: '#F8FAFC', rgb: [248, 250, 252], papel: 'texto', origem: 'imagem' },
    { hex: '#F59E0B', rgb: [245, 158, 11], papel: 'destaque', origem: 'imagem' },
  ],
  tipografia: { titulo: 'Playfair Display', corpo: 'Inter', estimado: false },
  estilo_visual: {
    descricao: 'Minimalismo editorial',
    tom: 'Elegante',
    layout: 'Galeria limpa',
    uso_de_imagens: 'Fotografia natural',
  },
  dna: {
    valores: ['Clareza', 'Atemporalidade'],
    missao: 'Projetar espaços serenos',
    objetivo: 'Autoridade',
    metas: ['Gerar consultas'],
    tom_de_voz: 'Consultivo e sereno',
  },
  confianca: { geral: 0.92 },
  nao_encontrado: [],
};

test('create, upsert, and delete SavedBrandDnaRecord preserve palette and metadata accurately', () => {
  const rec1 = createSavedBrandDnaRecord(SAMPLE_DNA, { sourceUrl: 'https://ateliersol.com.br' });
  assert.equal(rec1.name, 'Atelier Sol');
  assert.equal(rec1.palette.name, 'Marca: Atelier Sol');
  assert.equal(rec1.palette.bg, '#0F172A');
  assert.equal(rec1.palette.accent, '#F59E0B');

  let list = upsertSavedBrandDna([], rec1);
  assert.equal(list.length, 1);

  const updated = createSavedBrandDnaRecord(
    { ...SAMPLE_DNA, marca: { ...SAMPLE_DNA.marca, nome: 'Atelier Sol Studio' } },
    { existingId: rec1.id, createdAt: rec1.createdAt }
  );
  list = upsertSavedBrandDna(list, updated);
  assert.equal(list.length, 1);
  assert.equal(list[0].name, 'Atelier Sol Studio');
  assert.equal(list[0].palette.name, 'Marca: Atelier Sol Studio');

  list = deleteSavedBrandDna(list, rec1.id);
  assert.equal(list.length, 0);
});

test('serializeBrandDnaExport and parseBrandDnaImportJson round-trip bundles and reject malformed JSON', () => {
  const rec = createSavedBrandDnaRecord(SAMPLE_DNA);
  const jsonText = serializeBrandDnaExport([rec]);
  const parsed = parseBrandDnaImportJson(jsonText);

  assert.equal(parsed.error, null);
  assert.equal(parsed.brands.length, 1);
  assert.equal(parsed.brands[0].name, 'Atelier Sol');
  assert.equal(parsed.brands[0].palette.bg, '#0F172A');

  // Also supports importing a bare BrandDnaProfile JSON directly
  const bareParsed = parseBrandDnaImportJson(JSON.stringify(SAMPLE_DNA));
  assert.equal(bareParsed.error, null);
  assert.equal(bareParsed.brands.length, 1);
  assert.equal(bareParsed.brands[0].name, 'Atelier Sol');

  // Rejects broken JSON and empty JSON cleanly
  assert.ok(parseBrandDnaImportJson('{invalid').error !== null);
  assert.ok(parseBrandDnaImportJson('{}').error !== null);
});

test('mergeImportedBrandDnas merges by name/id without duplicating existing brands', () => {
  const rec1 = createSavedBrandDnaRecord(SAMPLE_DNA);
  const rec2 = createSavedBrandDnaRecord({
    ...SAMPLE_DNA,
    marca: { ...SAMPLE_DNA.marca, nome: 'Studio Norte' },
  });

  const { merged, importedCount } = mergeImportedBrandDnas([rec1], [rec1, rec2]);
  assert.equal(importedCount, 2);
  assert.equal(merged.length, 2);
  assert.ok(merged.some((b) => b.name === 'Atelier Sol'));
  assert.ok(merged.some((b) => b.name === 'Studio Norte'));
});
