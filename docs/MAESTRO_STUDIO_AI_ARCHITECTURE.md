# Arquitetura, Auditoria e Guia Técnico — Carrossel IA / Proposta Maestro Studio AI

> Documento técnico gerado a partir de evidências reais do repositório. Nenhum segredo, chave de API ou credencial real está incluído neste documento.

---

## 1. Visão Geral da Arquitetura

O sistema é uma aplicação web full-stack construída em **React 19 + TypeScript + Vite 8 + Tailwind CSS v4** no frontend e **Express 4 (Node.js + `tsx`)** no backend (`server.ts`), com **Firebase Authentication + Cloud Firestore (Enterprise)** para identidade e sincronização em nuvem, **IndexedDB / localStorage** como camada resiliente offline-first e **Google Gemini SDK (`@google/genai`)** exclusivamente no servidor.

```
Navegador (React SPA + IndexedDB)
   ├── Firebase Auth SDK (Google Popup + E-mail/Senha + Persistência Local)
   ├── Cloud Firestore SDK (Master Gate /users/{uid} -> projects & brandKits)
   └── apiFetch() com Authorization: Bearer <Firebase ID Token>
          │
          ▼  (Opcional em produção: Cloudflare Worker -> X-Backend-Edge-Token)
   Express Backend (server.ts)
   ├── Security Headers + Strict CORS + Edge Token Guard (timing-safe)
   ├── Cryptographic RS256 Firebase ID Token Verifier (zero IAM)
   ├── Centralized RBAC Authorization + Sliding-Window Rate Limiter + AI Usage Tracker
   └── Google Gemini API (@google/genai, GEMINI_API_KEY apenas no servidor)
```

---

## 2. Estrutura do Projeto

- `server.ts` — Servidor HTTP Express, middlewares de segurança, limites de payload por rota (`1 MB` padrão / `15 MB` apenas nas 7 rotas multimodais), 19 rotas `/api/*`, proxy Gemini e servidor Vite/static SPA.
- `server/routeManifest.ts` — Fonte única de verdade catalogando todas as 19 rotas `/api/*` (5 GET + 14 POST de IA, sendo 7 textuais e 7 multimodais), verificada automaticamente em teste.
- `server/brandDnaUrlFetcher.ts` — Leitor de URL pública para Brand DNA com validação de faixas privadas IPv4/IPv6 (incluindo IPv4-mapped hexadecimal, NAT64, 6to4 e Teredo), conexão HTTP/HTTPS fixada ao IP público já validado (prevenção de rebinding de DNS), respeito a `robots.txt` e teto de bytes em streaming.
- `server/firebaseTokenVerifier.ts` — Verificador criptográfico RS256 de Firebase ID Tokens (usando certificados X.509 oficiais do Google, sem exigir IAM) + middlewares `createAttachFirebaseIdentityMiddleware`, `requireAuthenticatedUser`, `requirePermission` e `createAiAccessPolicyMiddleware`.
- `server/securityMiddleware.ts` — Cabeçalhos de segurança HTTP, CORS estrito por lista de origens, validação timing-safe de `BACKEND_EDGE_TOKEN`, rate limiter em janela deslizante (por UID autenticado ou IP), limitador de concorrência em voo (`createConcurrencyLimiter`: teto por usuário/anônimo e global com liberação idempotente e HTTP `429`), confinamento de caminho (`safeResolveConfinementPath`) e tratamento global de erros JSON (`globalErrorHandler`).
- `server/usageTracker.ts` — Controle e monitoramento de consumo diário de IA por UID/IP com **orçamento ponderado por custo de endpoint e tamanho de entrada** (`ENDPOINT_COST_UNITS`, `getEndpointCostUnits`, `totalCostUnits`, `dailyCostUnitLimit`, `remainingCostUnits`), persistência atômica opcional em disco (`AI_USAGE_STATE_FILE`) e estorno automático (`refundCall`) em requisições rejeitadas com `400`/`413`.
- `server/securityAndAuth.test.ts` & `server/brandDnaUrlFetcher.test.ts` — Suíte de testes unitários e de integração HTTP reais (criptografia RS256, RBAC, edge token, rate limit, concorrência em voo, orçamento por unidades de custo, CORS, persistência de quota, paridade de rotas, confinamento de arquivos e validação de IP/redirecionamentos no leitor de URL).
- `src/utils/decisionLogic.ts` & `src/utils/editorialExcellence.ts` — Contrato canônico de avaliação (`EVALUATOR_CONTRACT_VERSION` e `EVALUATION_THRESHOLDS`: ≥ 85% geral e ≥ 80% por slide), distinguindo explicitamente a estimativa heurística local (`deterministic_heuristic_estimate`) da avaliação por rubricas de IA (`model_rubric_estimate`) e aplicando uma regra única para promessas numéricas (1 ideia por slide intermediário + CTA dedicado no último slide).
- **Sistema Editorial Adaptativo (Fases 1–10, 100% aditivo)**:
  - `src/utils/editorialInvariants.ts` & `src/utils/editorialFixtures.ts` — Invariantes universais de qualidade separados de critérios opcionais por gênero, detecção de contradições internas (ex.: 10 min vs 15 min) e estatísticas sem fonte, proteção de diff para slides já aprovados e 7 fixtures multi-gênero (incluindo amostra bíblica de 7 slides).
  - `src/utils/contextualProfileAndMemory.ts` — Perfil de contexto com suposições conservadoras declaradas e Memória da Marca versionada/editável (`carrossel-ia-brand-memory-v1`) usada apenas como contexto consultivo.
  - `src/utils/factualIntegrity.ts` — Registro de afirmações factuais (números, datas, comparações, superlativos, garantias, causalidade e citações) com status explícito e edição pelo usuário.
  - `src/utils/adaptiveOrchestrator.ts` — Orquestrador narrativo adaptativo que diagnostica o gênero da pauta, ativa somente os módulos necessários (de 8), jamais impõe framework comercial em temas devocionais/sensíveis e oferece 3 opções sem espremer slides quando a promessa numérica excede os slides intermediários.
  - `src/utils/visualExportQa.ts` — QA visual e de exportação (dimensões, proporção, área segura, risco de corte, contraste WCAG, escala tipográfica, títulos repetidos, acentos pt-BR e peso estimado), distinguindo verificações programáticas de itens que pedem revisão manual na prévia.
  - `src/utils/editorialLineAndLearning.ts` — Linha editorial (pilares, backlog/calendário/séries e reaproveitamento cross-channel preservando fontes) e registro cauteloso pós-publicação com métricas manuais e hipóteses revisáveis sem inferência causal automática.
  - `src/components/AdaptiveEditorialSystemPanel.tsx`, `src/components/UnderstandableAuditOverview.tsx`, `src/components/PublishQaAndLearningPanel.tsx` — Painéis recolhíveis, acessíveis por teclado e responsivos integrados nas etapas `1 · Briefing`, `5 · Auditoria` e `6 · Publicar`.
- `src/firebase.ts` — Inicialização do Firebase Web SDK conectando ao banco nomeado (`firestoreDatabaseId`), `testConnection()` de inicialização e `handleFirestoreError`.
- `src/contexts/FirebaseAuthContext.tsx` — Contexto de autenticação (`browserLocalPersistence`, `onIdTokenChanged`, Google Popup, cadastro/login por e-mail e senha, recuperação de senha, reenvio de verificação, renovação de token, logout e exclusão de conta LGPD).
- `src/utils/apiClient.ts` — Cliente HTTP centralizado (`apiFetch` e `safeParseResponseJson`) que anexa `Authorization: Bearer <token>` automaticamente e realiza 1 tentativa transparente de renovação em caso de `401`.
- `src/utils/firebaseStudioSync.ts` — Serialização defensiva sincronizada com `firebase-blueprint.json`, remoção de imagens base64 pesadas antes do envio ao Firestore, merge inteligente preservando fotos locais do IndexedDB e `purgeAllUserCloudData` (LGPD).
- `src/components/AccountAuthModal.tsx` — Modal completo de autenticação, perfil do usuário, validação de sessão no backend (`/api/auth/me`, `/api/usage/me`) e exclusão definitiva de conta (LGPD).
- `firestore.rules` & `firebase-blueprint.json` — Regras de segurança endurecidas (Eight Pillars) com validação individual dos elementos de `slides` (0..11) e `hashtags` (0..29), auditadas por `@firebase/eslint-plugin-security-rules` (`npm run lint:rules`) e verificação estática/serialização em `firestore.rules.test.ts`.

---

## 3. Fluxo de Autenticação e Autorização

### 3.1 Identidade (Firebase Authentication)
1. O provedor oficial adotado é **Firebase Authentication** com persistência local (`browserLocalPersistence`) e monitoramento contínuo por `onIdTokenChanged`.
2. Métodos implementados no frontend:
   - **Login com Google** (`signInWithPopup` — já provisionado e operacional).
   - **Cadastro por E-mail/Senha** (`createUserWithEmailAndPassword` + `updateProfile` + `sendEmailVerification`).
   - **Login por E-mail/Senha** (`signInWithEmailAndPassword`).
   - **Recuperação de Senha** (`sendPasswordResetEmail`).
   - **Renovação de Sessão / Token** (`reload` + `getIdToken(true)`).
   - **Exclusão de Conta (LGPD)** (`purgeAllUserCloudData` + `deleteUser`).
3. **Ação manual necessária no Firebase Console para E-mail/Senha**: o provisionamento automático do AI Studio ativa apenas o login Google por padrão. Para ativar cadastro/login por e-mail e senha, acesse:
   `Firebase Console → Authentication → Sign-in method → Adicionar novo provedor → E-mail/senha → Ativar`.

### 3.2 Verificação no Backend e Autorização Centralizada
1. Toda requisição `/api/*` passa por `createAttachFirebaseIdentityMiddleware`:
   - Se `Authorization: Bearer <token>` estiver presente, o servidor verifica criptograficamente a assinatura `RS256`, `kid`, `aud`, `iss`, `exp`, `iat`, `auth_time` e formato de `sub` (UID). Tokens expirados ou adulterados são rejeitados imediatamente com **HTTP 401**.
   - Nunca confia em UID arbitrário vindo do corpo ou de headers customizados.
2. Permissões (`StudioPermission`) derivadas no servidor:
   - `verified_creator` (`email_verified == true`): `ai:generate`, `account:read`, `account:manage`, `usage:read`, `package:download`.
   - `creator` (e-mail ainda não verificado): `ai:generate`, `account:read`, `usage:read`.
3. Política configurável para rotas de IA: defina `REQUIRE_AUTH_FOR_AI=true` nos secrets do servidor para exigir login obrigatório em todas as **14 rotas de IA** listadas em `server/routeManifest.ts` (em modo preview local, `false` preserva o teste imediato sem bloquear o usuário anônimo, mantendo rate limit mais restrito para anônimos).

---

## 4. Inventário Atualizado de Endpoints (19 Rotas `/api/*`)

Fonte única: `server/routeManifest.ts` (5 GET + 14 POST de IA).

| Endpoint | Método | Limite JSON | Classificação | Proteções Aplicadas |
|---|---|---|---|---|
| `/api/health` | `GET` | — | Público (liveness mínimo) | Security headers, sem flags internas nem segredos |
| `/api/fonts/google-catalog` | `GET` | — | Público (catálogo de fontes) | Security headers, CORS estrito |
| `/api/auth/me` | `GET` | — | Protegido (Auth + RBAC `account:read`) | Edge token (se ativo), RS256 Bearer, `requireAuthenticatedUser` |
| `/api/usage/me` | `GET` | — | Protegido (Auth + RBAC `usage:read`) | Edge token (se ativo), RS256 Bearer, `requireAuthenticatedUser` |
| `/api/download/app-package` | `GET` | — | Protegido por Rate Limit & Confinamento | Allowlist fixa (`build`/`source`), `safeResolveConfinementPath`, rate limit |
| `/api/copilot/suggest` | `POST` | `1 MB` | IA Texto (Política Auth + Rate Limit + Quota) | CORS, Edge token, RS256, `aiAccessPolicy`, rate limit, usage tracker |
| `/api/briefing/strategy-presets` | `POST` | `1 MB` | IA Texto | Idem |
| `/api/copilot/ask` | `POST` | `1 MB` | IA Texto | Idem |
| `/api/copilot/tts` | `POST` | `1 MB` | IA Áudio/TTS | Idem + cache limitado em memória |
| `/api/typography/suggest` | `POST` | `1 MB` | IA Texto | Idem |
| `/api/typography/suggest-body` | `POST` | `1 MB` | IA Texto | Idem |
| `/api/copy/generate` | `POST` | `1 MB` | IA Texto | Idem |
| `/api/carousel/generate` | `POST` | `15 MB` | IA Multimodal | Idem + geração e refinamento calibrado |
| `/api/carousel/evaluate` | `POST` | `15 MB` | IA Multimodal | Idem + Decisions API (Marketing 4.0) |
| `/api/carousel/optimize` | `POST` | `15 MB` | IA Multimodal | Idem + ciclos de refinamento e comparativo |
| `/api/carousel/polish-slide` | `POST` | `15 MB` | IA Multimodal | Idem + polimento cirúrgico de 1 slide |
| `/api/carousel/polish-slides-batch` | `POST` | `15 MB` | IA Multimodal | Idem + polimento em lote de slides `< 80%` |
| `/api/design/generate` | `POST` | `15 MB` | IA Multimodal | Idem + direção de arte e layout |
| `/api/brand-dna/analyze` | `POST` | `15 MB` | IA Multimodal | Idem + leitor de URL com IP fixado e análise de referências |

---

## 5. Modelo de Dados (Firestore) e Persistência Híbrida

- **`/users/{userId}` (`UserProfile`)**: Documento pai (Master Gate). Leitura (`get`) restrita ao dono, `list` bloqueado (anti-enumeração PII), criação/atualização exigem `email_verified == true`, exclusão permitida apenas ao próprio titular verificado (LGPD).
- **`/users/{userId}/projects/{projectId}` (`CarouselProject`)**: Projetos de carrossel com validação estrita de schema, `ownerId` imutável, validação elemento a elemento de todos os `slides` (índices `0..11`, bloqueando `customImageDataUrl` não nulo) e `hashtags` (`0..29`), além de teto de chaves em `designPlan` (≤ 30) e remoção automática de blobs base64 antes do envio ao Firestore.
- **`/users/{userId}/brandKits/{kitId}` (`BrandKit`)**: Kits de identidade visual sincronizados com validação estrita de cores, tipografia e teto de chaves em `defaultPlacement` (≤ 20).
- **Camada Local (`IndexedDB` / `localStorage`)**: Continua preservando fotos locais em alta resolução e garantindo funcionamento imediato mesmo sem login ou offline.

---

## 6. Integração com Cloudflare Worker (Prontidão sem Alterar Produção)

Não existem arquivos `wrangler.toml`, Cloudflare Workers ou banco D1 neste repositório; qualquer ambiente Cloudflare externo permanece **100% intacto**.
O backend Express foi preparado para operar atrás de um Cloudflare Worker seguindo o fluxo:

`USUÁRIO → FRONTEND → FIREBASE AUTH (ID TOKEN) → CLOUDFLARE WORKER (adiciona X-Backend-Edge-Token) → BACKEND EXPRESS → VERIFICAÇÃO EDGE + RS256 + RBAC → SERVIÇO`

- `BACKEND_EDGE_TOKEN` é validado em tempo constante (`crypto.timingSafeEqual`) exclusivamente no header `X-Backend-Edge-Token`, totalmente separado do token de identidade do usuário (`Authorization: Bearer`).
- `app.set('trust proxy', 1)` garante extração correta do IP real para rate limiting atrás do proxy Cloudflare.

---

## 7. Plano de Migração Reversível de Identidade: `Maestro Studio AI`

Conforme solicitado, nenhum identificador técnico, coleção Firestore, variável de ambiente ou nome de pacote foi renomeado abruptamente.

| Camada | Estado Atual | Ação Proposta na Migração | Impacto / Risco | Reversibilidade |
|---|---|---|---|---|
| Nome comercial na UI (`header`, telas de login, modal) | `Carrossel IA — Maestros da IA` | Atualizar textos visíveis para `Maestro Studio AI` após aprovação final | Baixo (visual) | Imediata |
| Título HTML e Metadados (`index.html`, `og:title`) | `Carrossel IA — Maestros da IA` | Sincronizar `<title>` e OpenGraph após aprovação | Baixo (SEO/share) | Imediata |
| Identificadores técnicos (`metadata.json`, `package.json`, `firebase-applet-config.json`, coleções `/users/{uid}/projects`) | Existentes e em uso | **Manter inalterados** para preservar compatibilidade total com dados e integrações | Alto se alterado | N/A (preservado) |
| Prefixo de IndexedDB / Backup JSON | `carrossel-ia-*` | Manter leitura compatível com prefixo legado + nova exportação opcional | Médio | Total |
| Domínio / Marca comercial | Não verificado | Realizar busca oficial INPI/registro de domínio antes de publicar | Externo | N/A |

---

## 8. Variáveis de Ambiente e Segredos

Configure apenas via painel **Settings → Secrets** ou secrets do provedor de hospedagem (nunca no código-fonte):
- `GEMINI_API_KEY` — Chave privada da API Google Gemini (exclusiva do backend).
- `APP_URL` — URL pública da aplicação (usada também na lista de origens CORS).
- `BACKEND_EDGE_TOKEN` — (Opcional) Segredo compartilhado entre Cloudflare Worker e Express.
- `ALLOWED_ORIGINS` — (Opcional) Origens HTTPS extras separadas por vírgula para CORS estrito.
- `REQUIRE_AUTH_FOR_AI` — (Opcional) `true` para exigir Firebase Auth em todas as 14 rotas de IA.
- `AI_DAILY_LIMIT_AUTHENTICATED` / `AI_DAILY_LIMIT_ANONYMOUS` — (Opcional) Limites diários de chamadas de IA por janela UTC.
- `AI_USAGE_STATE_FILE` — (Opcional) Caminho gravável de arquivo JSON para persistir contadores diários de quota entre reinicializações.

---

## 9. Instalação, Execução Local, Testes e Recuperação

```bash
# Instalar dependências
npm install

# Executar em desenvolvimento (Express + Vite middleware na porta 3000)
npm run dev

# Verificação de tipos e build de produção
npm run typecheck
npm run build

# Auditoria estática das regras Firestore (ESLint security-rules)
npm run lint:rules

# Suíte de testes unitários, integração HTTP local e verificação estática de regras/serialização
npm run test:unit
```

> **Nota de transparência sobre testes das regras Firestore:** `firestore.rules.test.ts` executa análise estática das cláusulas de `firestore.rules` combinada com validação dos serializadores de cliente (`firebaseStudioSync.ts`). Para validação dinâmica contra o motor real de regras em ambiente local, recomenda-se complementar em CI/local com a **Firebase Local Emulator Suite** (`@firebase/rules-unit-testing`).

### Procedimentos de Recuperação
- **Falha de interface**: `StudioErrorBoundary` exibe recuperação em 1 clique sem perder o rascunho salvo no IndexedDB.
- **Backup/Restauração**: Use **Projetos → Backup & Recuperação → Baixar/Restaurar Backup (.JSON)** para portabilidade total entre navegadores e dispositivos.
- **Regras Firestore**: Revalide com `npm run lint:rules` e reimplante após qualquer ajuste de schema.
