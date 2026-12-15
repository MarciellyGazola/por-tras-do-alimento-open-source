-- ============================================================================
-- POR TRÁS DO ALIMENTO — Migração 012: estado da fonte no `monitor`
-- (verificação diária)
-- Arquivo: supabase/migrations/012_verificacao_diaria_fontes.sql
-- Referência: docs/CONTRATO.md (v1.5 — §3 regra 9 e portão (c); §7
-- `monitor`) + docs/DECISOES-ONDA2.md §29 (Rodada 5, Q9 — ABERTA) +
-- docs/PLANO-ONDA3.md §5 (verificação diária determinística).
--
-- COMO APLICAR (não aplicada — o acesso ao painel é da Marci):
--   Supabase Dashboard → SQL Editor → New query → colar este arquivo → Run.
--   Aplicar DEPOIS da migração 004 (depende só da tabela public.monitor).
--
-- PARA QUE SERVEM AS COLUNAS:
--   - `ultima_tentativa`: quando o job diário tentou conferir a fonte
--     oficial pela última vez — mesmo que a tentativa tenha falhado.
--     Diferente de `verificada_em` (última conferência com resultado
--     registrado): uma tentativa que falha atualiza `ultima_tentativa`
--     sem tocar em `verificada_em`.
--   - `status_fonte`: o último estado da fonte registrado pelo job —
--     'em_dia' | 'atrasada' | 'sem_verificacao' | 'falha' |
--     'sem_fonte' | 'mudanca_pendente'. É um INSTANTÂNEO para exibição,
--     não a fonte de verdade do alerta de atraso: o alerta é calculado
--     do LOG `verificacoes` (max verificado_em), porque uma flag
--     armazenada desatualizada não pode esconder um job morto — ver
--     app/src/services/legislacaoLogic.ts (`alertaJobAtrasado`).
--     Linhas de antes desta migração nascem com o default
--     'sem_verificacao' (o job ainda não registrou nada para elas);
--     no app, `statusFonte` null (linha antiga sem a coluna) é tratado
--     da mesma forma — ver app/src/types/domain.ts.
--
-- O JOB NÃO RODA AINDA: as colunas existem para o job diário, mas o
-- job só é ativado depois da decisão Q9 (DECISOES-ONDA2.md §29 — onde
-- o job roda e com qual autenticação; decisão estrutural, da Marci).
-- Até lá, nada escreve nestas colunas: o job é só escrito e testado
-- com páginas fictícias, sem deploy.
--
-- REGRAS:
--   1. Idempotente: `add column if not exists` (sem DELETE, sem
--      mudança de RLS — as políticas de `monitor` continuam as da 004).
--   2. Nenhuma mudança de `status` (o estado jurídico da norma) passa
--      por aqui: o job DETECTA e registra; mudar o status exige
--      aprovação da RT (CONTRATO §3 regra 9). Estas colunas nunca
--      carregam decisão jurídica.
--   3. Sem INSERT: nenhum dado é semeado — as normas já existem em
--      `monitor` e o job preenche as colunas quando rodar.
-- ============================================================================

alter table public.monitor
  add column if not exists ultima_tentativa timestamptz;

alter table public.monitor
  add column if not exists status_fonte text default 'sem_verificacao'
    constraint monitor_status_fonte_check
    check (status_fonte in ('em_dia', 'atrasada', 'sem_verificacao', 'falha', 'sem_fonte', 'mudanca_pendente'));
