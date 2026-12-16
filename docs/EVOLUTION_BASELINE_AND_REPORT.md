# Baseline & Relatório de Evolução — Carrossel IA (Sistema Editorial Adaptativo)

> Registro factual da baseline (Fase 0) e da evolução incremental Fases 0–12 no projeto web aberto no Google AI Studio. Nenhum segredo foi exposto; nenhum deploy, Publish ou alteração em dados remotos/Firebase foi executado.

---

## 1. Fase 0 — Baseline Confirmada no Projeto Aberto

- **Aplicação**: `Carrossel IA — Maestros da IA` (`metadata.json` preservado)
- **Plataforma e Stack**: Web full-stack — React 19 + TypeScript + Vite 8 + Tailwind CSS v4 (`src/`) + Express 4 / Node.js v22.24.0 (`server.ts`, `server/*.ts`) + Firebase Auth/Firestore (preservado intacto, sem alterações remotas) + IndexedDB/localStorage offline-first + `@google/genai` exclusivamente no backend.
- **Fluxos Mapeados**:
  - `1 · Briefing` (`activeStep === 'briefing'` em `src/App.tsx`): briefing, presets estratégicos, Tour Guiado (`BriefingGuidedTour.tsx`), Mentor IA por voz (`VoiceCopilotPanel.tsx`), Brand DNA (`BrandDnaPanel.tsx`).
  - `2 · Copy` (`CopyCopilotPanel.tsx`): roteiro slide a slide.
  - `3 · Arte` (`DesignCopilotPanel.tsx`, `TypographyStudioPanel.tsx`, `BrandDnaPanel.tsx`): direção visual, tipografia e identidade da marca.
  - `4 · Slides` (`SlideStudioWorkspace.tsx`, `CanvasSlideRenderer.tsx`, `FullscreenCarouselPresenter.tsx`): edição ao vivo de cada slide (com botão Editar preservado), posicionamento, fotos locais e apresentação.
  - `5 · Auditoria` (`CarouselDecisionAuditPanel.tsx`, `AuditBeforeAfterPanel.tsx`, `AuditExportShareBar.tsx`): raio-x determinístico + rubricas calibradas + polimento cirúrgico com rollback.
  - `6 · Publicar` (`SocialShareExportPanel.tsx`): exportação PNG/JPG/WebP/PDF/ZIP/HTML/MD/TXT e compartilhamento local.
  - Persistência & Backup (`ProjectsAndBackupModal.tsx`, `src/utils/projectStorageLogic.ts`, `src/utils/firebaseStudioSync.ts`).
- **Rotas de Backend**: 19 rotas `/api/*` catalogadas em `server/routeManifest.ts` (5 GET + 14 POST de IA, sendo 7 textuais com limite `1 MB` e 7 multimodais com limite `15 MB`).
- **Ponto de Recuperação**:
  - O diretório de trabalho não possui `.git` local; a reversibilidade é garantida pelo histórico de versões do AI Studio, arquitetura 100% aditiva (novos módulos e chaves isoladas em `localStorage` sem alterar schemas legados ou coleções do Firestore) e snapshots locais de desfazer/refazer no app.
- **Ferramentas Realmente Disponíveis Nesta Sessão**:
  - Edição de código no workspace, execução local de Node v22.24.0 / npm 10.9.9, `npm run test:unit` (`tsx --test`), `npm run lint:rules` (`eslint firestore.rules`), `compile_applet` (`vite build`) e `lint_applet` (`tsc --noEmit`).
  - **Limitações Explícitas da Sessão**: sem navegador headless/Playwright, sem visão/OCR automatizado sobre screenshots reais da prévia e sem Firebase Local Emulator Suite em execução. Nenhuma chamada paga/real à API Gemini é disparada durante os testes automatizados (uso exclusivo de fixtures e mocks determinísticos).
- **Linha de Base de Testes (Pré-Evolução)**:
  - `npm run lint:rules`: 0 erros.
  - `npm run test:unit`: 112/112 testes passando (0 falhas).
  - `tsc --noEmit` + `vite build`: sucesso.

---

## 2. Entregas Concluídas por Fase (Fases 0–12)

Todas as entregas foram implementadas de forma **100% aditiva e não destrutiva**, preservando integralmente o layout, identidade visual, as 6 etapas (`Briefing`, `Copy`, `Arte`, `Slides`, `Auditoria`, `Publicar`), o botão Editar de cada slide, o DNA da Marca, o Tour Guiado, o Mentor IA por voz, os formatos de exportação e todos os schemas legados de `IndexedDB` / `localStorage` / Firestore.

- **Fase 0 — Baseline e Ponto de Recuperação**: Mapeamento dos fluxos, das 19 rotas `/api/*`, das ferramentas reais disponíveis na sessão e registro da linha de base (`112/112` testes passando, `lint:rules` 0 erros, build/typecheck limpos).
- **Fase 1 — Invariantes Universais, Critérios Opcionais e Fixtures Multi-Gênero**:
  - `src/utils/editorialInvariants.ts`: separa invariantes universais (coerência entre promessa/slides/legenda, detecção de contradições internas como `10 minutos` vs `15 minutos`, sinalização de estatísticas/garantias sem fonte sem rotular como falsas, integridade estrutural) de critérios opcionais por gênero.
  - `src/utils/editorialFixtures.ts` & `src/utils/editorialInvariants.test.ts`: suíte de regressão com 7 gêneros distintos (`reflexao_devocional`, `tutorial`, `historia_pessoal`, `estudo_de_caso`, `comparacao`, `campanha`, `conteudo_sensivel`), incluindo a amostra bíblica de 7 slides (`BIBLICAL_READING_7_SLIDE_FIXTURE`).
- **Fase 2 — Perfil de Contexto e Memória da Marca Versionada**:
  - `src/utils/contextualProfileAndMemory.ts` & `src/utils/contextualProfileAndMemory.test.ts`: infere sensibilidade e atualidade do tema, declara suposições conservadoras automaticamente, faz apenas perguntas materiais e armazena memória editorial versionada e editável (`carrossel-ia-brand-memory-v1`) com origem explícita, usada somente como contexto consultivo.
- **Fase 3 — Integridade Factual e Registro de Afirmações**:
  - `src/utils/factualIntegrity.ts` & `src/utils/factualIntegrity.test.ts`: extrai números/estatísticas, datas, comparações, superlativos, garantias, causalidade e citações nos slides e legenda, classificando cada item (`sustentada`, `fornecida_pelo_usuario`, `opiniao`, `hipotese`, `pendente`, `contraditoria`) e permitindo edição manual pelo usuário.
- **Fase 4 — Orquestrador Narrativo Adaptativo**:
  - `src/utils/adaptiveOrchestrator.ts` & `src/utils/adaptiveOrchestrator.test.ts`: diagnostica o gênero da pauta antes de propor estrutura, seleciona apenas os módulos necessários (de 8), nunca força Marketing 4.0 ou CTA comercial em temas devocionais/sensíveis e oferece 3 opções sem espremer slides quando a promessa numérica excede os slides intermediários.
- **Fase 5 — Proteção de Slides Aprovados em Edições**:
  - `buildProtectedSlideEditDiffs` em `src/utils/editorialInvariants.ts`: compara diffs slide a slide para proteger slides já aprovados contra alterações não solicitadas durante otimizações.
- **Fase 6 — QA Visual e de Exportação**:
  - `src/utils/visualExportQa.ts` & `src/utils/visualExportQa.test.ts`: inspeciona programaticamente dimensões, proporção, área segura por rede, risco de estouro/corte de texto, contraste WCAG, escala de fonte, títulos duplicados, integridade de acentos pt-BR e peso estimado — mantendo os originais locais em alta resolução intactos e distinguindo explicitamente verificações `programatico` de itens `revisao_manual_recomendada`.
- **Fase 7 — Experiência Compreensível de Auditoria**:
  - `src/components/UnderstandableAuditOverview.tsx` (integrado no topo de `CarouselDecisionAuditPanel.tsx`): exibe na 1ª tela o status editorial, bloqueadores, top 3 causas-raiz para correção, méritos preservados, separação clara entre erro de serviço e falha editorial (com botão de tentativa segura), além de painéis expansíveis de Invariantes/Critérios Opcionais e Registro Interativo de Afirmações.
- **Fases 8 e 9 — Linha Editorial e Aprendizado Cauteloso Pós-Publicação**:
  - `src/utils/editorialLineAndLearning.ts` & `src/utils/editorialLineAndLearning.test.ts`: pilares editoriais, backlog/calendário/séries (`planejamento → publicado`) e reaproveitamento cross-channel preservando fontes (`carrossel-ia-editorial-line-v1`); registro manual pós-publicação com origem, período, comparação por objetivo, hipótese revisável e aviso explícito de não-causalidade (`carrossel-ia-publication-learning-v1`), sem sobrescrever automaticamente a Memória da Marca.
  - `src/components/AdaptiveEditorialSystemPanel.tsx` (integrado em `1 · Briefing`) e `src/components/PublishQaAndLearningPanel.tsx` (integrado em `6 · Publicar`).
- **Fase 10 — Proteções de Concorrência e Orçamento por Custo no Backend**:
  - `server/securityMiddleware.ts`: `createConcurrencyLimiter` (máximo 3 requisições simultâneas por usuário autenticado, 2 por anônimo, 20 globais em voo, liberação idempotente em `finish`/`close`, resposta `429 CONCURRENCY_LIMIT_EXCEEDED`).
  - `server/usageTracker.ts`: `ENDPOINT_COST_UNITS` e `getEndpointCostUnits(endpoint, estimatedInputChars)` para orçamento diário ponderado por custo (`totalCostUnits`, `dailyCostUnitLimit`, `remainingCostUnits`) com persistência atômica e estorno em rejeições `400`/`413`.
  - `server.ts` & `server/securityAndAuth.test.ts`: aplicados em todas as 14 rotas de IA (`AI_ENDPOINT_PATHS`) e validados com testes unitários e de integração HTTP locais.
- **Fase 11 — Acessibilidade, Responsividade e Documentação**:
  - Os 3 novos painéis incluem navegação por teclado (`role="tablist"`, `role="tab"`, `aria-selected`, `aria-expanded`, `role="alert"`, `aria-label`, `focus-visible:outline-2 focus-visible:outline-amber-400`, `motion-reduce:transition-none`) e grids responsivos.
  - `docs/MAESTRO_STUDIO_AI_ARCHITECTURE.md` sincronizado com os novos módulos e proteções de backend.

---

## 3. Comparação Baseline × Candidata (Fase 12)

| Dimensão | Baseline (Fase 0) | Candidata (Após Fases 1–12) | Regressões / Quebras |
|---|---|---|---|
| **Testes automatizados (`npm run test:unit`)** | 112 passando / 0 falhas | **126 passando / 0 falhas** (+14 testes, 0 chamadas reais à API Gemini) | Nenhuma |
| **Auditoria de regras Firestore (`npm run lint:rules`)** | 0 erros | **0 erros** (regras preservadas, sem deploy remoto) | Nenhuma |
| **Verificação de tipos (`tsc --noEmit`)** | Sucesso (0 erros) | **Sucesso (0 erros)** | Nenhuma |
| **Build de produção (`vite build`)** | Sucesso | **Sucesso** | Nenhuma |
| **Avaliação editorial** | Pontuação unificada por rubricas + heurística | Invariantes universais separados de critérios opcionais + detecção de contradições + registro interativo de afirmações + 7 fixtures multi-gênero | Contrato legado 100% preservado |
| **Planejamento & Contexto** | Briefing + presets estratégicos | + Perfil de contexto com suposições declaradas, Orquestrador adaptativo (seleciona só módulos necessários), Memória da Marca versionada/editável e Linha Editorial | Schemas legados 100% preservados |
| **Publicação & Pós-Publicação** | Exportação PNG/JPEG/WebP/PDF/ZIP/HTML/MD/TXT | + QA Visual/Exportação ao vivo (distinguindo checks programáticos de revisão manual) + Registro cauteloso de métricas manuais sem inferência causal | Exportações originais preservadas |
| **Proteções do Backend (14 rotas IA)** | RS256 Auth + RBAC + Edge Token + Rate Limit + Quota diária por chamadas | + Limitador de concorrência em voo (por usuário/anônimo e global) + Orçamento ponderado por unidades de custo e tamanho de entrada | Paridade de 19 rotas mantida |

---

## 4. Evidências Reais Observadas na Validação Final

- `npm run lint:rules` → **exit code 0** (0 erros em `firestore.rules`).
- `npm run test:unit` → **exit code 0** (`tests: 126`, `suites: 1`, `pass: 126`, `fail: 0`, `cancelled: 0`, `skipped: 0`, duração ~5,0 s; 100% determinístico com mocks/fixtures, zero chamadas externas à API Gemini).
- `tsc --noEmit` (`lint_applet`) → **exit code 0** (0 erros de tipagem).
- `vite build` (`compile_applet`) → **Build succeeded** (bundle de produção gerado sem erros).

---

## 5. Limitações Declaradas com Transparência

1. **Sem histórico Git local**: o workspace não possui diretório `.git`; o ponto de recuperação depende do histórico de versões do AI Studio e da isolação aditiva das novas chaves de `localStorage`.
2. **Sem inspeção visual automatizada em navegador real**: não há navegador headless (Playwright/Puppeteer) nem ferramenta de visão/OCR acoplada à prévia ao vivo nesta sessão; checagens de renderização real de fontes Google, recorte sobre fotos locais e leitura mobile permanecem explicitamente sinalizadas como `revisao_manual_recomendada` no QA Visual.
3. **Sem Firebase Local Emulator Suite nesta sessão**: `firestore.rules` foi validado por análise estática (`npm run lint:rules` + `firestore.rules.test.ts`), sem execução contra emulador local e sem alteração/deploy no projeto Firebase remoto.
4. **Sem Publish, Deploy ou ações externas**: conforme instrução expressa, nenhuma ação de Publish, Cloud Run, Play Store, publicação social ou alteração em contas/serviços externos foi executada.

