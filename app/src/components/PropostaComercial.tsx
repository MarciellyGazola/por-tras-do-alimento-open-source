// Onda §79 (frente A) — documento da proposta comercial.
// Recebe a proposta já montada (propostaLogic): valores finais
// prontos, sem premissa interna e sem CPF. Impressão/PDF pelo
// navegador (window.print, padrão §69) — a integração precisa
// incluir #proposta-comercial no CSS de impressão (index.css),
// como #portfolio-documento e #auditoria-relatorio.

import { useState } from 'react';
import { Check, Copy, Printer } from 'lucide-react';
import type { PropostaMontada } from '../services/propostaLogic';
import { formatarBRL } from '../services/precificacaoLogic';
import { formatDateBR } from '../utils/date';

export interface PropostaComercialProps {
  proposta: PropostaMontada;
  /** Padrão: window.print() (PDF pelo navegador, custo zero). */
  onImprimir?: () => void;
}

function TituloSecao({ children }: { children: string }) {
  return (
    <h2 className="text-sm font-semibold tracking-[0.18em] uppercase text-[#2F5240] border-b border-[#E8D5CC] pb-2">
      {children}
    </h2>
  );
}

export function PropostaComercial({ proposta, onImprimir }: PropostaComercialProps) {
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(proposta.texto);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  };

  const { destinatario, assinatura } = proposta;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 print:hidden">
        <button
          type="button"
          onClick={() => (onImprimir ? onImprimir() : window.print())}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors"
        >
          <Printer className="w-4 h-4" />
          Imprimir / salvar em PDF
        </button>
        <button
          type="button"
          onClick={copiar}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#CDA08C] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors"
        >
          {copiado ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copiado ? 'Copiado' : 'Copiar texto'}
        </button>
      </div>

      <article
        id="proposta-comercial"
        className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] shadow-sm px-6 py-8 sm:px-10 space-y-6 text-[#1B3A2E]"
      >
        <header className="space-y-1 border-b border-[#E8D5CC] pb-4">
          <p className="text-xs tracking-wide text-[#B07A63] font-medium uppercase">
            {assinatura.empresa ?? 'Assessoria em alimentos'}
          </p>
          <h1 className="text-3xl font-semibold">Proposta comercial</h1>
          <p className="text-sm text-[#6E5E52]">
            Para: {destinatario.nome}
            {destinatario.empresa ? ` — ${destinatario.empresa}` : ''}
            {destinatario.cidade ? ` (${destinatario.cidade})` : ''}
          </p>
          <p className="text-sm text-[#6E5E52]">
            Data: {formatDateBR(proposta.dataEmissao)} · Válida até{' '}
            {formatDateBR(proposta.validadeAte)}
          </p>
        </header>

        <p className="text-sm leading-relaxed">{proposta.apresentacao}</p>

        {proposta.servicos.length > 0 && (
          <section className="space-y-3">
            <TituloSecao>Serviços</TituloSecao>
            <ul className="space-y-2 text-sm">
              {proposta.servicos.map((servico) => (
                <li key={servico.titulo}>
                  <span className="font-medium">{servico.titulo}</span>
                  {servico.descricao ? (
                    <span className="text-[#6E5E52]"> — {servico.descricao}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="space-y-3">
          <TituloSecao>Escopo</TituloSecao>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            {proposta.escopo.map((linha) => (
              <li key={linha}>{linha}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <TituloSecao>Investimento</TituloSecao>
          <table className="w-full text-sm">
            <tbody>
              {proposta.itens.map((item) => (
                <tr key={item.titulo} className="border-b border-[#EFE4D6]">
                  <td className="py-2 pr-3">
                    <span className="font-medium">{item.titulo}</span>
                    {item.descricao ? (
                      <span className="block text-xs text-[#6E5E52]">
                        {item.descricao}
                      </span>
                    ) : null}
                    {item.quantidade !== 1 ? (
                      <span className="block text-xs text-[#6E5E52]">
                        {item.quantidade} × {formatarBRL(item.valorUnitario)}
                      </span>
                    ) : null}
                  </td>
                  <td className="py-2 text-right font-medium whitespace-nowrap">
                    {item.rotuloValor}
                  </td>
                </tr>
              ))}
              {proposta.totalUnico > 0 && (
                <tr className="font-semibold">
                  <td className="py-2 pr-3">Total único</td>
                  <td className="py-2 text-right whitespace-nowrap">
                    {formatarBRL(proposta.totalUnico)}
                  </td>
                </tr>
              )}
              {proposta.totalMensal > 0 && (
                <tr className="font-semibold">
                  <td className="py-2 pr-3">Total mensal</td>
                  <td className="py-2 text-right whitespace-nowrap">
                    {formatarBRL(proposta.totalMensal)}/mês
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <section className="space-y-3">
          <TituloSecao>Condições</TituloSecao>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            {proposta.condicoes.map((linha) => (
              <li key={linha}>{linha}</li>
            ))}
          </ul>
        </section>

        {proposta.observacoes && (
          <section className="space-y-3">
            <TituloSecao>Observações</TituloSecao>
            <p className="text-sm leading-relaxed">{proposta.observacoes}</p>
          </section>
        )}

        {/* §104: bloco de aceite com a validade — o cliente assina a
            proposta que recebeu, nos valores/escopo descritos. */}
        <section className="space-y-3">
          <TituloSecao>Aceite</TituloSecao>
          <p className="text-sm leading-relaxed">
            Aceito esta proposta, válida até {formatDateBR(proposta.validadeAte)},
            nos valores e no escopo descritos acima.
          </p>
          <div className="grid gap-6 pt-6 text-sm sm:grid-cols-2">
            <p className="border-t border-[#1B3A2E] pt-1">Nome</p>
            <p className="border-t border-[#1B3A2E] pt-1">Assinatura e data</p>
          </div>
        </section>

        <footer className="pt-4 border-t border-[#E8D5CC] text-sm space-y-0.5">
          <p className="text-[#6E5E52]">Atenciosamente,</p>
          <p className="font-semibold pt-4">{assinatura.nome}</p>
          <p>{assinatura.titulo}</p>
          <p>{assinatura.registro}</p>
          {assinatura.empresa && <p>{assinatura.empresa}</p>}
          <p className="text-[#6E5E52]">
            {assinatura.cidade} · {assinatura.telefone} · {assinatura.email} ·{' '}
            {assinatura.instagram}
          </p>
        </footer>
      </article>
    </div>
  );
}
