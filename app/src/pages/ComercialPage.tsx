// Onda §79 — Comercial: proposta automática + alerta de vencimento
// ao cliente. Nada é enviado automaticamente: a RT revisa, copia ou
// abre o WhatsApp/e-mail pré-preenchido e envia ela mesma.

import { useMemo, useState } from 'react';
import type {
  Art,
  Estab,
  Exigencia,
  OperacaoRegistro,
  Visita,
} from '../types/domain';
import { PropostaComercial } from '../components/PropostaComercial';
import { AlertaClientePanel } from '../components/AlertaClientePanel';
import {
  montarProposta,
  validarPropostaInput,
  type ItemPropostaInput,
  type PropostaInput,
} from '../services/propostaLogic';
import {
  coletarVencimentosCliente,
  montarAlertasCliente,
} from '../services/alertaClienteLogic';
import { toISODateLocal } from '../utils/date';
import type { AcaoSugerida } from '../services/alertaRotaLogic';

interface Props {
  estabs: Estab[];
  operacao: OperacaoRegistro[];
  arts: Art[];
  exigencias: Exigencia[];
  visitas: Visita[];
  /** §98 — rota de ação de 1 clique dos alertas (opcional). */
  onAcaoAlerta?: (acao: AcaoSugerida) => void;
}

export function ComercialPage({ estabs, operacao, arts, exigencias, visitas, onAcaoAlerta }: Props) {
  const hoje = toISODateLocal(new Date());
  const [clienteId, setClienteId] = useState('');
  const [nomeLivre, setNomeLivre] = useState('');
  const [empresaAssinatura, setEmpresaAssinatura] = useState('');
  const [itens, setItens] = useState<ItemPropostaInput[]>([
    { titulo: 'Responsabilidade técnica e consultoria', periodicidade: 'mensal', valor: 0 },
  ]);
  const [erro, setErro] = useState<string | null>(null);
  const [proposta, setProposta] = useState<ReturnType<typeof montarProposta> | null>(null);

  const alertas = useMemo(() => {
    const vencimentos = coletarVencimentosCliente(
      { estabs, operacao, arts, exigencias, visitas },
      hoje
    );
    const contatos: Record<string, string | null> = {};
    for (const e of estabs) contatos[e.id] = e.contato;
    return montarAlertasCliente(vencimentos, contatos);
  }, [estabs, operacao, arts, exigencias, visitas, hoje]);

  const gerar = () => {
    const cliente = estabs.find((e) => e.id === clienteId);
    const input: PropostaInput = {
      destinatario: {
        nome: cliente?.nome ?? nomeLivre.trim(),
        cidade: cliente?.cidade ?? null,
      },
      itens: itens.filter((i) => i.titulo.trim()),
      dataEmissao: hoje,
      empresaAssinatura: empresaAssinatura.trim() || null,
    };
    const problema = validarPropostaInput(input);
    if (problema) {
      setErro(problema);
      setProposta(null);
      return;
    }
    setErro(null);
    setProposta(montarProposta(input));
  };

  // §104: qualquer edição depois de gerar invalida a proposta exibida
  // — antes ela continuava na tela (imprimível/copiável) com os
  // valores antigos, mesmo com o formulário já alterado (stale).
  const invalidarProposta = () => setProposta(null);
  const atualizarItem = (idx: number, patch: Partial<ItemPropostaInput>) => {
    invalidarProposta();
    setItens((prev) => prev.map((i, j) => (j === idx ? { ...i, ...patch } : i)));
  };

  return (
    <div className="space-y-8 p-4 md:p-6">
      <header>
        <h1 className="text-2xl font-semibold">Comercial</h1>
        <p className="text-sm opacity-70">
          Proposta pronta para imprimir e mensagens de vencimento prontas para
          revisar e enviar. Nada sai daqui sem você.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Proposta comercial</h2>
        <div className="flex flex-wrap gap-2">
          <select
            className="border rounded px-2 py-2"
            value={clienteId}
            onChange={(e) => { invalidarProposta(); setClienteId(e.target.value); }}
          >
            <option value="">Cliente novo (nome livre)</option>
            {estabs.map((e) => (
              <option key={e.id} value={e.id}>{e.nome}</option>
            ))}
          </select>
          {!clienteId && (
            <input
              className="border rounded px-2 py-2"
              placeholder="Nome do estabelecimento"
              value={nomeLivre}
              onChange={(e) => { invalidarProposta(); setNomeLivre(e.target.value); }}
            />
          )}
          <input
            className="border rounded px-2 py-2"
            placeholder="Empresa na assinatura (opcional)"
            value={empresaAssinatura}
            onChange={(e) => { invalidarProposta(); setEmpresaAssinatura(e.target.value); }}
          />
        </div>
        {itens.map((item, idx) => (
          <div key={idx} className="flex flex-wrap gap-2">
            <input
              className="border rounded px-2 py-2 flex-1 min-w-52"
              value={item.titulo}
              onChange={(e) => atualizarItem(idx, { titulo: e.target.value })}
              placeholder="Serviço"
            />
            <select
              className="border rounded px-2 py-2"
              value={item.periodicidade ?? 'unico'}
              onChange={(e) =>
                atualizarItem(idx, {
                  periodicidade: e.target.value as ItemPropostaInput['periodicidade'],
                })
              }
            >
              <option value="mensal">Mensal</option>
              <option value="unico">Único</option>
            </select>
            <input
              className="border rounded px-2 py-2 w-32"
              type="number"
              min="0.01"
              step="0.01"
              value={item.valor || ''}
              onChange={(e) => atualizarItem(idx, { valor: Number(e.target.value) })}
              placeholder="Valor final R$"
            />
          </div>
        ))}
        <div className="flex gap-2">
          <button
            className="border rounded px-3 py-2"
            onClick={() => { invalidarProposta(); setItens((p) => [...p, { titulo: '', valor: 0 }]); }}
          >
            + item
          </button>
          <button className="rounded px-3 py-2 bg-emerald-800 text-white" onClick={gerar}>
            Gerar proposta
          </button>
        </div>
        {erro && <p className="text-sm text-red-700">{erro}</p>}
        {proposta && <PropostaComercial proposta={proposta} />}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Alertas de vencimento para o cliente</h2>
        <AlertaClientePanel alertas={alertas} onAcao={onAcaoAlerta} />
      </section>
    </div>
  );
}
