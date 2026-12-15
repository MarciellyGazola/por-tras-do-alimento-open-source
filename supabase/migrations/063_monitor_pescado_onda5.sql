-- ============================================================================
-- 063 — Onda 5: monitor pescado da carteira (3 normas vigentes)
-- ----------------------------------------------------------------------------
-- NÃO APLICAR sem checkpoint do coordenador (snapshot → projeto de
-- teste → verificar → produção), no rito das 043/045/051/052/057/061.
-- Arquivo preparado em 13/12/2026; nada foi aplicado por esta onda.
--
-- Conteúdo: 3 normas de pescado da carteira ativa (Balbinotti) que
-- estavam ausentes do monitor e foram conferidas no texto oficial
-- DOU/MAPA em 13/12/2026 (evidência e genealogia completas em
-- docs/fontes/rtiq-onda5.md): Portaria Interministerial MPA/MAPA
-- 54/2026 (Nota Fiscal do pescado/rastreabilidade; revoga a IN
-- Interministerial 4/2014), Portaria MPA 532/2025 (nomes
-- científicos/comuns; revoga IN MAPA 53/2020 e Portaria MAPA
-- 570/2023) e Portaria SAP-MAPA 310/2020 (embarcações de produção
-- primária; alterada pelas Portarias MPA 171/2023 e 742/2026).
-- Jurisdição federal MPA/MAPA de produção primária/rotulagem — não
-- são RTIQ, não impõem parâmetro de produto e não se estendem a
-- SIM/SIE/SISBI além do texto de cada ato (310/2020 não alcança
-- barco-fábrica SIF nem aquicultura).
--
-- Quarentena mantida (NÃO entram aqui): catálogo 173 = 126 + 47
-- (pescado 24 + 13) inalterado — nenhum ato final de revisão nem
-- RTIQ novo em fonte oficial; monitor LC FW 019/2025, LC FW
-- 024/2026 e Lei FW 4.468/2017 seguem 'a conferir' (sem texto
-- específico localizado no CESPRO/prefeitura). CP ANVISA 1.362/2025
-- é consulta pública, nunca vigente.
--
-- Guarda anti-sobrescrita: em conflito, o UPDATE só atinge linha
-- ainda 'a conferir'. Se a RT já decidiu status diferente pela tela,
-- esta migração não passa por cima. Idempotente, sem DELETE, nenhum
-- dado pessoal, nenhum limite/prazo normativo gravado — só status,
-- URL de fonte oficial e data de conferência.
-- ============================================================================

begin;

insert into public.monitor (norma, url_fonte, status, verificada_em) values
  ('portaria-interministerial-mpa-mapa-54-2026', 'https://www.in.gov.br/en/web/dou/-/portaria-interministerial-mpa/mapa-n-54-de-9-de-abril-de-2026-698672163', 'vigente', '2026-12-13T12:00:00-03:00'::timestamptz),
  ('portaria-mpa-532-2025', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/Port5322025MPApeixesnomescomunsecientficos.pdf', 'vigente', '2026-12-13T12:00:00-03:00'::timestamptz),
  ('portaria-sap-mapa-310-2020', 'https://www.gov.br/agricultura/pt-br/assuntos/inspecao/produtos-animal/legislacao/copy_of_Port3102020Embarcaespesqueiras.pdf', 'vigente', '2026-12-13T12:00:00-03:00'::timestamptz)
on conflict (norma) do update set
  url_fonte = excluded.url_fonte,
  status = excluded.status,
  verificada_em = excluded.verificada_em
where monitor.status = 'a conferir';

commit;
