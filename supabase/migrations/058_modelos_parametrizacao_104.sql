-- ============================================================================
-- 058 — §104 restante: parametrização RT/CRMV + validade/jurisdição
-- ----------------------------------------------------------------------------
-- PREPARADA, NÃO APLICAR sem checkpoint (snapshot → teste → verificar
-- → produção). Não aplicada nesta onda. Gerada por
-- scripts/carga-base-conhecimento/parametrizar-104.py (fonte única das
-- trocas; extracao.json já reflete o estado desejado dos 23 da 025).
--
-- Escopo: 23 modelos da migração 025 (20 POPs pop03–pop22 + 3 manuais),
-- 27 modelos da v17 (import-bloco-2..4, auditados 13/12/2026: todos com
-- categoria/pasta; 5 com RT hardcoded; 0 citando CP 1.362; 27/27 sem
-- nota de validade; 25/27 sem jurisdição) e 16 PACs Balbinotti (só
-- assinatura — corrige "Maricelly" e usa placeholder; nota/jurisdição
-- não entram em documento vigente do cliente sem revisão da RT).
-- A migração 025 aplicada NÃO é editada.
--
-- GUARDA: troca é replace de string exata (corpo editado pela RT é
-- preservado; só o trecho hardcoded vira placeholder que o gerador
-- resolve via dadosRt). Bloco jurisdição/validade só entra onde falta
-- (guardas por ausência), preservando o prefixo NOTA §104 da 054.
-- Idempotente: reaplicar é no-op. Sem DELETE, sem schema novo.
-- CP 1.362/2025 é consulta pública — proposta, não norma vigente;
-- nenhuma vigência nova é afirmada nesta migração.
-- Ordem: depois de 054/055 se já aplicadas (independente de 052/053/056/057).
-- ============================================================================

begin;

-- 1) Parametrização RT/CRMV/telefone/cidade nos modelos (025 + v17).
update public.modelos
set corpo = replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(corpo, 'Marcielly Borba Gazola · CRMV-RS: 25629 · Frederico Westphalen – RS', '{{responsavel_tecnico}} · {{crmv}} · {{cidade_rt}}'), 'Maricelly Borba GazolaMédica Veterinária — CRMV/RS 25629', '{{responsavel_tecnico}} — Médica Veterinária — {{crmv}}'), 'MARICELLY BORBA GAZOLA — CRMV-RS 25629', '{{responsavel_tecnico}} — {{crmv}}'), 'Marcielly Borba Gazola — CRMV-RS: 25629', '{{responsavel_tecnico}} — {{crmv}}'), 'Marcielly Borba Gazola – CRMV-RS: 25629', '{{responsavel_tecnico}} – {{crmv}}'), 'Marcielly Borba Gazola (CRMV-RS: 25629)', '{{responsavel_tecnico}} ({{crmv}})'), 'Marcielly Borba GazolaCRMV-RS: 25629', '{{responsavel_tecnico}} — {{crmv}}'), 'Marcielly B. Gazola / CRMV-RS 25629', '{{responsavel_tecnico}} / {{crmv}}'), 'Marcielly B. Gazola CRMV-RS 25629', '{{responsavel_tecnico}} {{crmv}}'), 'Responsabilidade direta da Marcielly', 'Responsabilidade direta da RT ({{responsavel_tecnico}})'), 'CRMV da RT | 25629 – RS', 'CRMV da RT | {{crmv}}'), '(55) 99676-3416 · Frederico Westphalen – RS', '{{telefone_rt}} · {{cidade_rt}}'), 'Município: Frederico Westphalen – RS', 'Município: {{cidade}}'), 'Município / UF | Frederico Westphalen – RS', 'Município / UF | {{cidade}}'), 'Frederico Westphalen – RS, _____ de', '{{cidade_rt}}, _____ de'), 'VISA Municipal de Frederico Westphalen', 'VISA Municipal de {{cidade}}'), 'Vigilância Sanitária Municipal de Frederico Westphalen', 'Vigilância Sanitária Municipal de {{cidade}}'), 'Marcielly Borba Gazola', '{{responsavel_tecnico}}'), 'Maricelly Borba Gazola', '{{responsavel_tecnico}}'), 'CRMV-RS: 25629', '{{crmv}}'), 'CRMV-RS 25.629', '{{crmv}}'), 'CRMV-RS 25629', '{{crmv}}'), 'CRMV/RS 25629', '{{crmv}}'), '(55) 99676-3416', '{{telefone_rt}}')
where id in ('pop03', 'pop04', 'pop05', 'pop06', 'pop07', 'pop08', 'pop09', 'pop10', 'pop11', 'pop12', 'pop13', 'pop14', 'pop15', 'pop16', 'pop17', 'pop18', 'pop19', 'pop20', 'pop21', 'pop22', 'manual-bpf-industria', 'manual-bpf-servicos', 'manual-bpf-balbinotti', '5w2h', 'acao-corretiva', 'controle-temperatura', 'ficha-tecnica-fc', 'manual', 'nao-conformidade', 'plano-limpeza', 'pop01', 'pop02', 'programa-auditoria', 'rastreabilidade-lote', 'recebimento-fornecedor', 'relatorio', 'residuos-perdas', 'rotulagem-checklist', 'saude-manipuladores', 'treinamento-presenca', 'validade-fifo', 'visita-digital', 'analise-critica', 'briefing-onboarding', 'contrato-servicos', 'cronograma-implantacao', 'politica-qualidade', 'proposta', 'termo-aceite-entrega', 'termo-confidencialidade')
  and (position('Marcielly Borba Gazola · CRMV-RS: 25629 · Frederico Westphalen – RS' in coalesce(corpo, '')) > 0 or position('Maricelly Borba GazolaMédica Veterinária — CRMV/RS 25629' in coalesce(corpo, '')) > 0 or position('MARICELLY BORBA GAZOLA — CRMV-RS 25629' in coalesce(corpo, '')) > 0 or position('Marcielly Borba Gazola — CRMV-RS: 25629' in coalesce(corpo, '')) > 0 or position('Marcielly Borba Gazola – CRMV-RS: 25629' in coalesce(corpo, '')) > 0 or position('Marcielly Borba Gazola (CRMV-RS: 25629)' in coalesce(corpo, '')) > 0 or position('Marcielly Borba GazolaCRMV-RS: 25629' in coalesce(corpo, '')) > 0 or position('Marcielly B. Gazola / CRMV-RS 25629' in coalesce(corpo, '')) > 0 or position('Marcielly B. Gazola CRMV-RS 25629' in coalesce(corpo, '')) > 0 or position('Responsabilidade direta da Marcielly' in coalesce(corpo, '')) > 0 or position('CRMV da RT | 25629 – RS' in coalesce(corpo, '')) > 0 or position('(55) 99676-3416 · Frederico Westphalen – RS' in coalesce(corpo, '')) > 0 or position('Município: Frederico Westphalen – RS' in coalesce(corpo, '')) > 0 or position('Município / UF | Frederico Westphalen – RS' in coalesce(corpo, '')) > 0 or position('Frederico Westphalen – RS, _____ de' in coalesce(corpo, '')) > 0 or position('VISA Municipal de Frederico Westphalen' in coalesce(corpo, '')) > 0 or position('Vigilância Sanitária Municipal de Frederico Westphalen' in coalesce(corpo, '')) > 0 or position('Marcielly Borba Gazola' in coalesce(corpo, '')) > 0 or position('Maricelly Borba Gazola' in coalesce(corpo, '')) > 0 or position('CRMV-RS: 25629' in coalesce(corpo, '')) > 0 or position('CRMV-RS 25.629' in coalesce(corpo, '')) > 0 or position('CRMV-RS 25629' in coalesce(corpo, '')) > 0 or position('CRMV/RS 25629' in coalesce(corpo, '')) > 0 or position('(55) 99676-3416' in coalesce(corpo, '')) > 0);

-- 2) Assinatura dos PACs (placeholder resolve na geração do .docx).
update public.pacs
set corpo = replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(corpo, 'Marcielly Borba Gazola · CRMV-RS: 25629 · Frederico Westphalen – RS', '{{responsavel_tecnico}} · {{crmv}} · {{cidade_rt}}'), 'Maricelly Borba GazolaMédica Veterinária — CRMV/RS 25629', '{{responsavel_tecnico}} — Médica Veterinária — {{crmv}}'), 'MARICELLY BORBA GAZOLA — CRMV-RS 25629', '{{responsavel_tecnico}} — {{crmv}}'), 'Marcielly Borba Gazola — CRMV-RS: 25629', '{{responsavel_tecnico}} — {{crmv}}'), 'Marcielly Borba Gazola – CRMV-RS: 25629', '{{responsavel_tecnico}} – {{crmv}}'), 'Marcielly Borba Gazola (CRMV-RS: 25629)', '{{responsavel_tecnico}} ({{crmv}})'), 'Marcielly Borba GazolaCRMV-RS: 25629', '{{responsavel_tecnico}} — {{crmv}}'), 'Marcielly B. Gazola / CRMV-RS 25629', '{{responsavel_tecnico}} / {{crmv}}'), 'Marcielly B. Gazola CRMV-RS 25629', '{{responsavel_tecnico}} {{crmv}}'), 'Responsabilidade direta da Marcielly', 'Responsabilidade direta da RT ({{responsavel_tecnico}})'), 'CRMV da RT | 25629 – RS', 'CRMV da RT | {{crmv}}'), '(55) 99676-3416 · Frederico Westphalen – RS', '{{telefone_rt}} · {{cidade_rt}}'), 'Município: Frederico Westphalen – RS', 'Município: {{cidade}}'), 'Município / UF | Frederico Westphalen – RS', 'Município / UF | {{cidade}}'), 'Frederico Westphalen – RS, _____ de', '{{cidade_rt}}, _____ de'), 'VISA Municipal de Frederico Westphalen', 'VISA Municipal de {{cidade}}'), 'Vigilância Sanitária Municipal de Frederico Westphalen', 'Vigilância Sanitária Municipal de {{cidade}}'), 'Marcielly Borba Gazola', '{{responsavel_tecnico}}'), 'Maricelly Borba Gazola', '{{responsavel_tecnico}}'), 'CRMV-RS: 25629', '{{crmv}}'), 'CRMV-RS 25.629', '{{crmv}}'), 'CRMV-RS 25629', '{{crmv}}'), 'CRMV/RS 25629', '{{crmv}}'), '(55) 99676-3416', '{{telefone_rt}}')
where id in ('pac-balbinotti-01', 'pac-balbinotti-02', 'pac-balbinotti-03', 'pac-balbinotti-04', 'pac-balbinotti-05', 'pac-balbinotti-06', 'pac-balbinotti-07', 'pac-balbinotti-08', 'pac-balbinotti-09', 'pac-balbinotti-10', 'pac-balbinotti-11', 'pac-balbinotti-12', 'pac-balbinotti-13', 'pac-balbinotti-14', 'pac-balbinotti-15', 'pac-balbinotti-16')
  and (position('Marcielly Borba Gazola · CRMV-RS: 25629 · Frederico Westphalen – RS' in coalesce(corpo, '')) > 0 or position('Maricelly Borba GazolaMédica Veterinária — CRMV/RS 25629' in coalesce(corpo, '')) > 0 or position('MARICELLY BORBA GAZOLA — CRMV-RS 25629' in coalesce(corpo, '')) > 0 or position('Marcielly Borba Gazola — CRMV-RS: 25629' in coalesce(corpo, '')) > 0 or position('Marcielly Borba Gazola – CRMV-RS: 25629' in coalesce(corpo, '')) > 0 or position('Marcielly Borba Gazola (CRMV-RS: 25629)' in coalesce(corpo, '')) > 0 or position('Marcielly Borba GazolaCRMV-RS: 25629' in coalesce(corpo, '')) > 0 or position('Marcielly B. Gazola / CRMV-RS 25629' in coalesce(corpo, '')) > 0 or position('Marcielly B. Gazola CRMV-RS 25629' in coalesce(corpo, '')) > 0 or position('Responsabilidade direta da Marcielly' in coalesce(corpo, '')) > 0 or position('CRMV da RT | 25629 – RS' in coalesce(corpo, '')) > 0 or position('(55) 99676-3416 · Frederico Westphalen – RS' in coalesce(corpo, '')) > 0 or position('Município: Frederico Westphalen – RS' in coalesce(corpo, '')) > 0 or position('Município / UF | Frederico Westphalen – RS' in coalesce(corpo, '')) > 0 or position('Frederico Westphalen – RS, _____ de' in coalesce(corpo, '')) > 0 or position('VISA Municipal de Frederico Westphalen' in coalesce(corpo, '')) > 0 or position('Vigilância Sanitária Municipal de Frederico Westphalen' in coalesce(corpo, '')) > 0 or position('Marcielly Borba Gazola' in coalesce(corpo, '')) > 0 or position('Maricelly Borba Gazola' in coalesce(corpo, '')) > 0 or position('CRMV-RS: 25629' in coalesce(corpo, '')) > 0 or position('CRMV-RS 25.629' in coalesce(corpo, '')) > 0 or position('CRMV-RS 25629' in coalesce(corpo, '')) > 0 or position('CRMV/RS 25629' in coalesce(corpo, '')) > 0 or position('(55) 99676-3416' in coalesce(corpo, '')) > 0);

-- 3) Modelos técnicos (23 da 025 + 19 da v17): bloco jurisdição + validade (só o que falta).
update public.modelos
set corpo = case
  when corpo like 'NOTA §104: CP 1.362/2025%'
    then split_part(corpo, E'\n\n', 1) || E'\n\n' || 'JURISDIÇÃO (declarar antes de usar — §104)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de uma jurisdição não se impõe a outra (ex.: SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI; Portaria SES-RS 799/2023 é estadual do RS — fora do RS, trocar pela norma estadual/municipal aplicável ou marcar pendente de conferência; conteúdo municipal citado neste modelo vale para o município citado).
NOTA DE VALIDADE (§104): conferir a redação vigente de cada norma citada na fonte oficial (monitor/fontes do sistema) antes de emitir; esta nota não afirma vigência de norma nenhuma. Norma sem conferência registrada entra como a conferir/quarentena, nunca como obrigação. CP 1.362/2025 é consulta pública — proposta, não norma vigente; não fundamenta obrigação, NC nem cobrança.'
         || E'\n\n' || substr(corpo, length(split_part(corpo, E'\n\n', 1)) + 3)
  else 'JURISDIÇÃO (declarar antes de usar — §104)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de uma jurisdição não se impõe a outra (ex.: SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI; Portaria SES-RS 799/2023 é estadual do RS — fora do RS, trocar pela norma estadual/municipal aplicável ou marcar pendente de conferência; conteúdo municipal citado neste modelo vale para o município citado).
NOTA DE VALIDADE (§104): conferir a redação vigente de cada norma citada na fonte oficial (monitor/fontes do sistema) antes de emitir; esta nota não afirma vigência de norma nenhuma. Norma sem conferência registrada entra como a conferir/quarentena, nunca como obrigação. CP 1.362/2025 é consulta pública — proposta, não norma vigente; não fundamenta obrigação, NC nem cobrança.' || E'\n\n' || ltrim(corpo, E'\n')
end
where id in ('pop03', 'pop04', 'pop05', 'pop06', 'pop07', 'pop08', 'pop09', 'pop10', 'pop11', 'pop12', 'pop13', 'pop14', 'pop15', 'pop16', 'pop17', 'pop18', 'pop19', 'pop20', 'pop21', 'pop22', 'manual-bpf-industria', 'manual-bpf-servicos', 'manual-bpf-balbinotti', '5w2h', 'acao-corretiva', 'controle-temperatura', 'ficha-tecnica-fc', 'manual', 'nao-conformidade', 'plano-limpeza', 'pop01', 'pop02', 'programa-auditoria', 'rastreabilidade-lote', 'recebimento-fornecedor', 'relatorio', 'residuos-perdas', 'rotulagem-checklist', 'saude-manipuladores', 'treinamento-presenca', 'validade-fifo', 'visita-digital')
  and coalesce(corpo, '') not ilike '%nota de validade%'
  and coalesce(corpo, '') not ilike '%jurisdição (declarar%';

update public.modelos
set corpo = 'NOTA DE VALIDADE (§104): conferir a redação vigente de cada norma citada na fonte oficial (monitor/fontes do sistema) antes de emitir; esta nota não afirma vigência de norma nenhuma. Norma sem conferência registrada entra como a conferir/quarentena, nunca como obrigação. CP 1.362/2025 é consulta pública — proposta, não norma vigente; não fundamenta obrigação, NC nem cobrança.' || E'\n\n' || ltrim(corpo, E'\n')
where id in ('pop03', 'pop04', 'pop05', 'pop06', 'pop07', 'pop08', 'pop09', 'pop10', 'pop11', 'pop12', 'pop13', 'pop14', 'pop15', 'pop16', 'pop17', 'pop18', 'pop19', 'pop20', 'pop21', 'pop22', 'manual-bpf-industria', 'manual-bpf-servicos', 'manual-bpf-balbinotti', '5w2h', 'acao-corretiva', 'controle-temperatura', 'ficha-tecnica-fc', 'manual', 'nao-conformidade', 'plano-limpeza', 'pop01', 'pop02', 'programa-auditoria', 'rastreabilidade-lote', 'recebimento-fornecedor', 'relatorio', 'residuos-perdas', 'rotulagem-checklist', 'saude-manipuladores', 'treinamento-presenca', 'validade-fifo', 'visita-digital')
  and coalesce(corpo, '') not ilike '%nota de validade%'
  and coalesce(corpo, '') ilike '%jurisdição (declarar%';

update public.modelos
set corpo = 'JURISDIÇÃO (declarar antes de usar — §104)
Serviço de inspeção/jurisdição deste estabelecimento: [SIF/DIPOA · SIE · SIM/municipal (com ou sem SISBI) · vigilância sanitária/Anvisa — declarar um, com nº de registro, ou N.A. fundamentado]. Regra de uma jurisdição não se impõe a outra (ex.: SIF/DIPOA/RIISPOA não se impõe a SIM/municipal sem SISBI; Portaria SES-RS 799/2023 é estadual do RS — fora do RS, trocar pela norma estadual/municipal aplicável ou marcar pendente de conferência; conteúdo municipal citado neste modelo vale para o município citado).' || E'\n\n' || ltrim(corpo, E'\n')
where id in ('pop03', 'pop04', 'pop05', 'pop06', 'pop07', 'pop08', 'pop09', 'pop10', 'pop11', 'pop12', 'pop13', 'pop14', 'pop15', 'pop16', 'pop17', 'pop18', 'pop19', 'pop20', 'pop21', 'pop22', 'manual-bpf-industria', 'manual-bpf-servicos', 'manual-bpf-balbinotti', '5w2h', 'acao-corretiva', 'controle-temperatura', 'ficha-tecnica-fc', 'manual', 'nao-conformidade', 'plano-limpeza', 'pop01', 'pop02', 'programa-auditoria', 'rastreabilidade-lote', 'recebimento-fornecedor', 'relatorio', 'residuos-perdas', 'rotulagem-checklist', 'saude-manipuladores', 'treinamento-presenca', 'validade-fifo', 'visita-digital')
  and coalesce(corpo, '') ilike '%nota de validade%'
  and coalesce(corpo, '') not ilike '%jurisdição (declarar%';

-- 4) Modelos comerciais/gestão da v17 (8): bloco jurisdição + validade (só o que falta).
update public.modelos
set corpo = case
  when corpo like 'NOTA §104: CP 1.362/2025%'
    then split_part(corpo, E'\n\n', 1) || E'\n\n' || 'JURISDIÇÃO (declarar antes de usar — §104)
Documento comercial/gestão: não impõe exigência de inspeção. Exigência técnica só vale na jurisdição do estabelecimento (SIF/DIPOA · SIE · SIM/municipal com ou sem SISBI · vigilância sanitária/Anvisa), declarada no documento técnico correspondente; aqui, declarar a jurisdição aplicável ou N.A. fundamentado.
NOTA DE VALIDADE (§104): conferir a redação vigente de cada norma citada na fonte oficial (monitor/fontes do sistema) antes de emitir; esta nota não afirma vigência de norma nenhuma. Norma sem conferência registrada entra como a conferir/quarentena, nunca como obrigação. CP 1.362/2025 é consulta pública — proposta, não norma vigente; não fundamenta obrigação, NC nem cobrança.'
         || E'\n\n' || substr(corpo, length(split_part(corpo, E'\n\n', 1)) + 3)
  else 'JURISDIÇÃO (declarar antes de usar — §104)
Documento comercial/gestão: não impõe exigência de inspeção. Exigência técnica só vale na jurisdição do estabelecimento (SIF/DIPOA · SIE · SIM/municipal com ou sem SISBI · vigilância sanitária/Anvisa), declarada no documento técnico correspondente; aqui, declarar a jurisdição aplicável ou N.A. fundamentado.
NOTA DE VALIDADE (§104): conferir a redação vigente de cada norma citada na fonte oficial (monitor/fontes do sistema) antes de emitir; esta nota não afirma vigência de norma nenhuma. Norma sem conferência registrada entra como a conferir/quarentena, nunca como obrigação. CP 1.362/2025 é consulta pública — proposta, não norma vigente; não fundamenta obrigação, NC nem cobrança.' || E'\n\n' || ltrim(corpo, E'\n')
end
where id in ('analise-critica', 'briefing-onboarding', 'contrato-servicos', 'cronograma-implantacao', 'politica-qualidade', 'proposta', 'termo-aceite-entrega', 'termo-confidencialidade')
  and coalesce(corpo, '') not ilike '%nota de validade%'
  and coalesce(corpo, '') not ilike '%jurisdição (declarar%';

update public.modelos
set corpo = 'NOTA DE VALIDADE (§104): conferir a redação vigente de cada norma citada na fonte oficial (monitor/fontes do sistema) antes de emitir; esta nota não afirma vigência de norma nenhuma. Norma sem conferência registrada entra como a conferir/quarentena, nunca como obrigação. CP 1.362/2025 é consulta pública — proposta, não norma vigente; não fundamenta obrigação, NC nem cobrança.' || E'\n\n' || ltrim(corpo, E'\n')
where id in ('analise-critica', 'briefing-onboarding', 'contrato-servicos', 'cronograma-implantacao', 'politica-qualidade', 'proposta', 'termo-aceite-entrega', 'termo-confidencialidade')
  and coalesce(corpo, '') not ilike '%nota de validade%'
  and coalesce(corpo, '') ilike '%jurisdição (declarar%';

update public.modelos
set corpo = 'JURISDIÇÃO (declarar antes de usar — §104)
Documento comercial/gestão: não impõe exigência de inspeção. Exigência técnica só vale na jurisdição do estabelecimento (SIF/DIPOA · SIE · SIM/municipal com ou sem SISBI · vigilância sanitária/Anvisa), declarada no documento técnico correspondente; aqui, declarar a jurisdição aplicável ou N.A. fundamentado.' || E'\n\n' || ltrim(corpo, E'\n')
where id in ('analise-critica', 'briefing-onboarding', 'contrato-servicos', 'cronograma-implantacao', 'politica-qualidade', 'proposta', 'termo-aceite-entrega', 'termo-confidencialidade')
  and coalesce(corpo, '') ilike '%nota de validade%'
  and coalesce(corpo, '') not ilike '%jurisdição (declarar%';

commit;

-- Verificação (rodar depois, só leitura):
--   select count(*) as modelos_escopo,
--          count(*) filter (where corpo ~ '(Marcielly|Maricelly|25629|25\.629|99676-3416)') as rt_hardcoded,
--          count(*) filter (where corpo ilike '%nota de validade%') as com_nota,
--          count(*) filter (where corpo ilike '%jurisdição (declarar%') as com_jurisdicao
--     from public.modelos
--    where id in ('pop03', 'pop04', 'pop05', 'pop06', 'pop07', 'pop08', 'pop09', 'pop10', 'pop11', 'pop12', 'pop13', 'pop14', 'pop15', 'pop16', 'pop17', 'pop18', 'pop19', 'pop20', 'pop21', 'pop22', 'manual-bpf-industria', 'manual-bpf-servicos', 'manual-bpf-balbinotti', '5w2h', 'acao-corretiva', 'controle-temperatura', 'ficha-tecnica-fc', 'manual', 'nao-conformidade', 'plano-limpeza', 'pop01', 'pop02', 'programa-auditoria', 'rastreabilidade-lote', 'recebimento-fornecedor', 'relatorio', 'residuos-perdas', 'rotulagem-checklist', 'saude-manipuladores', 'treinamento-presenca', 'validade-fifo', 'visita-digital', 'analise-critica', 'briefing-onboarding', 'contrato-servicos', 'cronograma-implantacao', 'politica-qualidade', 'proposta', 'termo-aceite-entrega', 'termo-confidencialidade');
--   -- esperado: 50 modelos; rt_hardcoded = 0; com_nota = 50;
--   -- com_jurisdicao = 50 (linha editada pela RT com nota/jurisdição
--   -- próprias também conta — conferir as que faltarem à mão).
--   select count(*) filter (where corpo ~ '(Maricelly|25629)') as pac_hardcoded
--     from public.pacs where id in ('pac-balbinotti-01', 'pac-balbinotti-02', 'pac-balbinotti-03', 'pac-balbinotti-04', 'pac-balbinotti-05', 'pac-balbinotti-06', 'pac-balbinotti-07', 'pac-balbinotti-08', 'pac-balbinotti-09', 'pac-balbinotti-10', 'pac-balbinotti-11', 'pac-balbinotti-12', 'pac-balbinotti-13', 'pac-balbinotti-14', 'pac-balbinotti-15', 'pac-balbinotti-16');
--   -- esperado: 0.
