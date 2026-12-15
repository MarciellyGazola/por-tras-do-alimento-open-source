// Onda §79 frente C — landing pública (sem login), pronta para fiar.
//
// Conteúdo vem do portfólio (§69/§70): perfil, áreas, serviços sem
// valores, qualificações inventariadas, foto e contato autorizado —
// sem nome de cliente e sem marca de consultoria, como manda a regra
// do portfólio. O simulador mostra só faixa de referência e o lead
// fica local (ver simuladorPublicoLogic). NADA aqui publica sozinho:
// a página só entra no ar quando ela pedir (fiação no App é do
// coordenador; sugestão: rota pública antes da tela de login).
import { useState } from 'react';
import { Award, Instagram, Mail, MapPin, MessageCircle } from 'lucide-react';
import {
  AREAS_ATUACAO,
  CONTATO_RT,
  FOTOS_PORTFOLIO,
  PASSOS_PORTFOLIO,
  PERFIL_RT,
  PERGUNTAS_PORTFOLIO,
  PUBLICOS_PORTFOLIO,
  QUALIFICACOES,
  ROTULOS_PORTFOLIO,
  SERVICOS_BASE,
  montarProvas,
} from '../services/portfolioLogic';
import type { LeadPublico } from '../services/simuladorPublicoLogic';
import { SimuladorPublico } from '../components/SimuladorPublico';

export interface LandingPageProps {
  /** Recebe o lead do simulador; opcional (padrão: só registro local). */
  onLead?: (lead: LeadPublico) => void;
  /** Botão "Já sou cliente / entrar no sistema"; opcional. */
  onEntrar?: () => void;
}

export function LandingPage({ onLead, onEntrar }: LandingPageProps) {
  const [fotoVisivel, setFotoVisivel] = useState(true);

  return (
    <main className="min-h-screen bg-[#FAF7F1] text-[#1A1A18]">
      <header className="bg-[#1B3A2E] text-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center">
          {fotoVisivel && (
            <img
              src={FOTOS_PORTFOLIO.principal}
              alt={`Foto de ${PERFIL_RT.nome}`}
              onError={() => setFotoVisivel(false)}
              className="h-36 w-36 shrink-0 rounded-2xl object-cover"
            />
          )}
          <div>
            <p className="text-sm font-medium tracking-wide text-[#CDA08C]">
              Responsabilidade técnica e assessoria em alimentos
            </p>
            <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{PERFIL_RT.nome}</h1>
            <p className="mt-1 text-lg text-[#E8D5CC]">
              {PERFIL_RT.titulo} · {PERFIL_RT.registro}
            </p>
            <p className="mt-3 max-w-2xl text-xl font-semibold leading-snug">{PERFIL_RT.promessa}</p>
            <p className="mt-3 max-w-2xl text-base leading-relaxed">{PERFIL_RT.resumo}</p>
            <dl className="mt-5 grid max-w-2xl grid-cols-2 gap-3 lg:grid-cols-4">
              {montarProvas('pt').map((prova) => (
                <div key={prova.valor} className="rounded-lg bg-white/10 px-4 py-3">
                  <dt className="text-lg font-bold leading-tight">{prova.valor}</dt>
                  <dd className="mt-1 text-xs leading-relaxed text-[#E8D5CC]">{prova.rotulo}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 flex items-center gap-2 text-sm text-[#E8D5CC]">
              <MapPin className="h-4 w-4" aria-hidden /> {PERFIL_RT.cidade} e região
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href="#simulador"
                className="inline-flex min-h-[48px] items-center rounded-lg bg-white px-4 py-3 font-semibold text-[#1B3A2E]"
              >
                Simular uma estimativa
              </a>
              <a
                href={CONTATO_RT.whatsappLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-white px-4 py-3 font-medium text-white"
              >
                <MessageCircle className="h-5 w-5" aria-hidden /> Falar no WhatsApp
              </a>
              {onEntrar && (
                <button
                  type="button"
                  onClick={onEntrar}
                  className="inline-flex min-h-[48px] items-center rounded-lg px-4 py-3 font-medium text-[#E8D5CC] underline"
                >
                  Já sou cliente — entrar no sistema
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* §108: navegação por âncoras — a página é longa e quem chega pelo
          celular precisa pular direto para serviços, perguntas ou simulador. */}
      <nav aria-label="Nesta página" className="border-b border-[#E8D5CC] bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap gap-2 px-5 py-3">
          {[
            ['#para-quem', ROTULOS_PORTFOLIO.pt.paraQuem],
            ['#como-funciona', ROTULOS_PORTFOLIO.pt.comoFunciona],
            ['#servicos', 'Serviços'],
            ['#perguntas', ROTULOS_PORTFOLIO.pt.perguntas],
            ['#simulador', 'Simular estimativa'],
          ].map(([href, rotulo]) => (
            <a
              key={href}
              href={href}
              className="inline-flex min-h-[44px] items-center rounded-full border border-[#CDA08C] bg-[#FAF7F1] px-4 py-2 text-sm font-medium text-[#1B3A2E]"
            >
              {rotulo}
            </a>
          ))}
        </div>
      </nav>

      <div className="mx-auto max-w-5xl px-5 py-10">
        <section id="para-quem" aria-labelledby="para-quem-titulo" className="scroll-mt-6">
          <h2 id="para-quem-titulo" className="text-2xl font-semibold text-[#1B3A2E]">
            {ROTULOS_PORTFOLIO.pt.paraQuem}
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {PUBLICOS_PORTFOLIO.map((publico) => (
              <article key={publico.segmento} className="rounded-2xl border border-[#E8D5CC] bg-white p-4 shadow-sm space-y-2">
                <h3 className="font-semibold text-[#1B3A2E]">{publico.segmento}</h3>
                <p className="text-sm leading-relaxed text-[#6E5E52]">
                  <span className="font-semibold text-[#8A5641]">{ROTULOS_PORTFOLIO.pt.ondeTrava}: </span>
                  {publico.dor}
                </p>
                <p className="text-sm leading-relaxed">
                  <span className="font-semibold text-[#1B3A2E]">{ROTULOS_PORTFOLIO.pt.oQueEntrego}: </span>
                  {publico.entrega}
                </p>
                <p className="text-sm leading-relaxed border-t border-[#EFE4D6] pt-2">
                  <span className="font-semibold text-[#2F5240]">{ROTULOS_PORTFOLIO.pt.oQueMuda}: </span>
                  {publico.resultado}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section id="como-funciona" aria-labelledby="como-funciona-titulo" className="mt-10 scroll-mt-6">
          <h2 id="como-funciona-titulo" className="text-2xl font-semibold text-[#1B3A2E]">
            {ROTULOS_PORTFOLIO.pt.comoFunciona}
          </h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2">
            {PASSOS_PORTFOLIO.map((passo) => (
              <li key={passo.titulo} className="rounded-2xl border border-[#E8D5CC] bg-white p-4 shadow-sm space-y-2">
                <h3 className="font-semibold text-[#1B3A2E]">{passo.titulo}</h3>
                <p className="text-sm leading-relaxed">{passo.descricao}</p>
                <p className="text-sm leading-relaxed text-[#6E5E52] border-t border-[#EFE4D6] pt-2">
                  <span className="font-semibold text-[#8A5641]">{ROTULOS_PORTFOLIO.pt.entregaDoPasso}: </span>
                  {passo.entrega}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-base leading-relaxed">
            {ROTULOS_PORTFOLIO.pt.proximoPasso}{' '}
            <a href={CONTATO_RT.whatsappLink} target="_blank" rel="noreferrer" className="font-semibold text-[#1B3A2E] underline decoration-[#CDA08C] underline-offset-2">
              WhatsApp {CONTATO_RT.whatsapp}
            </a>
          </p>
        </section>

        <section id="servicos" aria-labelledby="servicos-titulo" className="mt-10 scroll-mt-6">
          <h2 id="servicos-titulo" className="text-2xl font-semibold text-[#1B3A2E]">
            Como posso ajudar o seu estabelecimento
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICOS_BASE.map((servico) => (
              <article
                key={servico.titulo}
                className="rounded-2xl border border-[#E8D5CC] bg-white p-4 shadow-sm"
              >
                <h3 className="font-semibold text-[#1B3A2E]">{servico.titulo}</h3>
                <p className="mt-1 text-sm text-[#6E5E52]">{servico.descricao}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="areas" className="mt-10">
          <h2 id="areas" className="text-2xl font-semibold text-[#1B3A2E]">
            Áreas de atuação
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {AREAS_ATUACAO.map((area) => (
              <li
                key={area}
                className="rounded-full border border-[#CDA08C] bg-[#F6ECE6] px-3 py-1.5 text-sm text-[#1B3A2E]"
              >
                {area}
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-start gap-2 text-base">
            <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#8A5641]" aria-hidden />
            <span>
              {QUALIFICACOES.totalCertificados} certificados de formação complementar (
              {QUALIFICACOES.totalHoras.toLocaleString('pt-BR')}h), além da graduação e das
              pós-graduações em andamento: {PERFIL_RT.formacao.join(' · ')}.
            </span>
          </p>
        </section>

        <section id="perguntas" aria-labelledby="perguntas-titulo" className="mt-10 scroll-mt-6">
          <h2 id="perguntas-titulo" className="text-2xl font-semibold text-[#1B3A2E]">
            {ROTULOS_PORTFOLIO.pt.perguntas}
          </h2>
          <div className="mt-4 space-y-3">
            {PERGUNTAS_PORTFOLIO.map((item) => (
              <details key={item.pergunta} className="rounded-2xl border border-[#E8D5CC] bg-white p-4 shadow-sm">
                <summary className="min-h-[48px] cursor-pointer font-semibold text-[#1B3A2E]">
                  {item.pergunta}
                </summary>
                <p className="mt-2 text-base leading-relaxed">{item.resposta}</p>
              </details>
            ))}
          </div>
        </section>

        <section id="simulador" aria-label="Simulador de estimativa" className="mt-10 scroll-mt-6">
          <SimuladorPublico onLead={onLead} />
        </section>

        <footer className="mt-12 border-t border-[#E8D5CC] pt-6 text-sm text-[#6E5E52]">
          <p className="font-medium text-[#1B3A2E]">
            {PERFIL_RT.nome} · {PERFIL_RT.registro} · {PERFIL_RT.cidade}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            <a
              href={CONTATO_RT.whatsappLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 underline"
            >
              <MessageCircle className="h-4 w-4" aria-hidden /> {CONTATO_RT.whatsapp}
            </a>
            <a href={`mailto:${CONTATO_RT.email}`} className="inline-flex items-center gap-1.5 underline">
              <Mail className="h-4 w-4" aria-hidden /> {CONTATO_RT.email}
            </a>
            <a
              href={CONTATO_RT.instagramLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 underline"
            >
              <Instagram className="h-4 w-4" aria-hidden /> {CONTATO_RT.instagram}
            </a>
          </div>
          <p className="mt-3">
            Atendimento a estabelecimentos de alimentos com diagnóstico, plano de ação com
            prazos e acompanhamento contínuo.
          </p>
        </footer>
      </div>
    </main>
  );
}
