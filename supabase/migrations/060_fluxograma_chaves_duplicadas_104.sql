-- ============================================================================
-- 060 — §104 blindagem: placeholder com chaves duplicadas no fluxograma-mãe
-- ----------------------------------------------------------------------------
-- PREPARADA, NÃO APLICAR sem checkpoint (snapshot → teste → verificar
-- → produção). Não aplicada nesta onda; o parent aplica.
--
-- Achado 13/12/2026: o corpo do modelo 'fluxograma-producao' (034/040)
-- traz "{{{{nome}}}}" (escape de geração). O gerador .docx agora
-- normaliza chaves duplicadas antes de resolver, mas a fonte deve
-- ficar correta: sem a normalização, o documento saía com
-- "{{NomeDoCliente}}" literal.
--
-- GUARDA: replace de string exata, só onde o trecho duplicado existe;
-- corpo editado pela RT é preservado no restante. Idempotente:
-- reaplicar é no-op. Sem DELETE, sem schema novo, sem tabela nova.
-- Nenhuma vigência de norma é afirmada nesta migração.
-- Ordem: independente de 052–059.
-- ============================================================================

begin;

update public.modelos
set corpo = replace(corpo, '{{{{nome}}}}', '{{nome}}')
where position('{{{{nome}}}}' in coalesce(corpo, '')) > 0;

-- Verificação (rodar depois, fora da transação se preferir):
-- select id from public.modelos where corpo like '%{{{{%' escape '\';
-- Esperado: 0 linhas.

commit;
