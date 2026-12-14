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

- `server.ts` — Servidor HTTP Express, middlewares de segurança, 16 rotas `/api/*`, proxy Gemini e servidor Vite/static SPA.
- `server/firebaseTokenVerifier.ts` — Verificador criptográfico RS256 de Firebase ID Tokens (usando certificados X.509 oficiais do Google, sem exigir IAM) + middlewares `createAttachFirebaseIdentityMiddleware`, `requireAuthenticatedUser`, `requirePermission` e `createAiAccessPolicyMiddleware`.
- `server/securityMiddleware.ts` — Cabeçalhos de segurança HTTP, CORS estrito por lista de origens, validação timing-safe de `BACKEND_EDGE_TOKEN`, rate limiter em janela deslizante (por UID autenticado ou IP), confinamento de caminho (`safeResolveConfinementPath`) e tratamento global de erros JSON (`globalErrorHandler`).
- `server/usageTracker.ts` — Controle e monitoramento de consumo diário de IA por UID/IP com limite de memória.
- `server/securityAndAuth.test.ts` — Suíte de testes unitários e de integração HTTP reais (criptografia RS256, RBAC, edge token, rate limit, CORS, confinamento de arquivos e JSON malformado).
- `src/firebase.ts` — Inicialização do Firebase Web SDK conectando ao banco nomeado (`firestoreDatabaseId`), `testConnection()` de inicialização e `handleFirestoreError`.
- `src/contexts/FirebaseAuthContext.tsx` — Contexto de autenticação (`browserLocalPersistence`, `onIdTokenChanged`, Google Popup, cadastro/login por e-mail e senha, recuperação de senha, reenvio de verificação, renovação de token, logout e exclusão de conta LGPD).
- `src/utils/apiClient.ts` — Cliente HTTP centralizado (`apiFetch` e `safeParseResponseJson`) que anexa `Authorization: Bearer <token>` automaticamente e realiza 1 tentativa transparente de renovação em caso de `401`.
- `src/utils/firebaseStudioSync.ts` — Serialização defensiva sincronizada com `firebase-blueprint.json`, remoção de imagens base64 pesadas antes do envio ao Firestore, merge inteligente preservando fotos locais do IndexedDB e `purgeAllUserCloudData` (LGPD).
- `src/components/AccountAuthModal.tsx` — Modal completo de autenticação, perfil do usuário, validação de sessão no backend (`/api/auth/me`, `/api/usage/me`) e exclusão definitiva de conta (LGPD).
- `firestore.rules` & `firebase-blueprint.json` — Regras de segurança endurecidas (Eight Pillars) validadas por `@firebase/eslint-plugin-security-rules` e `firestore.rules.test.ts`.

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
3. Política configurável para rotas de IA: defina `REQUIRE_AUTH_FOR_AI=true` nos secrets do servidor para exigir login obrigatório em todas as 11 rotas de IA (em modo preview local, `false` preserva o teste imediato sem bloquear o usuário anônimo, mantendo rate limit mais restrito para anônimos).

---

## 4. Inventário Atualizado de Endpoints (`/api/*`)

| Endpoint | Método | Classificação | Proteções Aplicadas |
|---|---|---|---|
| `/api/health` | `GET` | Público (health probe) | Security headers, sem exposição de segredos |
| `/api/fonts/google-catalog` | `GET` | Público (catálogo de fontes) | Security headers, CORS estrito |
| `/api/auth/me` | `GET` | Protegido (Auth + RBAC `account:read`) | Edge token (se ativo), RS256 Bearer, `requireAuthenticatedUser` |
| `/api/usage/me` | `GET` | Protegido (Auth + RBAC `usage:read`) | Edge token (se ativo), RS256 Bearer, `requireAuthenticatedUser` |
| `/api/download/app-package` | `GET` | Protegido por Rate Limit & Confinamento | Allowlist fixa (`build`/`source`), `safeResolveConfinementPath`, rate limit |
| `/api/copilot/suggest` | `POST` | IA (Política Auth + Rate Limit + Quota) | CORS, Edge token, RS256, `aiAccessPolicy`, rate limit, usage tracker |
| `/api/briefing/strategy-presets` | `POST` | IA (Política Auth + Rate Limit + Quota) | Idem |
| `/api/copilot/ask` | `POST` | IA (Política Auth + Rate Limit + Quota) | Idem |
| `/api/copilot/tts` | `POST` | IA (Política Auth + Rate Limit + Quota) | Idem |
| `/api/carousel/generate` | `POST` | IA (Política Auth + Rate Limit + Quota) | Idem |
| `/api/typography/suggest` | `POST` | IA (Política Auth + Rate Limit + Quota) | Idem |
| `/api/typography/suggest-body` | `POST` | IA (Política Auth + Rate Limit + Quota) | Idem |
| `/api/carousel/evaluate` | `POST` | IA (Política Auth + Rate Limit + Quota) | Idem |
| `/api/carousel/optimize` | `POST` | IA (Política Auth + Rate Limit + Quota) | Idem |
| `/api/copy/generate` | `POST` | IA (Política Auth + Rate Limit + Quota) | Idem |
| `/api/design/generate` | `POST` | IA (Política Auth + Rate Limit + Quota) | Idem |

---

## 5. Modelo de Dados (Firestore) e Persistência Híbrida

- **`/users/{userId}` (`UserProfile`)**: Documento pai (Master Gate). Leitura (`get`) restrita ao dono, `list` bloqueado (anti-enumeração PII), criação/atualização exigem `email_verified == true`, exclusão permitida apenas ao próprio titular verificado (LGPD).
- **`/users/{userId}/projects/{projectId}` (`CarouselProject`)**: Projetos de carrossel com validação estrita de schema, `ownerId` imutável, arrays limitados (`slides` 2..12, `hashtags` ≤ 30) e remoção automática de blobs base64 antes do envio ao Firestore.
- **`/users/{userId}/brandKits/{kitId}` (`BrandKit`)**: Kits de identidade visual sincronizados com validação estrita de cores e tipografia.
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
- `REQUIRE_AUTH_FOR_AI` — (Opcional) `true` para exigir Firebase Auth em todas as rotas de IA.

---

## 9. Instalação, Execução Local, Testes e Recuperação

```bash
# Instalar dependências
npm install

# Executar em desenvolvimento (Express + Vite middleware na porta 3000)
npm run dev

# Verificação de tipos e build de produção
npm run lint
npm run build

# Auditoria das regras Firestore
npx eslint firestore.rules

# Suíte completa de testes unitários e de integração
npx tsx --test firestore.rules.test.ts server/securityAndAuth.test.ts src/utils/*.test.ts
```

### Procedimentos de Recuperação
- **Falha de interface**: `StudioErrorBoundary` exibe recuperação em 1 clique sem perder o rascunho salvo no IndexedDB.
- **Backup/Restauração**: Use **Projetos → Backup & Recuperação → Baixar/Restaurar Backup (.JSON)** para portabilidade total entre navegadores e dispositivos.
- **Regras Firestore**: Revalide com `npx eslint firestore.rules` e reimplante após qualquer ajuste de schema.
