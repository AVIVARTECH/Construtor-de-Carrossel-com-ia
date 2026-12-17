# Guia de Configuração — Firebase Authentication (Google e E-mail/Senha)

**Projeto Firebase atual:** `augmented-imagery-nv0ns`  
**Auth Domain:** `augmented-imagery-nv0ns.firebaseapp.com`  
**Banco Firestore:** `ai-studio-carrosseliamaest-c62d057e-8ec8-48ca-a633-3fe6a1b3d642`

Este guia documenta a configuração manual obrigatória no Firebase Console para que os fluxos de **Google** e **E-mail/Senha** funcionem sem erros em desenvolvimento, prévia do Google AI Studio e produção.

---

## 1. Habilitar Login com E-mail e Senha (Resolve `auth/operation-not-allowed`)

1. Abra diretamente a tela de provedores do projeto **`augmented-imagery-nv0ns`** no Firebase Console:
   - Link direto: `https://console.firebase.google.com/project/augmented-imagery-nv0ns/authentication/providers`
2. Caso seja o primeiro acesso ao Authentication, clique em **Get started (Primeiros passos)**.
3. Na aba **Sign-in method (Método de login)**, clique em **Email/Password (E-mail/senha)** (ou em **Add new provider / Adicionar novo provedor**).
4. Ative a primeira opção (**Email/Password — Ativar**).
   - *Opcional:* Deixe *Email link (passwordless sign-in)* desativado, pois a aplicação utiliza cadastro/login com e-mail e senha + verificação de e-mail.
5. Clique em **Save (Salvar)**.

---

## 2. Verificar e Habilitar Login com Google

1. Ainda em `https://console.firebase.google.com/project/augmented-imagery-nv0ns/authentication/providers`, clique em **Google**.
2. Confirme que a chave **Enable (Ativar)** está ligada.
3. Defina o **Project support email (E-mail de suporte do projeto)** com um e-mail administrativo válido (`anastaciolobatopro@gmail.com`).
4. Confira o nome público do projeto exibido na tela de consentimento (ex.: *Carrossel AI Studio Pro*).
5. Clique em **Save (Salvar)**.

---

## 3. Configurar Domínios Autorizados (Resolve `auth/unauthorized-domain`)

1. Abra diretamente as configurações de autenticação do projeto **`augmented-imagery-nv0ns`**:
   - Link direto: `https://console.firebase.google.com/project/augmented-imagery-nv0ns/authentication/settings`
2. Clique em **Authorized domains (Domínios autorizados)** e confirme que todos os domínios abaixo estão listados (adicione os que faltarem clicando em **Add domain**):
   - `augmented-imagery-nv0ns.firebaseapp.com`
   - `ais-dev-rbadjrli33o54fodw224c7-287070935420.us-west2.run.app` *(ambiente Dev AI Studio)*
   - `ais-pre-rbadjrli33o54fodw224c7-287070935420.us-west2.run.app` *(ambiente Prévia/Compartilhamento AI Studio)*
   - `localhost` *(desenvolvimento local)*
   - Seu domínio definitivo de produção (ex.: `app.seudominio.com.br`), quando publicado.

> **Observação sobre `signInWithRedirect`:** O aplicativo usa `signInWithPopup` como método principal (mais confiável dentro de prévia/iframe) e oferece `signInWithRedirect` como contingência explícita quando o navegador bloqueia pop-ups. Para usar `signInWithRedirect` em produção com navegadores que restringem cookies de terceiros, siga as [boas práticas oficiais do Firebase para signInWithRedirect](https://firebase.google.com/docs/auth/web/redirect-best-practices) e certifique-se de que a URL de origem esteja nos Domínios Autorizados e nas origens/URIs de redirecionamento OAuth do projeto no Google Cloud Console (`/__/auth/handler`).

---

## 4. Conferir Modelos de E-mail (Verificação e Redefinição de Senha)

1. Em **Authentication → Templates (Modelos)**:
   - **Email address verification (Verificação de endereço de e-mail):** personalize o nome do remetente e idioma para Português (Brasil), preservando o link `%LINK%`.
   - **Password reset (Redefinição de senha):** revise o texto e o domínio de ação.
2. Em **Authentication → Settings → User actions**:
   - Recomenda-se manter **Email enumeration protection (Proteção contra enumeração de e-mail)** ativada. O aplicativo também protege contra enumeração no fluxo de recuperação de senha mesmo quando essa opção estiver desligada.

---

## 5. Checklist de Segurança e Regras do Firestore

- **Não relaxe `firestore.rules`:** todas as gravações e exclusões no Firestore exigem `request.auth != null`, `request.auth.uid == userId` e `request.auth.token.email_verified == true`.
- **Sem senhas no Firestore:** as senhas são gerenciadas exclusivamente pelo Firebase Authentication; o banco armazena apenas `uid`, `displayName`, `photoUrl` e projetos/kits do próprio usuário.
- **Revisão antes de publicar amplamente:** revise `firestore.rules` e as restrições da chave web no Google Cloud Console (restrição por HTTP referrers) antes de abrir o aplicativo ao público em geral.

---

## 6. Diagnóstico Rápido de Erros Comuns

| Código de Erro | Causa Provável | Ação Corretiva |
|---|---|---|
| `auth/operation-not-allowed` | Provedor E-mail/Senha (ou Google) desativado no Firebase Console. | Ativar em **Authentication → Sign-in method**. |
| `auth/unauthorized-domain` | Hostname atual não consta na lista de domínios permitidos. | Adicionar o domínio exibido no modal em **Authentication → Settings → Authorized domains**. |
| `auth/popup-blocked` | Navegador ou extensão bloqueou a janela pop-up do Google. | Permitir pop-ups ou clicar no botão **Entrar com Google via redirecionamento** exibido no modal. |
| `auth/account-exists-with-different-credential` | O e-mail já existe com outro provedor (ex.: senha vs. Google). | Entrar com o método original; não há vinculação automática silenciosa por segurança. |
| `auth/requires-recent-login` | Sessão antiga ao tentar excluir a conta permanentemente. | Sair, entrar novamente e repetir a exclusão LGPD. |
