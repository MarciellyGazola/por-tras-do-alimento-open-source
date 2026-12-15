import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMonthsISO,
  buildRenewalArtInput,
  isArtVencida,
  validateArtInput,
  validatePacInput,
} from './artLogic';
import type { Art, ArtInput } from '../types/domain';

function baseArtInput(overrides: Partial<ArtInput> = {}): ArtInput {
  return {
    estabId: 'estab-balbinotti',
    tomadorNome: null,
    tomadorCpfCnpj: null,
    numero: null,
    tipoArt: 'estabelecimento',
    subtipo: null,
    artTitularNumero: null,
    ramoAtividade: 'Agroindústria de pescados',
    atividade: 'Responsabilidade Técnica — agroindústria de pescados',
    dataInicio: '2026-01-01',
    dataEmissao: '2026-01-01',
    dataValidade: '2026-12-31',
    dataHomologacao: null,
    localAtuacao: null,
    cargaHoraria: null,
    remuneracao: null,
    taxaValor: null,
    taxaStatus: null,
    taxaPagamentoEm: null,
    status: 'rascunho',
    motivoBaixa: null,
    dataBaixa: null,
    renovacaoDeId: null,
    anexoId: null,
    obs: null,
    ...overrides,
  };
}

test('addMonthsISO soma meses corridos e trava no último dia do mês', () => {
  assert.equal(addMonthsISO('2026-01-15', 12), '2027-01-15');
  assert.equal(addMonthsISO('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonthsISO('2024-01-31', 1), '2024-02-29');
  assert.equal(addMonthsISO('2026-12-01', 12), '2027-12-01');
});

test('vigência de 12 meses é válida; 12 meses + 1 dia não é (art. 10, §1º)', () => {
  assert.deepEqual(validateArtInput(baseArtInput()), []);
  assert.deepEqual(
    validateArtInput(
      baseArtInput({ dataInicio: '2026-01-01', dataValidade: '2027-01-01' })
    ),
    []
  );
  const errors = validateArtInput(
    baseArtInput({ dataInicio: '2026-01-01', dataValidade: '2027-01-02' })
  );
  assert.equal(errors.length, 1);
  assert.match(errors[0], /12 meses/);
});

test('fim da vigência anterior ao início é inválido', () => {
  const errors = validateArtInput(
    baseArtInput({ dataInicio: '2026-06-01', dataValidade: '2026-01-01' })
  );
  assert.ok(errors.some((e) => /anterior ao início/.test(e)));
});

test('emissão de documento: sem vigência e com subtipo obrigatório (art. 10, §2º)', () => {
  const semSubtipo = validateArtInput(
    baseArtInput({
      tipoArt: 'emissao_documento',
      dataInicio: null,
      dataValidade: null,
      subtipo: null,
    })
  );
  assert.ok(semSubtipo.some((e) => /subtipo/.test(e)));

  const comDatas = validateArtInput(
    baseArtInput({
      tipoArt: 'emissao_documento',
      subtipo: 'Laudo técnico',
      dataInicio: '2026-01-01',
      dataValidade: '2026-12-31',
    })
  );
  assert.ok(comDatas.some((e) => /não tem vigência/.test(e)));

  const ok = validateArtInput(
    baseArtInput({
      tipoArt: 'emissao_documento',
      subtipo: 'Laudo técnico',
      dataInicio: null,
      dataValidade: null,
    })
  );
  assert.deepEqual(ok, []);
});

test('suplência exige o número da ART do titular', () => {
  const errors = validateArtInput(
    baseArtInput({ tipoArt: 'suplencia', artTitularNumero: null })
  );
  assert.ok(errors.some((e) => /titular/.test(e)));
  assert.deepEqual(
    validateArtInput(
      baseArtInput({ tipoArt: 'suplencia', artTitularNumero: 'ART-123' })
    ),
    []
  );
});

test('tomador sem estabelecimento: nome do tomador substitui o cliente', () => {
  assert.deepEqual(
    validateArtInput(
      baseArtInput({
        estabId: null,
        tomadorNome: 'João da Silva',
        tomadorCpfCnpj: '123.456.789-00',
      })
    ),
    []
  );
  const errors = validateArtInput(
    baseArtInput({ estabId: null, tomadorNome: null })
  );
  assert.ok(errors.some((e) => /tomador/.test(e)));
});

test('baixada/cancelada exige motivo e data da baixa (art. 19)', () => {
  const semMotivo = validateArtInput(
    baseArtInput({ status: 'baixada', motivoBaixa: null, dataBaixa: null })
  );
  assert.ok(semMotivo.some((e) => /motivo/.test(e)));
  assert.ok(semMotivo.some((e) => /data da baixa/.test(e)));

  const comMotivo = validateArtInput(
    baseArtInput({
      status: 'cancelada',
      motivoBaixa: 'distrato',
      dataBaixa: '2026-06-15',
    })
  );
  assert.deepEqual(comMotivo, []);
});

test('atividade é obrigatória e valores negativos são inválidos', () => {
  assert.ok(
    validateArtInput(baseArtInput({ atividade: '   ' })).some((e) =>
      /atividade/.test(e)
    )
  );
  assert.ok(
    validateArtInput(baseArtInput({ remuneracao: -100 })).some((e) =>
      /remunera/.test(e)
    )
  );
  assert.ok(
    validateArtInput(baseArtInput({ taxaValor: -1 })).some((e) => /taxa/.test(e))
  );
});

test('isArtVencida usa o fim da vigência contra hoje', () => {
  const art = {
    dataValidade: '2026-01-01',
  } as Art;
  assert.equal(isArtVencida(art, '2026-01-02'), true);
  assert.equal(isArtVencida(art, '2026-01-01'), false);
  assert.equal(isArtVencida({ ...art, dataValidade: null }, '2026-01-02'), false);
});

test('buildRenewalArtInput copia tipo/tomador/atividade e zera número e datas', () => {
  const original: Art = {
    id: 'art-001',
    estabId: 'estab-balbinotti',
    tomadorNome: null,
    tomadorCpfCnpj: null,
    numero: 'ART-999',
    tipoArt: 'estabelecimento',
    subtipo: null,
    artTitularNumero: null,
    ramoAtividade: 'Agroindústria de pescados',
    atividade: 'Responsabilidade Técnica — agroindústria de pescados',
    dataInicio: '2026-01-01',
    dataEmissao: '2026-01-01',
    dataValidade: '2026-12-31',
    dataHomologacao: '2026-01-10',
    localAtuacao: null,
    cargaHoraria: '20 h/semana',
    remuneracao: 1500,
    taxaValor: 170,
    taxaStatus: 'paga',
    taxaPagamentoEm: '2026-01-05',
    status: 'emitida',
    motivoBaixa: null,
    dataBaixa: null,
    renovacaoDeId: null,
    anexoId: 'anexo-1',
    obs: 'obs antiga',
    criadoEm: '2026-01-01T00:00:00.000Z',
    atualizadoEm: '2026-01-01T00:00:00.000Z',
  };
  const renewal = buildRenewalArtInput(original);
  assert.equal(renewal.renovacaoDeId, 'art-001');
  assert.equal(renewal.tipoArt, 'estabelecimento');
  assert.equal(renewal.estabId, 'estab-balbinotti');
  assert.equal(renewal.atividade, original.atividade);
  assert.equal(renewal.status, 'rascunho');
  assert.equal(renewal.numero, null);
  assert.equal(renewal.dataInicio, null);
  assert.equal(renewal.dataEmissao, null);
  assert.equal(renewal.dataValidade, null);
  assert.equal(renewal.dataHomologacao, null);
  assert.equal(renewal.taxaValor, null);
  assert.equal(renewal.anexoId, null);
  assert.deepEqual(validateArtInput(renewal), []);
});

test('validatePacInput exige cliente, número e título; prazo não pode ser negativo', () => {
  const base = {
    estabId: 'estab-balbinotti',
    numero: 'PAC 01',
    titulo: 'Higienização',
    prazoArquivamentoMeses: 12,
  };
  assert.deepEqual(validatePacInput(base), []);
  assert.ok(
    validatePacInput({ ...base, prazoArquivamentoMeses: -1 }).some((e) =>
      /arquivamento/.test(e)
    )
  );
  assert.ok(
    validatePacInput({ ...base, numero: ' ' }).some((e) => /número do PAC/.test(e))
  );
});
