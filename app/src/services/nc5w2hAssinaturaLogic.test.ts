import test from 'node:test';
import assert from 'node:assert/strict';
import type { Visita, VisitaAssinatura, VisitaNc } from '../types/domain';
import {
  aplicar5w2hAutomatico,
  atualizarCampo5w2h,
  avisosAssinaturaVisita,
  ehErroColunaAssinaturaAusente,
  gerarPlano5w2hAutomatico,
  linhas5w2h,
  normalizarAssinaturaVisita,
  normalizarPlano5w2h,
  parseValorBRL,
  pendencias5w2h,
  plano5w2hCompleto,
  rotuloAssinaturaVisita,
  sincronizarEspelhos5w2h,
  validarAssinaturaVisita,
} from './nc5w2hAssinaturaLogic';
import { mapVisitaAppToRow, mapVisitaRowToApp, normalizarNc } from './mappers';
import { montarPacotePosVisita } from './pacotePosVisitaLogic';
import {
  buildVisitaNcReportEntries,
  removerRascunhoIntocadoDoItem,
  sincronizarNcsDoChecklist,
} from '../utils/visitaRules';

// NC 5W2H automática + assinatura/recusa da visita (13/12/2026).
// Como/custo nunca inventados; recusa sem quem/motivo não grava;
// sem registro nunca vira "assinada".

function nc(sobrescrever: Partial<VisitaNc> = {}): VisitaNc {
  return {
    id: 'nc-1',
    setor: 'Armazenamento e Câmaras Frias',
    descricao: 'Tela da janela com rasgo',
    acaoCorretiva: '',
    prazo: null,
    responsavel: null,
    casoId: null,
    criticidade: 'media',
    plano5w2h: null,
    ...sobrescrever,
  };
}

const CTX = { visitaData: '2026-12-12', estabNome: 'Pescados Balbinotti', hoje: '2026-12-13' };

test('5W2H automático: gera do registrado; como/custo/quem ficam pendência explícita', () => {
  const plano = gerarPlano5w2hAutomatico(nc(), CTX);
  assert.equal(plano.oQue, 'Corrigir a não conformidade: Tela da janela com rasgo');
  assert.match(plano.porQue ?? '', /Encerrar a não conformidade registrada em Armazenamento/);
  assert.equal(plano.onde, 'Armazenamento e Câmaras Frias — Pescados Balbinotti');
  // Média (§59): visita 12/12 + 30d.
  assert.equal(plano.quando, '2027-01-11');
  assert.equal(plano.quem, null); // nenhum nome presumido
  assert.equal(plano.como, null); // método nunca inventado
  assert.equal(plano.quantoCusta, null); // custo nunca inventado
  assert.equal(plano.origem, 'automatico');
  assert.equal(plano.geradoEm, '2026-12-13');
  assert.deepEqual(pendencias5w2h(plano), ['quem', 'como', 'quanto custa (a estimar)']);
  assert.equal(plano5w2hCompleto(plano), false);
});

test('5W2H automático: ação/prazo/responsável/causa raiz registrados mandam; criticidade muda o quando', () => {
  const plano = gerarPlano5w2hAutomatico(
    nc({
      acaoCorretiva: 'Trocar a tela e vedar a fresta',
      prazo: '2026-12-20',
      responsavel: 'Carlos',
      causaRaiz: 'Tela sem manutenção preventiva',
      criticidade: 'critica',
    }),
    CTX
  );
  assert.equal(plano.oQue, 'Trocar a tela e vedar a fresta');
  assert.equal(plano.quando, '2026-12-20'); // prazo registrado, não sugestão
  assert.equal(plano.quem, 'Carlos');
  assert.equal(plano.porQue, 'Causa raiz identificada: Tela sem manutenção preventiva');

  // Sem prazo: crítica = visita + 7d; sem data-base, quando é pendência.
  assert.equal(
    gerarPlano5w2hAutomatico(nc({ criticidade: 'critica' }), CTX).quando,
    '2026-12-19'
  );
  assert.equal(gerarPlano5w2hAutomatico(nc(), { hoje: '2026-12-13' }).quando, null);
});

test('aplicar5w2hAutomatico: sincroniza espelhos vazios e nunca sobrescreve manual', () => {
  const aplicada = aplicar5w2hAutomatico(nc(), CTX);
  assert.equal(aplicada.acaoCorretiva, aplicada.plano5w2h?.oQue);
  assert.equal(aplicada.prazo, '2027-01-11');
  assert.equal(aplicada.responsavel, null);

  const manual = atualizarCampo5w2h(aplicada, {
    como: 'Trocar a tela com a manutenção',
    quantoCusta: 250,
    quem: 'Carlos',
  });
  assert.equal(manual.plano5w2h?.origem, 'manual');
  assert.equal(manual.responsavel, 'Carlos'); // espelho quem→responsável
  assert.equal(plano5w2hCompleto(manual.plano5w2h), true);

  // Gerar de novo só completa o que falta — manual fica intacto.
  const regerada = aplicar5w2hAutomatico(
    { ...manual, plano5w2h: { ...manual.plano5w2h!, porQue: null } },
    { ...CTX, hoje: '2026-12-14' }
  );
  assert.equal(regerada.plano5w2h?.como, 'Trocar a tela com a manutenção');
  assert.equal(regerada.plano5w2h?.quantoCusta, 250);
  assert.match(regerada.plano5w2h?.porQue ?? '', /Encerrar a não conformidade/);
  assert.equal(regerada.plano5w2h?.origem, 'manual');
});

test('espelhos: editar ação/prazo/responsável reflete no 5W2H; sem plano não inventa', () => {
  const comPlano = aplicar5w2hAutomatico(nc(), CTX);
  const editada = sincronizarEspelhos5w2h({
    ...comPlano,
    acaoCorretiva: 'Outra ação',
    prazo: '2026-12-25',
    responsavel: 'Maria',
  });
  assert.equal(editada.plano5w2h?.oQue, 'Outra ação');
  assert.equal(editada.plano5w2h?.quando, '2026-12-25');
  assert.equal(editada.plano5w2h?.quem, 'Maria');
  assert.equal(editada.plano5w2h?.origem, 'manual');
  assert.equal(sincronizarEspelhos5w2h(nc()).plano5w2h, null);
});

test('parseValorBRL: formatos pt-BR; lixo/negativo/vazio = a estimar (null)', () => {
  assert.equal(parseValorBRL('250'), 250);
  assert.equal(parseValorBRL('250,00'), 250);
  assert.equal(parseValorBRL('1.234,56'), 1234.56);
  assert.equal(parseValorBRL('R$ 1.234,56'), 1234.56);
  assert.equal(parseValorBRL('1.234'), 1234);
  assert.equal(parseValorBRL('250.00'), 250);
  assert.equal(parseValorBRL('0'), 0); // sem custo é valor válido
  assert.equal(parseValorBRL(''), null);
  assert.equal(parseValorBRL('a estimar'), null);
  assert.equal(parseValorBRL('-10'), null);
  assert.equal(parseValorBRL('12,345'), null);
});

test('linhas5w2h: pendência sai como a definir/a estimar; sem plano, sem linhas', () => {
  const linhas = linhas5w2h(aplicar5w2hAutomatico(nc(), CTX).plano5w2h);
  assert.equal(linhas.length, 7);
  assert.match(linhas[3], /Quando: 11\/01\/2027/);
  assert.match(linhas[4], /Quem: a definir/);
  assert.match(linhas[5], /Como: a definir/);
  assert.match(linhas[6], /Quanto custa: a estimar/);
  assert.deepEqual(linhas5w2h(null), []);
  const completa = atualizarCampo5w2h(aplicar5w2hAutomatico(nc(), CTX), {
    quem: 'Carlos',
    como: 'Trocar a tela',
    quantoCusta: 1234.56,
  });
  assert.match(linhas5w2h(completa.plano5w2h)[6], /R\$\s?1\.234,56/);
});

test('normalizarPlano5w2h/normalizarNc: lixo do JSONB vira null; legado sem plano = null', () => {
  assert.equal(normalizarPlano5w2h(null), null);
  assert.equal(normalizarPlano5w2h('texto'), null);
  const sujo = normalizarPlano5w2h({
    oQue: '  Trocar  ',
    quando: 'lixo',
    quantoCusta: -5,
    origem: 'inventado',
  });
  assert.equal(sujo?.oQue, 'Trocar');
  assert.equal(sujo?.quando, null);
  assert.equal(sujo?.quantoCusta, null);
  assert.equal(sujo?.origem, null);
  assert.equal(normalizarNc(nc()).plano5w2h, null);
  assert.equal(
    normalizarNc(aplicar5w2hAutomatico(nc(), CTX)).plano5w2h?.origem,
    'automatico'
  );
});

test('checklist: rascunho nasce com 5W2H e desmarcar remove só o intocado automático', () => {
  const item = {
    id: 'it-1',
    setor: 'Recebimento',
    descricao: 'Tela com rasgo',
    situacao: 'NC' as const,
    obs: null,
  };
  const [rascunho] = sincronizarNcsDoChecklist([item], [], () => 'nc-r', CTX);
  assert.equal(rascunho.plano5w2h?.origem, 'automatico');
  assert.equal(rascunho.prazo, '2027-01-11');
  // Só automático = intocado: desmarcar remove.
  assert.equal(removerRascunhoIntocadoDoItem([rascunho], item).length, 0);
  // Edição manual do 5W2H = trabalhada: fica.
  const trabalhada = atualizarCampo5w2h(rascunho, { como: 'Trocar a tela' });
  assert.equal(removerRascunhoIntocadoDoItem([trabalhada], item).length, 1);
  // Ação divergente do espelho automático = trabalhada: fica.
  const divergente = { ...rascunho, acaoCorretiva: 'Outra coisa' };
  assert.equal(removerRascunhoIntocadoDoItem([divergente], item).length, 1);
});

test('relatório da visita: plano 5W2H entra no texto da NC; legado sem plano não ganha texto', () => {
  const comPlano = aplicar5w2hAutomatico(nc(), CTX);
  const [entrada] = buildVisitaNcReportEntries({ itens: [], temps: [], ncs: [comPlano] });
  assert.match(entrada.planoAcao, /Plano 5W2H:/);
  assert.match(entrada.planoAcao, /Quanto custa: a estimar/);
  const [legada] = buildVisitaNcReportEntries({ itens: [], temps: [], ncs: [nc()] });
  assert.doesNotMatch(legada.planoAcao, /5W2H/);
});

// ---------------------------------------------------------------------------
// Assinatura / recusa / ausência
// ---------------------------------------------------------------------------

function assinatura(sobrescrever: Partial<VisitaAssinatura> = {}): VisitaAssinatura {
  return {
    situacao: 'assinada',
    nome: 'Fulana de Tal',
    cargo: 'Proprietária',
    em: '2026-12-12',
    motivo: null,
    testemunha: null,
    registradoPor: null,
    ...sobrescrever,
  };
}

test('validarAssinaturaVisita: assinada exige quem; recusa exige quem+motivo; ausência exige motivo', () => {
  assert.deepEqual(validarAssinaturaVisita(null), []); // não registrada é válido
  assert.deepEqual(validarAssinaturaVisita(assinatura()), []);
  assert.match(validarAssinaturaVisita(assinatura({ nome: null }))[0], /quem assinou/);
  assert.match(
    validarAssinaturaVisita(assinatura({ situacao: 'recusada', motivo: null }))[0],
    /motivo da recusa/
  );
  assert.match(
    validarAssinaturaVisita(
      assinatura({ situacao: 'recusada', nome: null, motivo: 'Não quis' })
    )[0],
    /quem recusou/
  );
  assert.deepEqual(
    validarAssinaturaVisita(
      assinatura({ situacao: 'recusada', motivo: 'Só assina com o contador' })
    ),
    []
  );
  assert.match(
    validarAssinaturaVisita(assinatura({ situacao: 'ausente', nome: null, motivo: null }))[0],
    /ausência/
  );
  assert.deepEqual(
    validarAssinaturaVisita(
      assinatura({ situacao: 'ausente', nome: null, motivo: 'Proprietária viajando' })
    ),
    []
  );
  assert.match(validarAssinaturaVisita(assinatura({ em: '' }))[0], /data do registro/);
});

test('avisos + rótulo: recusa sem testemunha avisa; sem registro nunca vira assinada', () => {
  const recusa = assinatura({ situacao: 'recusada', motivo: 'Não quis assinar' });
  assert.equal(avisosAssinaturaVisita(recusa).length, 1);
  assert.deepEqual(
    avisosAssinaturaVisita({ ...recusa, testemunha: 'Atendente Maria' }),
    []
  );
  assert.equal(rotuloAssinaturaVisita(null), 'Assinatura não registrada');
  assert.match(rotuloAssinaturaVisita(assinatura()), /Assinada por Fulana de Tal \(Proprietária\) em 12\/12\/2026/);
  assert.match(
    rotuloAssinaturaVisita({ ...recusa, testemunha: 'Maria' }),
    /Assinatura recusada por Fulana de Tal .*motivo: Não quis assinar · testemunha: Maria/
  );
  assert.match(
    rotuloAssinaturaVisita(
      assinatura({ situacao: 'ausente', nome: null, motivo: 'Viajando' })
    ),
    /Responsável ausente em 12\/12\/2026 — Viajando/
  );
});

test('normalizarAssinaturaVisita: situação/data inválidas = não registrada', () => {
  assert.equal(normalizarAssinaturaVisita(null), null);
  assert.equal(normalizarAssinaturaVisita({ situacao: 'ok', em: '2026-12-12' }), null);
  assert.equal(normalizarAssinaturaVisita({ situacao: 'assinada', em: 'lixo' }), null);
  assert.equal(
    normalizarAssinaturaVisita({ situacao: 'recusada', em: '2026-12-12', nome: '  Ana ' })
      ?.nome,
    'Ana'
  );
});

test('mappers visita: assinatura só entra na linha quando registrada (pré-059 segue válido)', () => {
  const visita: Visita = {
    id: 'v-1',
    estabId: 'estab-a',
    data: '2026-12-12',
    tipo: 'Rotina',
    status: 'Concluída',
    itens: [],
    nc: 0,
    ncs: [],
    temps: [],
    setores: [],
    obs: null,
    pct: 100,
    assinatura: null,
    criadoEm: '2026-12-12T00:00:00.000Z',
    atualizadoEm: '2026-12-12T00:00:00.000Z',
  };
  assert.equal('assinatura' in mapVisitaAppToRow(visita), false);
  const comRecusa = {
    ...visita,
    assinatura: assinatura({ situacao: 'recusada' as const, motivo: 'Não quis' }),
  };
  const row = mapVisitaAppToRow(comRecusa);
  assert.equal(row.assinatura?.situacao, 'recusada');
  assert.equal(mapVisitaRowToApp(row).assinatura?.motivo, 'Não quis');
  // Linha antiga sem a coluna → null, nunca presumir assinatura.
  const { assinatura: _sem, ...rowLegada } = row;
  assert.equal(mapVisitaRowToApp(rowLegada).assinatura, null);
});

test('ehErroColunaAssinaturaAusente: 42703/PGRST204 citando a coluna; outro erro não', () => {
  assert.equal(
    ehErroColunaAssinaturaAusente({
      code: 'PGRST204',
      message: "Could not find the 'assinatura' column of 'visitas' in the schema cache",
    }),
    true
  );
  assert.equal(
    ehErroColunaAssinaturaAusente({
      code: '42703',
      message: 'column visitas.assinatura does not exist',
    }),
    true
  );
  assert.equal(
    ehErroColunaAssinaturaAusente({ code: '42703', message: 'column visitas.outra does not exist' }),
    false
  );
  assert.equal(
    ehErroColunaAssinaturaAusente({ code: '42501', message: 'permission denied' }),
    false
  );
  assert.equal(ehErroColunaAssinaturaAusente(null), false);
});

test('pacote pós-visita: sem ciência registrada é pendência; recusa registrada não é', () => {
  const base: Visita = {
    id: 'v-1',
    estabId: 'estab-a',
    data: '2026-12-12',
    tipo: 'Rotina',
    status: 'Concluída',
    itens: [],
    nc: 0,
    ncs: [],
    temps: [],
    setores: [],
    obs: null,
    pct: 100,
    assinatura: null,
    criadoEm: '2026-12-12T00:00:00.000Z',
    atualizadoEm: '2026-12-12T00:00:00.000Z',
  };
  const semRegistro = montarPacotePosVisita({
    estab: { id: 'estab-a', nome: 'Cliente A' },
    visita: base,
    hoje: '2026-12-12',
  });
  assert.equal(semRegistro.completo, false);
  assert.ok(semRegistro.pendencias.some((p) => p.includes('não registrada')));
  assert.equal(
    semRegistro.itens.find((i) => i.chave === 'assinatura')?.estado,
    'pendente'
  );

  const comRecusa = montarPacotePosVisita({
    estab: { id: 'estab-a', nome: 'Cliente A' },
    visita: {
      ...base,
      assinatura: assinatura({
        situacao: 'recusada',
        motivo: 'Só assina com o contador',
        testemunha: 'Maria',
      }),
    },
    hoje: '2026-12-12',
  });
  assert.equal(comRecusa.completo, true);
  assert.match(comRecusa.assinaturaRotulo, /Assinatura recusada/);
  assert.match(comRecusa.manifestoTexto, /Assinatura\/ciência: Assinatura recusada/);
  assert.match(comRecusa.textoCliente, /Ciência do estabelecimento: Assinatura recusada/);
});

test('pacote pós-visita: 5W2H incompleto vira pendência específica (sem duplicar ação/prazo)', () => {
  const visita: Visita = {
    id: 'v-1',
    estabId: 'estab-a',
    data: '2026-12-12',
    tipo: 'Rotina',
    status: 'Concluída',
    itens: [],
    nc: 1,
    ncs: [aplicar5w2hAutomatico(nc({ responsavel: 'Carlos' }), CTX)],
    temps: [],
    setores: [],
    obs: null,
    pct: 90,
    assinatura: assinatura(),
    criadoEm: '2026-12-12T00:00:00.000Z',
    atualizadoEm: '2026-12-12T00:00:00.000Z',
  };
  const pacote = montarPacotePosVisita({
    estab: { id: 'estab-a', nome: 'Cliente A' },
    visita,
    hoje: '2026-12-12',
  });
  const pendencia5w2h = pacote.pendencias.find((p) => p.includes('5W2H incompleto'));
  assert.ok(pendencia5w2h);
  assert.match(pendencia5w2h, /como, quanto custa \(a estimar\)/);
  assert.match(pacote.manifestoTexto, /Plano 5W2H:/);
});
