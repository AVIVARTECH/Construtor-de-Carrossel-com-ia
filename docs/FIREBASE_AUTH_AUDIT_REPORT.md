# Relatório Técnico de Auditoria e Evolução — Autenticação Google e E-mail

**Aplicação:** Carrossel AI Studio Pro (`augmented-imagery-nv0ns`)  
**Data da auditoria e implementação:** 16/12/2026  
**Abordagem:** Evolução incremental e não destrutiva sobre a base existente de Firebase Authentication, Firestore e backend Express.

---

## 1. Diagnóstico Inicial

A aplicação já contava com uma base funcional parcial de autenticação em Firebase (`src/firebase.ts`, `src/contexts/FirebaseAuthContext.tsx`, `src/components/AccountAuthModal.tsx`), sincronização protegida no Firestore (`src/utils/firebaseStudioSync.ts`, `firestore.rules`) e verificação criptográfica de Firebase ID Tokens (RS256) no backend (`server/firebaseTokenVerifier.ts`, `server.ts`).

Entretanto, a auditoria linha a linha identificou sete pontos concretos de fragilidade e lacunas operacionais:

1. **Causa raiz de `auth/operation-not-allowed`:** O código inicializa corretamente o projeto `augmented-imagery-nv0ns` e passa a instância `auth` válida às APIs do Firebase Auth. O erro ocorre porque o provisionamento automático habilita apenas o provedor **Google**, deixando o provedor **E-mail/senha** desativado no Firebase Console até ativação manual. Além disso, a mensagem anterior no cliente assumia sempre E-mail/senha mesmo se o erro ocorresse em uma tentativa Google, e o modal não oferecia ação direta de contingência.
2. **Condição de corrida na inicialização de persistência e ausência de `getRedirectResult`:** `setPersistence(auth, browserLocalPersistence)` era disparado com `void` em paralelo a `onIdTokenChanged`, sem aguardar conclusão, sem cadeia de fallback (`local` → `session` → `memory`) para ambientes restritos (iframes/navegação privada) e sem processar `getRedirectResult(auth)` no retorno de login por redirecionamento.
3. **Flicker de estado não autenticado ao recarregar:** O cabeçalho (`src/App.tsx`) e o modal (`AccountAuthModal.tsx`) exibiam `"Entrar / Conta"` ou o formulário de login enquanto `authReady` ainda era `false`.
4. **Falso sucesso no envio de e-mail de verificação:** Em `signUpWithEmail`, erros em `sendEmailVerification` eram silenciados com `.catch(() => {})` e a interface exibia a mensagem positiva afirmando que o link havia sido enviado.
5. **Re-renderização falha após `reload()` e `updateProfile()`:** O SDK do Firebase muta a mesma referência do objeto `auth.currentUser` em memória. Chamar `setUser(auth.currentUser)` podia ser ignorado pelo `Object.is` do React, deixando `emailVerified` ou `displayName` desatualizados até um reload manual da página.
6. **Possível enumeração no reset de senha e bloqueio em exclusão de conta sem perfil prévio:**
   - `sendPasswordReset` exibia erro em `auth/user-not-found`, revelando se um e-mail estava cadastrado.
   - `purgeAllUserCloudData` consultava subcoleções (`projects` e `brandKits`) antes de checar se `/users/{uid}` existia, podendo falhar na regra de Master Gate (`hasParentUser(userId)`) para contas verificadas que nunca sincronizaram projetos na nuvem.
7. **Contingência de login Google e concorrência:** Faltavam `signInWithRedirect` como fallback explícito em casos de `auth/popup-blocked` / ambiente sem suporte a pop-up, mapeamento de `auth/unauthorized-domain`, `auth/account-exists-with-different-credential` e `auth/credential-already-in-use`, e trava contra cliques simultâneos (`inFlightAuthRef`).

---

## 2. Arquivos Examinados

- `firebase-applet-config.json`
- `firebase-blueprint.json`
- `src/firebase.ts`
- `src/contexts/FirebaseAuthContext.tsx`
- `src/components/AccountAuthModal.tsx`
- `src/main.tsx`
- `src/App.tsx` (integração de `useFirebaseAuth`, `authReady`, `cloudSyncState` e cabeçalho)
- `src/utils/apiClient.ts`
- `src/utils/firebaseStudioSync.ts`
- `firestore.rules`
- `firestore.rules.test.ts`
- `server/firebaseTokenVerifier.ts`
- `server/securityMiddleware.ts`
- `server/securityAndAuth.test.ts`
- `server.ts`
- `package.json`

---

## 3. Arquivos Criados e Modificados

| Arquivo | Tipo | Resumo das Alterações |
|---|---|---|
| `src/utils/firebaseAuthLogic.ts` | Criado | Módulo puro e testável com validação/normalização de entrada, mapeamento detalhado de erros Firebase (`MappedAuthError`), cadeia de fallback de persistência, bootstrap ordenado (`setPersistence` → `getRedirectResult` → `onIdTokenChanged`), trava de concorrência `createAuthOperationGuard`, gerador seguro de links do Firebase Console (`buildFirebaseConsoleAuthUrls`), resolvedor de token aguardando `authStateReady()` (`resolveAuthBearerToken`) e orquestradores de cadastro, login, reset neutro, Google popup/redirect, reenvio de verificação, renovação de sessão e exclusão de conta. |
| `src/utils/firebaseAuthLogic.test.ts` | Criado | Suíte de 18 testes automatizados cobrindo cadastro, login, reset de senha, Google popup/redirect, concorrência (`AuthOperationGuard`), persistência, recuperação de sessão, refresh de token, `authStateReady()`, validação segura de URLs do Console e exclusão segura de conta. |
| `src/utils/apiClient.ts` | Modificado | Passa a aguardar `auth.authStateReady()` antes de ler `auth.currentUser.getIdToken()`, eliminando corridas em chamadas `/api/*` disparadas logo após recarregamento da página. |
| `src/firebase.ts` | Modificado | Adicionados escopos explícitos `email` e `profile` no `GoogleAuthProvider` (preservando `prompt: 'select_account'`) e exportados `firebaseProjectId` e `firebaseAuthDomain` somente leitura. |
| `src/contexts/FirebaseAuthContext.tsx` | Modificado | Persistência ordenada com fallback antes de `authReady`, processamento de `getRedirectResult`, fallback explícito `signInWithGoogleRedirect`, trava de concorrência `createAuthOperationGuard`, contador `sessionRevision` para garantir atualização imediata de `emailVerified`/`displayName`, e separação entre `authNotice`, `authWarning` e `authError`/`authErrorMeta`. |
| `src/components/AccountAuthModal.tsx` | Modificado | Preservação do tema escuro com melhorias de acessibilidade (`aria-labelledby`, `aria-describedby`, `aria-invalid`, foco inicial, alternador de senha visível), banner dedicado de aviso (`authWarning`), CTA explícito de redirecionamento Google em `auth/popup-blocked`, orientação clara com atalho para Google e link direto validado para o Firebase Console em `auth/operation-not-allowed`, domínio atual copiável + link direto para `Authorized domains` em `auth/unauthorized-domain`, e limpeza do snapshot de sessão do backend ao trocar ou encerrar conta. |
| `src/components/ProjectsAndBackupModal.tsx` | Modificado | Respeito explícito a `emailVerified` antes de exibir o botão *Sincronizar* (direcionando contas pendentes para *Verificar E-mail*), atalho *E-mail / Conta* ao lado do login Google e botão de contingência por redirecionamento quando pop-ups são bloqueados. |
| `src/utils/firebaseStudioSync.ts` | Modificado | `purgeAllUserCloudData` passa a verificar a existência do documento pai `/users/{uid}` antes de consultar subcoleções, respeitando o Master Gate das regras do Firestore durante exclusões LGPD. |
| `src/App.tsx` | Modificado | Estado neutro `"Sessão..."` no botão do cabeçalho enquanto `!authReady`, bloqueio defensivo em `handleSyncNowToCloud` para contas com e-mail não verificado e conexão dos fluxos de conta/redirecionamento no modal de projetos. |
| `firestore.rules.test.ts` | Modificado | Adicionada asserção garantindo que nenhum campo de senha (`password`, `passwordHash`) ou `idToken` exista nos schemas ou nas regras do Firestore. |
| `server/securityAndAuth.test.ts` | Modificado | Adicionado teste HTTP de integração para `requireAuthenticatedUser({ requireEmailVerified: true })` validando bloqueio `403 EMAIL_VERIFICATION_REQUIRED` para contas não verificadas e aprovação `200` para contas verificadas. |
| `docs/FIREBASE_AUTH_AUDIT_REPORT.md` | Criado | Este relatório técnico completo. |
| `docs/FIREBASE_AUTH_SETUP_GUIDE.md` | Criado | Guia passo a passo para configuração e manutenção do Firebase Console. |

---

## 4. Configurações Externas Necessárias (Ação Manual no Firebase Console)

> **Importante:** Nenhuma alteração remota foi feita no Firebase Console por esta sessão. Os passos abaixo precisam ser confirmados manualmente pelo proprietário do projeto `augmented-imagery-nv0ns`:

1. **Ativar provedor E-mail/Senha (resolve `auth/operation-not-allowed`):**
   - Acesse **Firebase Console → Projeto `augmented-imagery-nv0ns` → Authentication → Sign-in method**.
   - Clique em **E-mail/senha (Email/Password)**, ative a primeira chave (**Ativar**) e salve.
2. **Confirmar provedor Google:**
   - Em **Authentication → Sign-in method → Google**, confirme que está **Ativado** e possui **E-mail de suporte do projeto** preenchido.
3. **Confirmar Domínios Autorizados (Authorized domains):**
   - Em **Authentication → Settings → Authorized domains**, verifique a presença de:
     - `augmented-imagery-nv0ns.firebaseapp.com`
     - `ais-dev-rbadjrli33o54fodw224c7-287070935420.us-west2.run.app`
     - `ais-pre-rbadjrli33o54fodw224c7-287070935420.us-west2.run.app`
     - `localhost` (para testes locais)
     - Domínio de produção definitivo (quando publicado).

Consulte o passo a passo completo em [`docs/FIREBASE_AUTH_SETUP_GUIDE.md`](./FIREBASE_AUTH_SETUP_GUIDE.md).

---

## 5. Testes Executados e Resultados Observados

Todos os comandos abaixo foram executados diretamente neste workspace após as alterações finais:

| Verificação | Comando Executado | Resultado Observado |
|---|---|---|
| Validação de regras Firestore | `npm run lint:rules` (`eslint firestore.rules`) | **Passou** (0 erros, código de saída 0) |
| Suíte focada de Auth e Segurança | `npx tsx --test src/utils/firebaseAuthLogic.test.ts firestore.rules.test.ts server/securityAndAuth.test.ts` | **27 / 27 passaram** (0 falhas) |
| Suíte unitária completa do app | `npm run test:unit` | **163 / 163 passaram** (0 falhas) |
| Checagem estática TypeScript | `tsc --noEmit` (`lint_applet`) | **Passou** (0 erros) |
| Build de produção Vite | `vite build` (`compile_applet`) | **Build concluída com sucesso** |
| Auditoria de dependências (somente leitura) | `bun audit` | 1 aviso transitivo em `@google/genai > ws@8.22.2` (pré-existente; `package.json` não alterado nesta tarefa) |

---

## 6. Pendências Externas e Riscos Residuais

- **Ativação do provedor E-mail/Senha no Firebase Console:** Permanece como ação manual obrigatória para remover `auth/operation-not-allowed` em ambiente real.
- **Redirecionamento Google em iframes restritos:** Em navegadores com bloqueio estrito de cookies de terceiros, `signInWithRedirect` pode exigir domínio customizado/proxy conforme as boas práticas oficiais do Firebase; por isso `signInWithPopup` permanece como caminho primário e o redirecionamento é oferecido como contingência explícita.
- **Reautenticação recente para exclusão de conta:** O Firebase Auth exige login recente para `deleteUser`; quando `auth/requires-recent-login` ocorre, a interface orienta o usuário a sair e entrar novamente antes de repetir a exclusão.
- **Dependência transitiva `ws@8.22.2` (via `@google/genai`):** Identificada pelo `bun audit`; recomenda-se acompanhar atualização futura do pacote `@google/genai` quando compatível.
- **Validação E2E em navegador real com conta ativa:** Os testes automatizados validaram todos os fluxos de lógica, persistência, regras e backend HTTP em memória; após habilitar E-mail/senha no Console, execute o roteiro da seção 7 em navegador real.

---

## 7. Procedimentos de Validação em Prévia e Produção

1. **Google (Popup):** Clicar em *Entrar / Conta → Continuar com Google*, selecionar conta e confirmar que o cabeçalho muda para o nome do usuário, a sincronização Firestore passa para *Ativa e atualizada* e o botão *Verificar Agora* em *Validação no Backend* retorna `Token verificado pelo servidor: SIM (verified_creator)`.
2. **Google (Contingência Redirect):** Bloquear pop-ups no navegador, tentar *Continuar com Google*, confirmar o aparecimento do botão *Entrar com Google via redirecionamento* e validar o retorno de sessão após redirecionamento.
3. **Cadastro por E-mail/Senha:** Criar conta nova na aba *Criar Conta*, verificar que a conta aparece como *Verificação pendente*, clicar no link recebido por e-mail e pressionar *Renovar Sessão* — confirmar mudança imediata para *E-mail verificado* e início automático da sincronização no Firestore.
4. **Recuperação de Senha:** Informar e-mail existente e inexistente na aba *Recuperar* e confirmar que ambos retornam a mesma mensagem neutra sem revelar cadastro.
5. **Persistência após Refresh (F5):** Recarregar a página autenticado e confirmar ausência de flash prolongado de tela deslogada e recuperação imediata do usuário.
6. **Isolamento e Exclusão LGPD:** Testar acesso com duas contas distintas (verificando isolamento de projetos/kits) e validar exclusão definitiva de conta de teste digitando `EXCLUIR`.
