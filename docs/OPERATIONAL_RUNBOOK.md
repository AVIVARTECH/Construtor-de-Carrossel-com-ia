# Runbook Operacional, Rollback e Recuperação — Carrossel IA

> Guia técnico operacional para a Onda 15 (Confiabilidade Operacional e Entrega Contínua).
> Nenhum segredo real está incluído neste documento.

## 1. Execução Local e Build Reproduzível

```bash
# 1. Instalar dependências
npm install

# 2. Executar em modo desenvolvimento (Express + Vite na porta 3000)
npm run dev

# 3. Verificações obrigatórias antes de qualquer liberação
npm run lint:rules      # ESLint security-rules em firestore.rules
npm run typecheck       # tsc --noEmit
npm run test:unit       # Suíte completa unitária, integração HTTP e adversarial
npm run build           # Build de produção Vite (dist/)
```

## 2. Feature Flags e Liberação Gradual (Rollback Instantâneo)

Configuráveis via variáveis de ambiente (`Settings → Secrets` ou ambiente do servidor), sem recompilação:

| Variável | Padrão | Efeito ao definir `false` |
|---|---|---|
| `FF_ADAPTIVE_EDITORIAL` | `true` | Desativa camada adaptativa mantendo fluxo legado |
| `FF_QUALITY_LAB` | `true` | Desativa execução de benchmarks do laboratório |
| `FF_WORKSPACE_COLLAB` | `true` | Restringe colaboração ao modo espaço único |
| `FF_PROMPT_INJECTION_FRAMING` | `true` | (Recomendado manter sempre `true`) |
| `FF_STRICT_AI_COST_BUDGET` | `true` | (Recomendado manter sempre `true`) |
| `REQUIRE_AUTH_FOR_AI` | `false` | Defina `true` em produção para exigir Firebase Auth nas 14 rotas de IA |

## 3. Monitoramento, Alertas e Privacidade de Logs

- `server/operationalReliability.ts` (`OperationalMetricsTracker`) registra em memória a janela recente (até 500 requisições) de latência (p50/p95), taxa de erro `5xx` e taxa de saturação `429`.
- Alertas são calculados apenas quando há amostra mínima (`>= 10` requisições) e disparam para taxa `5xx >= 5%` ou `429 >= 20%`.
- Todos os logs estruturados passam por `sanitizeLogValue` / `createRedactedLogEntry`, removendo endereços de e-mail, tokens `Bearer`, chaves de API e payloads `data:image/...;base64,...`.

## 4. Procedimento de Rollback e Recuperação

1. **Rollback de código / versão no AI Studio**:
   - Abra **Version History** no AI Studio e restaure o snapshot anterior estável (o projeto não utiliza `.git` local nesta sessão).
2. **Rollback instantâneo de comportamento sem deploy**:
   - Ajuste as flags `FF_*` ou limites `AI_DAILY_LIMIT_*` nas variáveis de ambiente e reinicie o servidor.
3. **Recuperação de dados do usuário**:
   - Projetos locais vivem em `IndexedDB` (`carrossel-ia-*`) como fonte primária de verdade.
   - Em **Projetos → Backup & Recuperação** ou no **Hub de Governança → Exportar Pacote Completo de Portabilidade (.JSON)**, o usuário gera e restaura envelopes verificados por checksum (`verifyAndRestoreBackupEnvelope`).
   - Em conflito concorrente entre local e nuvem, `detectAndResolveSyncConflict` preserva ambas as cópias sem sobrescrita silenciosa.
4. **Recuperação após saturação de IA (`429`)**:
   - O limitador de concorrência (`createConcurrencyLimiter`) libera vagas automaticamente nos eventos `finish`/`close`.
   - Erros de validação `400`/`413` estornam automaticamente a cota via `refundCall`.
