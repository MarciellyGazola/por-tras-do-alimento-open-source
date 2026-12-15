// §79 frente A — testes da proposta comercial.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  montarProposta,
  sanitizarTextoProposta,
  validarPropostaInput,
  type PropostaInput,
} from './propostaLogic';

const base: PropostaInput = {
  destinatario: { nome: 'Responsável Demo', empresa: 'Empresa Demo', cidade: 'Cidade/RS' },
  servicos: [
    { titulo: 'Diagnóstico sanitário', descricao: 'Relatório com prazos', area: 'Diagnóstico' },
    { titulo: 'Responsabilidade técnica mensal', descricao: 'Visita e relatório (/mês)', area: 'Rotina mensal' },
  ],
  itens: [
    { titulo: 'Diagnóstico sanitário', valor: 750 },
    { titulo: 'Responsabilidade técnica', periodicidade: 'mensal', valor: 1200 },
  ],
  dataEmissao: '2026-12-11',
};

test('proposta: totais único/mensal, validade e assinatura RT sem CPF', () => {
  const proposta = montarProposta(base);
  assert.equal(proposta.totalUnico, 750);
  assert.equal(proposta.totalMensal, 1200);
  assert.equal(proposta.validadeAte, '2026-12-26'); // 15 dias padrão
  assert.match(proposta.texto, /Total mensal: R\$ 1\.200,00\/mês/);
  assert.match(proposta.texto, /Marcielly Borba Gazola/);
  assert.match(proposta.texto, /CRMV-RS 25629/);
  assert.match(proposta.texto, /Médica Veterinária/);
  // §82: proposta padrão sem empresa — o sistema é dela.
  assert.doesNotMatch(proposta.texto, /Quali AC/);
  assert.equal(proposta.assinatura.empresa, null);
  assert.doesNotMatch(proposta.texto, /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/);
});

test('proposta: nenhum termo de premissa interna, mesmo em texto livre', () => {
  const proposta = montarProposta({
    ...base,
    itens: [
      {
        titulo: 'Serviço com margem e imposto',
        descricao: 'hora técnica de 150, custo direto e premissa interna',
        valor: 900,
      },
    ],
    escopo: ['Escopo com custo de deslocamento e margem de 40%'],
    condicoes: ['Impostos inclusos no custo final'],
    observacoes: 'CPF 123.456.789-09 não deve sair',
  });
  for (const termo of [/margem/i, /hora técnica/i, /imposto/i, /custo/i, /premissa/i]) {
    assert.doesNotMatch(proposta.texto, termo);
  }
  assert.doesNotMatch(proposta.texto, /123\.456\.789-09/);
  assert.equal(sanitizarTextoProposta('margem'), '[removido]');
});

test('proposta: quantidade, escopo derivado e validade customizada', () => {
  const proposta = montarProposta({
    ...base,
    validadeDias: 30,
    itens: [{ titulo: 'Treinamento', descricao: 'Turma de manipuladores', quantidade: 2, valor: 500 }],
  });
  assert.equal(proposta.validadeAte, '2027-01-10');
  assert.equal(proposta.totalUnico, 1000);
  assert.deepEqual(proposta.escopo, ['Treinamento — Turma de manipuladores']);
  assert.match(proposta.texto, /2 × R\$ 500,00/);
});

test('proposta: validação recusa CPF, item sem valor e lista vazia', () => {
  assert.equal(validarPropostaInput(base), null);
  assert.ok(validarPropostaInput({ ...base, destinatario: { nome: '123.456.789-09' } }));
  assert.ok(validarPropostaInput({ ...base, itens: [] }));
  assert.ok(validarPropostaInput({ ...base, itens: [{ titulo: 'X', valor: -1 }] }));
  assert.ok(validarPropostaInput({ ...base, dataEmissao: '11/12/2026' }));
});

test('§82: empresa na assinatura só aparece se a RT preencher', () => {
  const comEmpresa = montarProposta({ ...base, empresaAssinatura: 'Empresa Exemplo' });
  assert.equal(comEmpresa.assinatura.empresa, 'Empresa Exemplo');
  assert.match(comEmpresa.texto, /Empresa Exemplo/);
  const vazia = montarProposta({ ...base, empresaAssinatura: '   ' });
  assert.equal(vazia.assinatura.empresa, null);
  assert.doesNotMatch(vazia.texto, /Quali AC/);
});

test('§104 proposta: valor R$ 0 é recusado e aceite com validade sai no texto', () => {
  assert.match(
    validarPropostaInput({ ...base, itens: [{ titulo: 'RT mensal', valor: 0 }] }) ?? '',
    /maior que zero/,
  );
  assert.ok(
    validarPropostaInput({
      ...base,
      itens: [
        { titulo: 'Diagnóstico', valor: 750 },
        { titulo: 'Item esquecido', valor: 0 },
      ],
    }),
  );
  const proposta = montarProposta(base);
  assert.match(proposta.texto, /ACEITE/);
  assert.match(proposta.texto, /válida até 26\/12\/2026/);
  assert.match(proposta.texto, /Assinatura:/);
});
