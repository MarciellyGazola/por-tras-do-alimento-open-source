// Onda §79 frente C — simulador público da landing (sem login).
//
// Mostra só faixa de referência (simuladorPublicoLogic) e transforma
// o interesse em lead LOCAL: nada é enviado para servidor. O registro
// fica no navegador da pessoa e ela decide mandar a mensagem pronta
// pelo WhatsApp/e-mail autorizado. Quem fia a landing pode receber o
// lead via onLead (ex.: guardar junto das propostas quando houver
// portal) — sem isso, o comportamento padrão já funciona sozinho.
import { useMemo, useState } from 'react';
import { Calculator, CheckCircle2, Copy, Mail, MessageCircle, RotateCcw } from 'lucide-react';
import {
  CHAVE_LEADS_LOCAL,
  LIMITE_MENSAGEM_LEAD,
  PORTES_PUBLICOS,
  SEGMENTOS_PUBLICOS,
  SERVICOS_PUBLICOS,
  TEXTOS_SIMULADOR_PUBLICO,
  criarLeadLocal,
  estimarFaixaPublica,
  linkEmailLead,
  linkWhatsAppLead,
  montarMensagemLead,
  rotulosItensPontuais,
  type LeadPublico,
  type PortePublico,
  type SegmentoPublico,
  type ServicoPublico,
} from '../services/simuladorPublicoLogic';

export interface SimuladorPublicoProps {
  /** Recebe o lead validado; opcional (padrão: só registro local). */
  onLead?: (lead: LeadPublico) => void;
}

const inputCls =
  'mt-1 w-full rounded-lg border border-[#D8D2C4] bg-white px-3 py-2.5 text-base text-[#1A1A18]';
const rotuloCls = 'block text-sm font-medium text-[#1B3A2E]';

function guardarLeadLocal(lead: LeadPublico): void {
  try {
    const bruto = window.localStorage.getItem(CHAVE_LEADS_LOCAL);
    const lista: unknown = bruto ? JSON.parse(bruto) : [];
    const corte = Date.now() - 90 * 24 * 60 * 60 * 1000;
    const leads = (Array.isArray(lista) ? lista : []).filter(
      (l) => typeof l?.criadoEm === 'string' && Date.parse(l.criadoEm) > corte,
    );
    leads.push(lead);
    while (leads.length > 50) leads.shift();
    window.localStorage.setItem(CHAVE_LEADS_LOCAL, JSON.stringify(leads));
  } catch {
    // Navegador sem armazenamento: o lead segue pelos links de contato.
  }
}

export function SimuladorPublico({ onLead }: SimuladorPublicoProps) {
  const [segmento, setSegmento] = useState<SegmentoPublico>('mercado-varejo');
  const [porte, setPorte] = useState<PortePublico>('pequeno');
  const [visitasMes, setVisitasMes] = useState(1);
  const [servicos, setServicos] = useState<ServicoPublico[]>(['responsabilidade-tecnica']);
  const [nome, setNome] = useState('');
  const [contato, setContato] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [consentimento, setConsentimento] = useState(false);
  const [erros, setErros] = useState<string[]>([]);
  const [leadEnviado, setLeadEnviado] = useState<LeadPublico | null>(null);
  const [estadoCopia, setEstadoCopia] = useState<'idle' | 'ok' | 'erro'>('idle');

  const estimativa = useMemo(
    () => estimarFaixaPublica({ segmento, porte, visitasMes, servicos }),
    [segmento, porte, visitasMes, servicos],
  );

  const alternarServico = (id: ServicoPublico) =>
    setServicos((atuais) =>
      atuais.includes(id) ? atuais.filter((s) => s !== id) : [...atuais, id],
    );

  const registrar = () => {
    const resultado = criarLeadLocal(
      {
        nome,
        contato,
        segmento,
        mensagem,
        consentimento,
        simulacao: { segmento, porte, visitasMes, servicos },
      },
      new Date().toISOString(),
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `lead-${Date.now()}`,
    );
    if (!resultado.ok) {
      setErros(resultado.erros);
      return;
    }
    setErros([]);
    guardarLeadLocal(resultado.lead);
    onLead?.(resultado.lead);
    setLeadEnviado(resultado.lead);
    // §106: solicitação de proposta por e-mail — abre o e-mail da
    // pessoa já preenchido para a Marcielly (zero custo, sem servidor,
    // nada publicado). Ela só confere e envia.
    window.location.href = linkEmailLead(resultado.lead);
  };

  if (leadEnviado) {
    const copiarSolicitacao = async () => {
      try {
        await navigator.clipboard.writeText(montarMensagemLead(leadEnviado));
        setEstadoCopia('ok');
      } catch {
        // §108: falha de cópia aparece na tela (antes era silenciosa e
        // indistinguível de "ainda não copiei").
        setEstadoCopia('erro');
      }
    };
    const pontuais = leadEnviado.estimativa ? rotulosItensPontuais(leadEnviado.estimativa) : [];
    return (
      <section className="rounded-2xl border border-[#E8D5CC] bg-white p-6 shadow-sm">
        <CheckCircle2 className="h-10 w-10 text-[#2F5240]" aria-hidden />
        <h3 className="mt-3 text-xl font-semibold text-[#1B3A2E]">Falta um toque: enviar</h3>
        <p className="mt-2 text-base text-[#1A1A18]">
          {leadEnviado.nome}, sua simulação ficou pronta:{' '}
          <strong>{leadEnviado.estimativa?.faixaFormatada}</strong> como faixa de referência.
        </p>
        <p className="mt-2 text-sm text-[#6E5E52]">{TEXTOS_SIMULADOR_PUBLICO.avisoEstimativa}</p>
        {pontuais.length > 0 && (
          <p className="mt-2 text-sm text-[#1A1A18]">
            Orçados à parte, após o diagnóstico: <strong>{pontuais.join(' · ')}</strong>
          </p>
        )}
        <p className="mt-4 text-base text-[#1A1A18]">
          Abrimos seu aplicativo de e-mail com a solicitação preenchida para a
          Marcielly — confira e toque em enviar para ela receber. Se o e-mail
          não abriu (comum em computador sem aplicativo de e-mail configurado),
          envie pelo WhatsApp ou copie a solicitação e cole onde preferir:
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <a
            href={linkEmailLead(leadEnviado)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#1B3A2E] px-4 py-3 font-semibold text-white"
          >
            <Mail className="h-5 w-5" aria-hidden /> Abrir e-mail preenchido
          </a>
          <a
            href={linkWhatsAppLead(leadEnviado)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#1B3A2E] px-4 py-3 font-medium text-[#1B3A2E]"
          >
            <MessageCircle className="h-5 w-5" aria-hidden /> Enviar pelo WhatsApp
          </a>
          <button
            type="button"
            onClick={copiarSolicitacao}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-[#1B3A2E] px-4 py-3 font-medium text-[#1B3A2E]"
          >
            <Copy className="h-5 w-5" aria-hidden /> {estadoCopia === 'ok' ? 'Solicitação copiada' : 'Copiar solicitação'}
          </button>
        </div>
        {estadoCopia === 'erro' && (
          <p className="mt-3 text-sm text-red-900" role="alert">
            Não foi possível copiar automaticamente neste aparelho. Use o
            e-mail ou o WhatsApp acima — a solicitação já vai preenchida.
          </p>
        )}
        <p className="mt-3 text-sm text-[#6E5E52]">
          A solicitação só chega à Marcielly depois desse envio — ela responde
          pelo contato que você informou.
        </p>
        {/* §108: sem isto a pessoa ficava presa nesta tela; voltar mantém
            tudo o que ela preencheu para corrigir ou simular de novo. */}
        <button
          type="button"
          onClick={() => {
            setLeadEnviado(null);
            setEstadoCopia('idle');
          }}
          className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-lg px-3 py-2 font-medium text-[#1B3A2E] underline decoration-[#CDA08C] underline-offset-2"
        >
          <RotateCcw className="h-5 w-5" aria-hidden /> Corrigir dados ou fazer nova simulação
        </button>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-[#E8D5CC] bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <Calculator className="h-7 w-7 text-[#8A5641]" aria-hidden />
        <h3 className="text-xl font-semibold text-[#1B3A2E]">
          {TEXTOS_SIMULADOR_PUBLICO.titulo}
        </h3>
      </div>
      <p className="mt-2 text-base text-[#1A1A18]">{TEXTOS_SIMULADOR_PUBLICO.introducao}</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className={rotuloCls}>
          Segmento do estabelecimento
          <select
            className={inputCls}
            value={segmento}
            onChange={(e) => setSegmento(e.target.value as SegmentoPublico)}
          >
            {SEGMENTOS_PUBLICOS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.rotulo}
              </option>
            ))}
          </select>
        </label>
        <label className={rotuloCls}>
          Visitas por mês
          <select
            className={inputCls}
            value={visitasMes}
            onChange={(e) => setVisitasMes(Number(e.target.value))}
          >
            {[1, 2, 3, 4, 6, 8].map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'visita' : 'visitas'}/mês
              </option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="mt-5">
        <legend className={rotuloCls}>Porte do estabelecimento</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {PORTES_PUBLICOS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPorte(p.id)}
              aria-pressed={porte === p.id}
              className={`min-h-[48px] rounded-lg border px-3 py-2 text-left ${
                porte === p.id
                  ? 'border-[#1B3A2E] bg-[#1B3A2E] text-white'
                  : 'border-[#D8D2C4] bg-white text-[#1A1A18]'
              }`}
            >
              <span className="block font-medium">{p.rotulo}</span>
              <span className={`block text-xs ${porte === p.id ? 'text-[#E8D5CC]' : 'text-[#6E5E52]'}`}>
                {p.detalhe}
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-5">
        <legend className={rotuloCls}>O que você procura?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {SERVICOS_PUBLICOS.map((s) => (
            <label
              key={s.id}
              className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-lg border border-[#D8D2C4] px-3 py-2.5"
            >
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 accent-[#1B3A2E]"
                checked={servicos.includes(s.id)}
                onChange={() => alternarServico(s.id)}
              />
              <span>
                <span className="block font-medium text-[#1A1A18]">{s.rotulo}</span>
                <span className="block text-xs text-[#6E5E52]">{s.detalhe}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 rounded-xl bg-[#FAF7F1] p-4" aria-live="polite">
        <p className="text-sm font-medium text-[#6E5E52]">
          {TEXTOS_SIMULADOR_PUBLICO.rotuloFaixa}
        </p>
        <p className="mt-1 text-3xl font-bold text-[#1B3A2E]">{estimativa.faixaFormatada}</p>
        <p className="mt-2 text-sm text-[#1A1A18]">{estimativa.aviso}</p>
        {estimativa.itensPontuais.length > 0 && (
          <p className="mt-1 text-sm text-[#6E5E52]">
            {TEXTOS_SIMULADOR_PUBLICO.avisoPontuais}{' '}
            <span className="font-medium text-[#1B3A2E]">
              {rotulosItensPontuais(estimativa).join(' · ')}
            </span>
          </p>
        )}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className={rotuloCls}>
          Seu nome
          <input
            className={inputCls}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            autoComplete="name"
            placeholder="Nome e sobrenome"
          />
        </label>
        <label className={rotuloCls}>
          WhatsApp ou e-mail para retorno
          <input
            className={inputCls}
            value={contato}
            onChange={(e) => setContato(e.target.value)}
            autoComplete="email"
            inputMode="email"
            placeholder="(55) 99999-0000 ou voce@empresa.com.br"
          />
        </label>
      </div>
      <label className={`${rotuloCls} mt-4`}>
        Mensagem (opcional)
        <textarea
          className={inputCls}
          value={mensagem}
          onChange={(e) => setMensagem(e.target.value)}
          rows={3}
          maxLength={LIMITE_MENSAGEM_LEAD}
          placeholder="Conte um pouco do seu estabelecimento e do que você precisa."
        />
        <span className="mt-1 block text-right text-xs text-[#6E5E52]" aria-live="polite">
          {mensagem.length}/{LIMITE_MENSAGEM_LEAD}
        </span>
      </label>
      <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm text-[#1A1A18]">
        <input
          type="checkbox"
          className="mt-0.5 h-5 w-5 accent-[#1B3A2E]"
          checked={consentimento}
          onChange={(e) => setConsentimento(e.target.checked)}
        />
        <span>{TEXTOS_SIMULADOR_PUBLICO.consentimento}</span>
      </label>
      <p className="mt-2 text-xs text-[#6E5E52]">{TEXTOS_SIMULADOR_PUBLICO.privacidade}</p>

      {erros.length > 0 && (
        <ul className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-900" role="alert">
          {erros.map((erro) => (
            <li key={erro}>{erro}</li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={registrar}
        className="mt-5 min-h-[48px] w-full rounded-lg bg-[#1B3A2E] px-4 py-3 text-base font-semibold text-white sm:w-auto"
      >
        Solicitar proposta por e-mail
      </button>
    </section>
  );
}
