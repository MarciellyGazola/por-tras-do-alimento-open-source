// §104 frente A — PAC em .docx: campos reais, [preencher] no que
// falta, jurisdição derivada do cliente (nunca vazia/presumida).
import test from 'node:test';
import assert from 'node:assert/strict';
import { gerarTextoPac, tituloDocumentoPac } from './pacLogic';
import { gerarTextoPacSimplificado } from './filaPos87Logic';
import { derivarJurisdicao, motivosSeloRascunho } from './emissaoLogic';
import { estruturarCorpo } from '../utils/docxGenerator';
import type { Pac } from '../types/domain';

const PAC: Pac = {
  id: 'pac-1',
  estabId: 'estab-1',
  numero: 'PAC 01',
  titulo: 'Higienização de instalações',
  descricao: 'Garantir a higienização das áreas de manipulação.',
  versao: '02',
  status: 'vigente',
  dataRevisao: '2027-06-01',
  dataElaboracao: '2026-06-01',
  frequenciaMonitoramento: 'Diário',
  frequenciaVerificacao: 'Mensal',
  responsavelMonitoramento: 'Encarregado de produção',
  campoAplicacao: 'Área de manipulação e câmara fria',
  prazoArquivamentoMeses: 12,
  anexoId: null,
  criadoEm: '2026-06-01',
  atualizadoEm: '2026-06-01',
};

test('§104 PAC docx: corpo nasce dos campos reais do cadastro', () => {
  const texto = gerarTextoPac(PAC, 'Pescados Balbinotti');
  assert.equal(tituloDocumentoPac(PAC), 'PAC 01 — Higienização de instalações');
  assert.match(texto, /Estabelecimento \| Pescados Balbinotti/);
  assert.match(texto, /Revisão \| 02/);
  assert.match(texto, /Estabelecido em \| 01\/06\/2026/);
  assert.match(texto, /Próxima revisão \| 01\/06\/2027/);
  assert.match(texto, /Garantir a higienização/);
  assert.match(texto, /Frequência de monitoramento \| Diário/);
  assert.match(texto, /Prazo de arquivamento dos registros \| 12 meses/);
  // A identificação vira tabela de 2 colunas no .docx/prévia.
  const blocos = estruturarCorpo(texto);
  assert.equal(blocos[0].tipo, 'subtitulo');
  assert.equal(blocos[1].tipo, 'tabela');
});

test('§104 PAC docx: campo vazio vira [preencher] e dispara o selo', () => {
  const texto = gerarTextoPac(
    { ...PAC, descricao: null, frequenciaVerificacao: null, versao: null },
    'Cliente',
  );
  assert.match(texto, /\[preencher: objetivo do procedimento\]/);
  assert.match(texto, /Frequência de verificação \| \[preencher:/);
  const motivos = motivosSeloRascunho({
    texto,
    jurisdicao: derivarJurisdicao('SIM'),
    normasCitadas: [],
  });
  assert.ok(motivos.some((m) => m.includes('[preencher]')));
});

test('§104 PAC desatualizado sai com atenção explícita, nunca como vigente', () => {
  const texto = gerarTextoPac({ ...PAC, status: 'desatualizado' }, 'Cliente');
  assert.match(texto, /Status \| Desatualizado/);
  assert.match(texto, /DESATUALIZADO/);
});

test('§104 PAC simplificado: jurisdição derivada do cliente, não vazia', () => {
  const jurisdicao = derivarJurisdicao('SIM').rotulo;
  const texto = gerarTextoPacSimplificado('Cliente', [PAC], jurisdicao);
  assert.match(texto, /Jurisdição: SIM — inspeção municipal/);
  // Sem registro declarado: "não declarada", nunca um regime presumido.
  const semRegistro = gerarTextoPacSimplificado(
    'Cliente',
    [PAC],
    derivarJurisdicao(null).rotulo,
  );
  assert.match(semRegistro, /Jurisdição não declarada/);
  // Os headings ## do simplificado viram subtítulo no .docx/prévia.
  const blocos = estruturarCorpo(texto);
  assert.ok(
    blocos.some((b) => b.tipo === 'subtitulo' && !b.texto.includes('#')),
  );
});

test('§104 blindagem: PAC docx tem bloco de aprovação assinável', () => {
  const texto = gerarTextoPac(PAC, 'Pescados Balbinotti');
  assert.match(texto, /APROVAÇÃO/);
  assert.match(texto, /\{\{responsavel_tecnico\}\} — Médica Veterinária — \{\{crmv\}\}/);
  assert.match(texto, /Responsável pelo estabelecimento: _+ Cargo: _+/);
});
