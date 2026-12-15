import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PREMISSAS_PUBLICAS,
  PORTES_PUBLICOS,
  SERVICOS_PUBLICOS,
  TEXTOS_SIMULADOR_PUBLICO,
  classificarContato,
  criarLeadLocal,
  estimarFaixaPublica,
  LIMITE_MENSAGEM_LEAD,
  linkWhatsAppLead,
  montarMensagemLead,
  rotulosItensPontuais,
  validarLead,
  type EntradaSimulador,
  type PortePublico,
  type ServicoPublico,
} from './simuladorPublicoLogic';

const base: EntradaSimulador = {
  segmento: 'mercado-varejo',
  porte: 'pequeno',
  visitasMes: 1,
  servicos: ['responsabilidade-tecnica'],
};

describe('§79 simulador público — faixa de referência', () => {
  it('caso base: faixa do porte, arredondada, nunca valor fechado', () => {
    const est = estimarFaixaPublica(base);
    assert.deepEqual(est.faixaMensal, { min: 700, max: 1100 });
    assert.ok(est.faixaMensal.min < est.faixaMensal.max);
    assert.match(est.faixaFormatada, /\/mês$/);
    assert.match(est.aviso, /Estimativa inicial/);
    assert.match(est.aviso, /proposta final é fechada depois do diagnóstico/);
  });

  it('monotônica nas visitas: mais visitas nunca diminui a faixa', () => {
    let anterior = estimarFaixaPublica({ ...base, visitasMes: 1 }).faixaMensal;
    for (let visitas = 2; visitas <= 8; visitas++) {
      const atual = estimarFaixaPublica({ ...base, visitasMes: visitas }).faixaMensal;
      assert.ok(atual.min >= anterior.min, `min caiu em ${visitas} visitas`);
      assert.ok(atual.max >= anterior.max, `max caiu em ${visitas} visitas`);
      anterior = atual;
    }
  });

  it('monotônica no porte: pequeno ≤ médio ≤ grande', () => {
    const faixas = PORTES_PUBLICOS.map((p) =>
      estimarFaixaPublica({ ...base, porte: p.id as PortePublico }).faixaMensal,
    );
    for (let i = 1; i < faixas.length; i++) {
      assert.ok(faixas[i].min >= faixas[i - 1].min);
      assert.ok(faixas[i].max >= faixas[i - 1].max);
    }
  });

  it('monotônica nos serviços: acrescentar serviço nunca diminui a faixa', () => {
    let servicos: ServicoPublico[] = [];
    let anterior = estimarFaixaPublica({ ...base, servicos }).faixaMensal;
    for (const servico of SERVICOS_PUBLICOS) {
      servicos = [...servicos, servico.id];
      const atual = estimarFaixaPublica({ ...base, servicos }).faixaMensal;
      assert.ok(atual.min >= anterior.min, `min caiu com ${servico.id}`);
      assert.ok(atual.max >= anterior.max, `max caiu com ${servico.id}`);
      anterior = atual;
    }
  });

  it('serviços pontuais ficam fora da faixa mensal e são listados à parte', () => {
    const semPontual = estimarFaixaPublica(base);
    const comPontual = estimarFaixaPublica({
      ...base,
      servicos: ['responsabilidade-tecnica', 'bpf-pops', 'treinamento-equipe'],
    });
    assert.deepEqual(comPontual.faixaMensal, semPontual.faixaMensal);
    assert.deepEqual(comPontual.itensPontuais, ['bpf-pops', 'treinamento-equipe']);
  });

  it('exemplo conferido: origem animal, grande, 4 visitas + auditoria', () => {
    const est = estimarFaixaPublica({
      segmento: 'origem-animal',
      porte: 'grande',
      visitasMes: 4,
      servicos: ['responsabilidade-tecnica', 'auditoria-acompanhamento'],
    });
    // base 1700–2600 × 1,2 = 2040–3120; +3 visitas (750–1200); + auditoria (300–500)
    // = 3090–4820 → arredondado para fora em múltiplos de 50.
    assert.deepEqual(est.faixaMensal, { min: 3050, max: 4850 });
  });

  it('visitas fora do intervalo são limitadas sem quebrar a faixa', () => {
    assert.deepEqual(
      estimarFaixaPublica({ ...base, visitasMes: 0 }).faixaMensal,
      estimarFaixaPublica({ ...base, visitasMes: 1 }).faixaMensal,
    );
    assert.deepEqual(
      estimarFaixaPublica({ ...base, visitasMes: 99 }).faixaMensal,
      estimarFaixaPublica({ ...base, visitasMes: 8 }).faixaMensal,
    );
  });
});

describe('§79 simulador público — nenhuma premissa interna exposta', () => {
  const termosInternos = /margem|imposto|deslocamento|\bkm\b|custo|hora/i;

  it('textos, premissas públicas e resultado não trazem termo interno', () => {
    const exposto = JSON.stringify({
      textos: TEXTOS_SIMULADOR_PUBLICO,
      premissas: PREMISSAS_PUBLICAS,
      servicos: SERVICOS_PUBLICOS,
      estimativa: estimarFaixaPublica({
        segmento: 'origem-animal',
        porte: 'grande',
        visitasMes: 4,
        servicos: ['responsabilidade-tecnica', 'bpf-pops'],
      }),
    });
    assert.doesNotMatch(exposto, termosInternos);
  });

  it('o módulo não importa a precificação interna', () => {
    const fonte = readFileSync(new URL('./simuladorPublicoLogic.ts', import.meta.url), 'utf8');
    assert.doesNotMatch(fonte, /from '\.\/precificacaoLogic'/);
    assert.doesNotMatch(fonte, termosInternos);
  });
});

describe('§79 lead público — validação e registro local', () => {
  const leadOk = {
    nome: 'Maria do Mercado',
    contato: '(55) 99999-0000',
    segmento: 'mercado-varejo' as const,
    mensagem: 'Quero organizar as boas práticas.',
    consentimento: true,
    simulacao: base,
  };

  it('classifica e-mail e telefone (com e sem código do país)', () => {
    assert.equal(classificarContato('maria@mercado.com.br'), 'email');
    assert.equal(classificarContato('(55) 99999-0000'), 'telefone');
    assert.equal(classificarContato('+55 55 99999-0000'), 'telefone');
    assert.equal(classificarContato('99999-0000'), null);
    assert.equal(classificarContato('maria@mercado'), null);
    assert.equal(classificarContato(''), null);
  });

  it('rejeita contato inválido, nome curto e falta de consentimento', () => {
    assert.ok(validarLead({ ...leadOk, contato: 'sem-contato' }).length > 0);
    assert.ok(validarLead({ ...leadOk, nome: 'M' }).length > 0);
    assert.ok(validarLead({ ...leadOk, consentimento: false }).length > 0);
    assert.deepEqual(validarLead(leadOk), []);
  });

  it('cria registro local com estimativa, sem enviar para servidor', () => {
    const resultado = criarLeadLocal(leadOk, '2026-12-11T12:00:00.000Z', 'lead-1');
    assert.ok(resultado.ok);
    if (!resultado.ok) return;
    assert.equal(resultado.lead.status, 'novo');
    assert.equal(resultado.lead.origem, 'landing-simulador');
    assert.equal(resultado.lead.contatoTipo, 'telefone');
    assert.deepEqual(resultado.lead.estimativa?.faixaMensal, { min: 700, max: 1100 });
    const mensagem = montarMensagemLead(resultado.lead);
    assert.match(mensagem, /Maria do Mercado/);
    assert.match(mensagem, /faixa de referência/);
    assert.match(linkWhatsAppLead(resultado.lead), /^https:\/\/wa\.me\/5555996763416\?text=/);
  });

  it('lead inválido não vira registro', () => {
    const resultado = criarLeadLocal(
      { ...leadOk, contato: '123' },
      '2026-12-11T12:00:00.000Z',
      'lead-2',
    );
    assert.equal(resultado.ok, false);
  });
});

describe('§106 solicitação de proposta por e-mail', () => {
  it('mailto vai para a Marcielly com simulação, contato e pontuais preenchidos', async () => {
    const { linkEmailLead } = await import('./simuladorPublicoLogic');
    const resultado = criarLeadLocal(
      { nome: 'Maria do Mercado', contato: 'maria@mercado.com.br', segmento: 'mercado-varejo', mensagem: 'Preciso de RT.', consentimento: true, simulacao: { ...base, servicos: ['responsabilidade-tecnica', 'bpf-pops'] } },
      '2026-12-12T12:00:00.000Z', 'lead-106',
    );
    assert.ok(resultado.ok);
    if (!resultado.ok) return;
    const link = linkEmailLead(resultado.lead);
    assert.match(link, /^mailto:contato@gmail\.com\?subject=/);
    const corpo = decodeURIComponent(link.split('&body=')[1]);
    assert.match(corpo, /solicitar uma proposta/);
    assert.match(corpo, /maria@mercado\.com\.br/);
    assert.match(corpo, /faixa de referência/);
    assert.match(corpo, /Implantação de BPF e POPs/);
    assert.match(decodeURIComponent(link), /Solicitação de proposta — Maria do Mercado/);
  });
});

describe('§108 simulador — pontuais nomeados e limite da mensagem', () => {
  it('rótulos dos pontuais saem legíveis, na ordem escolhida', () => {
    const est = estimarFaixaPublica({
      ...base,
      servicos: ['responsabilidade-tecnica', 'treinamento-equipe', 'bpf-pops'],
    });
    assert.deepEqual(rotulosItensPontuais(est), [
      'Treinamento da equipe',
      'Implantação de BPF e POPs',
    ]);
    assert.deepEqual(rotulosItensPontuais(estimarFaixaPublica(base)), []);
  });

  it('mensagem no limite passa; acima do limite é recusada', () => {
    const ok = { nome: 'Maria', contato: 'maria@mercado.com.br', segmento: 'mercado-varejo' as const, consentimento: true };
    assert.deepEqual(validarLead({ ...ok, mensagem: 'a'.repeat(LIMITE_MENSAGEM_LEAD) }), []);
    assert.ok(validarLead({ ...ok, mensagem: 'a'.repeat(LIMITE_MENSAGEM_LEAD + 1) }).length > 0);
  });
});
