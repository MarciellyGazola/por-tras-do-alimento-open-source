-- ============================================================================
-- 059 — Assinatura/recusa/ausência da visita (ciência do estabelecimento)
-- ----------------------------------------------------------------------------
-- PREPARADA, NÃO APLICAR sem checkpoint (snapshot → teste → verificar
-- → produção). Não aplicada nesta onda (13/12/2026).
--
-- Escopo: coluna JSONB `public.visitas.assinatura` com o registro de
-- ciência do relatório de visita:
--   { situacao: 'assinada' | 'recusada' | 'ausente',
--     nome, cargo, em (YYYY-MM-DD), motivo, testemunha, registradoPor }
-- null = não registrado (nunca presumir assinatura). Recusa exige
-- nome + motivo e ausência exige motivo — validação no app
-- (nc5w2hAssinaturaLogic.validarAssinaturaVisita) e espelhada no
-- CHECK abaixo como última linha de defesa.
--
-- O plano 5W2H da NC NÃO precisa de migração: vive no JSONB
-- `visitas.ncs` (campo `plano5w2h` de cada NC), como o ciclo do
-- plano de ação da Onda 3.
--
-- Compatibilidade: o app só envia a coluna quando há registro;
-- visita sem assinatura salva normalmente antes desta migração.
-- Com registro e sem a coluna, o app falha com erro claro
-- (MIGRACAO_059_MSG) em vez de descartar a ciência/recusa.
--
-- GUARDA: add column if not exists + check constraint só se ausente
-- (do-block consultando pg_constraint). Idempotente: reaplicar é
-- no-op. Sem DELETE, sem alterar dados existentes, RLS inalterada
-- (políticas de `visitas` já cobrem a coluna nova).
-- Ordem: independente das anteriores (só depende de public.visitas).
-- ============================================================================

begin;

alter table public.visitas
  add column if not exists assinatura jsonb;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'visitas_assinatura_formato'
      and conrelid = 'public.visitas'::regclass
  ) then
    alter table public.visitas
      add constraint visitas_assinatura_formato check (
        assinatura is null
        or (
          jsonb_typeof(assinatura) = 'object'
          and assinatura ->> 'situacao' in ('assinada', 'recusada', 'ausente')
          and coalesce(assinatura ->> 'em', '') ~ '^\d{4}-\d{2}-\d{2}$'
          and (
            assinatura ->> 'situacao' <> 'assinada'
            or coalesce(btrim(assinatura ->> 'nome'), '') <> ''
          )
          and (
            assinatura ->> 'situacao' <> 'recusada'
            or (
              coalesce(btrim(assinatura ->> 'nome'), '') <> ''
              and coalesce(btrim(assinatura ->> 'motivo'), '') <> ''
            )
          )
          and (
            assinatura ->> 'situacao' <> 'ausente'
            or coalesce(btrim(assinatura ->> 'motivo'), '') <> ''
          )
        )
      );
  end if;
end
$$;

comment on column public.visitas.assinatura is
  'Registro de ciência do estabelecimento: {situacao: assinada|recusada|ausente, nome, cargo, em, motivo, testemunha, registradoPor}. null = não registrado.';

commit;
