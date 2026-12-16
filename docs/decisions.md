# Registro de Decisões Arquiteturais (ADRs) — Evolução em 16 Ondas

## ADR-001 — Evolução 100% Aditiva e Preservação de Schemas
- **Decisão**: Manter intactos `metadata.json`, `firestore.rules`, `firebase-blueprint.json`, `CarouselBriefing`, `IndexedDB` (`carrossel-ia-*`) e a identidade visual do estúdio. Todas as novas capacidades das 16 ondas entram em módulos dedicados, chaves versionadas isoladas em `localStorage` e painéis recolhíveis/acessíveis.
- **Motivo**: Garantir reversibilidade imediata em ambiente sem `.git` local e evitar qualquer migração destrutiva de dados reais.

## ADR-002 — Separação entre Lógica Determinística e Modelos de IA
- **Decisão**: Limites, contagens, permissões de workspace, idempotência, detecção de conflitos, validação de licenças, formatação `Intl`, sanitização de prompt injection, métricas operacionais e orçamentos de custo são executados em código TypeScript determinístico coberto por testes unitários, sem chamadas à API Gemini nos testes.
- **Motivo**: Reprodutibilidade, segurança previsível e custo zero em CI/verificação local.

## ADR-003 — Portões Independentes em Vez de Nota Única Artificial
- **Decisão**: O Laboratório de Qualidade (Onda 6) avalia portões separados (Editorial, Factual, Visual/Exportação, Acessibilidade, Operacional) e reserva campos explícitos para revisão humana, nunca colapsando tudo em uma nota única opaca.

## ADR-004 — Isolamento Multi-Workspace Local + Bloqueio Explícito de Sync Multi-Usuário em Nuvem
- **Decisão**: A Onda 7 implementa workspaces isolados, papéis RBAC (`owner`, `editor`, `reviewer`, `viewer`), comentários, aprovações e trilha de auditoria no modelo local testado. A replicação multi-usuário em tempo real no Firestore é documentada como pendente de autorização explícita de alteração de `firestore.rules` e deploy remoto (regra 10).

## ADR-005 — Conectores de Canais Sem Credenciais Externas Não Confirmadas
- **Decisão**: A Onda 12 implementa formato canônico versionado (`CanonicalEditorialPackageV1`) e adaptadores desacoplados prontos para exportação e confirmação explícita, sem inventar tokens OAuth ou publicar automaticamente em redes sociais.
