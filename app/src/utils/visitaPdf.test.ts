// Testes do PDF de visita técnica (polimento de documentos).
// Rodam em Node puro: o fetch é mockado para 404 (sem fontes Liberation
// Serif nem logo — cai para a fonte 'times' e sem logo, como no fallback
// do navegador) e o PDF é lido com o build legacy do pdfjs-dist.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { deveOferecerPdfAoConcluir, generateVisitaPdfBlobUrl } from './visitaPdf';
import type { Estab, Visita } from '../types/domain';

const ESTAB: Estab = {
  id: 'estab-teste',
  nome: 'Mercado Teste',
  razao: 'Teste Alimentos Ltda',
  cnpj: '00.000.000/0001-00',
  segmento: 'Mercado',
  cidade: 'Frederico Westphalen',
  endereco: 'Rua Teste, 100',
  responsavel: 'Fulana de Tal',
  contato: '(55) 90000-0000',
  situacao: 'Ativo',
  arquivado: false,
  arquivadoEm: null,
  obs: null,
  criadoEm: '2026-12-01T00:00:00.000Z',
  atualizadoEm: '2026-12-01T00:00:00.000Z',
};

function visitaBase(sobrescrever: Partial<Visita>): Visita {
  return {
    id: 'visita-teste',
    estabId: ESTAB.id,
    data: '2026-12-10',
    tipo: 'Rotina',
    status: 'Concluída',
    itens: [],
    nc: 0,
    ncs: [],
    temps: [],
    setores: ['Setor 0'],
    obs: null,
    pct: 100,
    criadoEm: '2026-12-10T00:00:00.000Z',
    atualizadoEm: '2026-12-10T00:00:00.000Z',
    ...sobrescrever,
  };
}

/** Gera o PDF com fetch mockado e devolve o texto de cada página. */
async function textosPorPagina(visita: Visita): Promise<string[]> {
  const fetchOriginal = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response('não encontrado', { status: 404 })) as typeof fetch;
  try {
    const { url } = await generateVisitaPdfBlobUrl(visita, ESTAB);
    // O fetch da blob URL precisa do fetch real — restaura antes de ler.
    globalThis.fetch = fetchOriginal;
    const blob = await fetch(url).then((r) => r.blob());
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
    const paginas: string[] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      paginas.push(content.items.map((it) => ('str' in it ? it.str : '')).join(' '));
    }
    return paginas;
  } finally {
    globalThis.fetch = fetchOriginal;
  }
}

test('PDF de visita repete o cabeçalho em todas as páginas e numera o rodapé', async () => {
  const obsLonga = Array.from(
    { length: 60 },
    (_, i) =>
      `Observação técnica número ${i + 1}: verificar a higienização das superfícies, a temperatura das câmaras frias e o controle de pragas.`,
  ).join(' ');
  const visita = visitaBase({
    itens: Array.from({ length: 40 }, (_, i) => ({
      id: `item-${i}`,
      setor: `Setor ${i % 4}`,
      descricao: `Item verificado número ${i + 1} de boas práticas de fabricação`,
      situacao: i % 5 === 0 ? ('NC' as const) : ('C' as const),
      obs: i % 5 === 0 ? 'Corrigir até a próxima visita.' : null,
    })),
    nc: 8,
    setores: ['Setor 0', 'Setor 1', 'Setor 2', 'Setor 3'],
    obs: obsLonga,
    pct: 80,
  });

  const paginas = await textosPorPagina(visita);
  assert.ok(paginas.length >= 3, `relatório longo pagina (${paginas.length} páginas)`);

  // Defeito 10: o cabeçalho (faixa + título) se repete em todas as páginas.
  for (const [indice, texto] of paginas.entries()) {
    assert.ok(
      texto.includes('RELATÓRIO DE VISITA TÉCNICA'),
      `página ${indice + 1} tem o cabeçalho`,
    );
    assert.ok(
      texto.includes(`Página ${indice + 1} de ${paginas.length}`),
      `página ${indice + 1} tem o rodapé numerado`,
    );
  }

  // Defeito 9: as observações longas saem completas (nada perdido no
  // rodapé) e o bloco de assinaturas sai na última página.
  const textoCompleto = paginas.join('\n');
  assert.ok(textoCompleto.includes('Observação técnica número 60'));
  assert.ok(paginas[paginas.length - 1].includes('Marcielly Borba Gazola'));
  assert.ok(paginas[paginas.length - 1].includes('Fulana de Tal'));
});

test('PDF de visita curta tem uma página com cabeçalho e rodapé', async () => {
  const paginas = await textosPorPagina(visitaBase({ obs: 'Visita de rotina sem pendências.' }));
  assert.equal(paginas.length, 1);
  assert.ok(paginas[0].includes('RELATÓRIO DE VISITA TÉCNICA'));
  assert.ok(paginas[0].includes('Página 1 de 1'));
  assert.ok(paginas[0].includes('Visita de rotina sem pendências.'));
});

test('PDF com assinatura recusada: registro no bloco de ciência e testemunha na linha', async () => {
  const paginas = await textosPorPagina(
    visitaBase({
      assinatura: {
        situacao: 'recusada',
        nome: 'Fulana de Tal',
        cargo: 'Proprietária',
        em: '2026-12-10',
        motivo: 'Só assina após falar com o contador',
        testemunha: 'Atendente Maria',
        registradoPor: null,
      },
    })
  );
  const texto = paginas.join('\n');
  assert.ok(texto.includes('assinatura recusada (registro da RT)'));
  assert.ok(texto.includes('Assinatura recusada por Fulana de Tal'));
  assert.ok(texto.includes('Só assina após falar com o contador'));
  // Quem assina à direita é a testemunha — nunca a recusante como se
  // tivesse assinado.
  assert.ok(texto.includes('Atendente Maria'));
  assert.ok(texto.includes('Testemunha do registro de recusa'));
});

test('PDF assinado e com 5W2H: ciência registrada e plano na seção de NCs', async () => {
  const paginas = await textosPorPagina(
    visitaBase({
      nc: 1,
      ncs: [
        {
          id: 'nc-1',
          setor: 'Recebimento',
          descricao: 'Tela da janela com rasgo',
          acaoCorretiva: 'Trocar a tela',
          prazo: '2027-01-11',
          responsavel: 'Carlos',
          plano5w2h: {
            oQue: 'Trocar a tela',
            porQue: 'Evitar entrada de pragas',
            onde: 'Recebimento — Mercado Teste',
            quando: '2027-01-11',
            quem: 'Carlos',
            como: null,
            quantoCusta: null,
            origem: 'automatico',
            geradoEm: '2026-12-10',
          },
        },
      ],
      assinatura: {
        situacao: 'assinada',
        nome: 'Fulana de Tal',
        cargo: 'Proprietária',
        em: '2026-12-10',
        motivo: null,
        testemunha: null,
        registradoPor: null,
      },
    })
  );
  const texto = paginas.join('\n');
  assert.ok(texto.includes('Plano 5W2H'));
  assert.ok(texto.includes('Quanto custa: a estimar'));
  assert.ok(texto.includes('Assinada por Fulana de Tal'));
  assert.ok(texto.includes('assinado em 10/12/2026'));
});

test('deveOferecerPdfAoConcluir: só na transição para Concluída', () => {
  // Visita nova já criada como concluída: oferece.
  assert.equal(deveOferecerPdfAoConcluir(null, 'Concluída'), true);
  // Rascunho → Concluída: oferece (o momento da conclusão).
  assert.equal(deveOferecerPdfAoConcluir('Rascunho', 'Concluída'), true);
  // Já concluída e editada de novo: não reabre o PDF.
  assert.equal(deveOferecerPdfAoConcluir('Concluída', 'Concluída'), false);
  // Rascunho salvo como rascunho: nunca oferece.
  assert.equal(deveOferecerPdfAoConcluir(null, 'Rascunho'), false);
  assert.equal(deveOferecerPdfAoConcluir('Rascunho', 'Rascunho'), false);
});
