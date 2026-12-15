import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { LandingPage } from '../pages/LandingPage';
import { SimuladorPublico } from './SimuladorPublico';
import { QrEquipamentoEtiqueta } from './QrEquipamentoEtiqueta';

// Onda §79 frente C — smoke de renderização da landing pública, do
// simulador e da etiqueta QR (mesmo padrão dos smokes §59: SSR sem
// nova dependência; interação não é coberta aqui).

function textoCorrido(html: string): string {
  return html.replace(/<!-- -->/g, '');
}

test('§79 landing renderiza portfólio resumido, contato e simulador', () => {
  const html = textoCorrido(renderToString(createElement(LandingPage, {})));
  assert.match(html, /Marcielly Borba Gazola/);
  assert.match(html, /CRMV-RS 25629/);
  assert.match(html, /Responsabilidade técnica mensal/);
  assert.match(html, /Simule uma estimativa inicial/);
  assert.match(html, /Faixa de referência mensal/);
  assert.match(html, /\/mês/);
  assert.match(html, /Estimativa inicial/);
  assert.match(html, /wa\.me\/5555996763416/);
  assert.match(html, /@marcielly\.gazola/);
  // Nada de premissa interna na vitrine
  assert.doesNotMatch(html, /margem|imposto|deslocamento|custo/i);
  // §82: landing/simulador sem empresa — o sistema é dela.
  assert.doesNotMatch(html, /Quali AC/);
  // §107: narrativa segmento/dor/entrega/método/prova/FAQ na vitrine.
  assert.match(html, /véspera da fiscalização/);
  assert.match(html, /Onde costuma travar/);
  assert.match(html, /O que muda/);
  assert.match(html, /Entrega desta etapa/);
  assert.match(html, /Perguntas frequentes/);
  assert.match(html, /Não prometo aprovação/);
  // §108: navegação por âncoras para as seções da página longa.
  for (const ancora of ['#para-quem', '#como-funciona', '#servicos', '#perguntas', '#simulador']) {
    assert.match(html, new RegExp(`href="${ancora}"`));
    assert.match(html, new RegExp(`id="${ancora.slice(1)}"`));
  }
});

test('§79 simulador renderiza faixa inicial e consentimento LGPD', () => {
  const html = textoCorrido(renderToString(createElement(SimuladorPublico, {})));
  assert.match(html, /R\$\s?700 a R\$\s?1\.100 \/mês/);
  assert.match(html, /Autorizo a Marcielly a usar o nome e o contato/);
  assert.match(html, /nada é enviado até você conferir e tocar em enviar/);
  assert.doesNotMatch(html, /Quali AC/);
  // §108: contador da mensagem visível desde o início.
  assert.match(html, /0\/1000/);
});

test('§79 etiqueta QR renderiza código, equipamento e instrução', () => {
  const html = textoCorrido(
    renderToString(
      createElement(QrEquipamentoEtiqueta, {
        baseUrl: 'https://sistema.exemplo.com.br',
        estabId: 'estab-abc123',
        equipamentoId: 'equip-xyz789',
        equipamentoNome: 'Câmara de congelados 01',
        clienteNome: 'Mercado Exemplo (demonstração)',
        setor: 'Estoque frio',
      }),
    ),
  );
  assert.match(html, /Registro de temperatura · F01/);
  assert.match(html, /Câmara de congelados 01/);
  assert.match(html, /Setor: Estoque frio/);
  assert.match(html, /Aponte a câmera do celular/);
  assert.match(html, /login ativo/);
  assert.match(html, /<svg/);
  assert.match(html, /registros=f01&amp;estab=estab-abc123&amp;equip=equip-xyz789/);
});
