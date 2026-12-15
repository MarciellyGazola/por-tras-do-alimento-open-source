-- ============================================================================
-- Migração 042 — Vigilância legislativa (§81): vigência futura + escopo
-- da norma no monitor.
--
-- Mandato da Marci (11/12/2026): norma nova com data de vigência futura
-- gera aviso antecipado e rota de adequação por cliente. Para isso o
-- monitor precisa guardar, registrados pela RT após conferir a fonte
-- oficial: data de início de vigência, escopo (segmentos/jurisdições)
-- e resumo da mudança. Escopo vazio = incerto (quarentena normativa),
-- nunca afetado afirmado.
--
-- Idempotente (ADD COLUMN IF NOT EXISTS), sem DELETE, sem alterar
-- status de norma nenhuma. Aplicar DEPOIS da 041, na ordem do
-- checkpoint (snapshot → migração → verificar). NÃO aplicada nesta onda.
-- ============================================================================

alter table public.monitor
  add column if not exists vigencia_inicio date,
  add column if not exists escopo_segmentos text,
  add column if not exists escopo_jurisdicoes text,
  add column if not exists resumo_mudanca text;

comment on column public.monitor.vigencia_inicio is
  '§81: data de início de vigência registrada pela RT após conferir a fonte oficial; null = sem data registrada (nunca inventar).';
comment on column public.monitor.escopo_segmentos is
  '§81: segmentos alcançados, texto com termos separados por vírgula; vazio = escopo incerto.';
comment on column public.monitor.escopo_jurisdicoes is
  '§81: jurisdições/inspeções alcançadas (SIM/SIE/SIF/município), texto; vazio = incerto.';
comment on column public.monitor.resumo_mudanca is
  '§81: resumo da mudança registrado pela RT a partir da fonte oficial; nunca gerado automaticamente.';
