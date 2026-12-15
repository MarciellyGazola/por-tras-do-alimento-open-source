import { useState } from 'react';
import type {
  BlocoPortfolioId,
  PortfolioMontado,
  PreferenciaBloco,
} from '../services/portfolioLogic';

// Onda §69 — documento do portfólio montado automaticamente.
// Onda §70 — foto principal + galeria de trabalho (tolerante a arquivo
// ausente), contato aprovado por ela e versão em inglês (o documento
// inteiro sai na língua selecionada, inclusive na impressão/PDF).
// Identidade visual dela: verde floresta + marfim/creme, marca pessoal
// (sem logo Quali AC). É este bloco que sai na impressão/PDF
// (#portfolio-documento no CSS de impressão). Sem nome de cliente,
// sem preço, sem CPF, sem endereço residencial — regra 5 do contrato.

interface PortfolioDocumentoProps {
  montado: PortfolioMontado;
  preferencias: PreferenciaBloco[];
}

function TituloSecao({ children }: { children: string }) {
  return (
    <h2 className="text-sm font-semibold tracking-[0.18em] uppercase text-[#2F5240] border-b border-[#E8D5CC] pb-2">
      {children}
    </h2>
  );
}

/** Foto do portfólio que some sem quebrar o layout se o arquivo ainda
 *  não existir em public/portfolio/ (frente de fotos pode chegar
 *  depois do código). */
function FotoPortfolio({
  src,
  alt,
  className,
  onAusente,
}: {
  src: string;
  alt: string;
  className: string;
  onAusente?: () => void;
}) {
  const [ausente, setAusente] = useState(false);
  if (ausente) return null;
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => {
        setAusente(true);
        onAusente?.();
      }}
      className={className}
    />
  );
}

/** Faixa de fotos de trabalho: cada foto ausente some; se nenhuma
 *  existir, a faixa inteira some (sem buraco no layout/PDF). */
function GaleriaTrabalho({ fotos, alt }: { fotos: readonly string[]; alt: string }) {
  const [ausentes, setAusentes] = useState(0);
  if (ausentes >= fotos.length) return null;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {fotos.map((foto) => (
        <FotoPortfolio
          key={foto}
          src={foto}
          alt={alt}
          className="w-full h-32 object-cover rounded-lg border border-[#E8D5CC]"
          onAusente={() => setAusentes((n) => n + 1)}
        />
      ))}
    </div>
  );
}

export function PortfolioDocumento({
  montado,
  preferencias,
}: PortfolioDocumentoProps) {
  const { perfil, contato, fotos, rotulos, servicos, publicos, passos, provas, perguntas, qualificacoes, experiencia, diferenciais } =
    montado;
  const en = montado.idioma === 'en';
  const locale = en ? 'en-US' : 'pt-BR';

  const secoes: Record<BlocoPortfolioId, React.ReactNode> = {
    identidade: (
      <section key="identidade" className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-6 sm:items-start">
          <FotoPortfolio
            src={fotos.principal}
            alt={rotulos.fotoAlt}
            className="w-40 h-52 object-cover rounded-xl border border-[#E8D5CC] shadow-sm shrink-0"
          />
          <div className="space-y-1 min-w-0">
            <p className="text-xs tracking-[0.22em] uppercase text-[#B07A63] font-medium">
              {rotulos.portfolio}
            </p>
            <h1 className="text-4xl font-semibold text-[#1B3A2E] leading-tight">
              {perfil.nome}
            </h1>
            <p className="text-lg text-[#2F5240]">{perfil.titulo}</p>
            <p className="text-sm text-[#6E5E52]">
              {perfil.registro} · {perfil.cidade}
            </p>
            <div className="pt-2 space-y-0.5 text-sm text-[#1A1A18]">
              <p>
                <span className="font-semibold text-[#1B3A2E]">{rotulos.contato}: </span>
                <a href={`mailto:${contato.email}`} className="underline decoration-[#CDA08C] underline-offset-2">
                  {contato.email}
                </a>
              </p>
              <p>
                WhatsApp:{' '}
                <a href={contato.whatsappLink} className="underline decoration-[#CDA08C] underline-offset-2">
                  {contato.whatsapp}
                </a>
              </p>
              <p>
                Instagram:{' '}
                <a href={contato.instagramLink} className="underline decoration-[#CDA08C] underline-offset-2">
                  {contato.instagram}
                </a>
              </p>
            </div>
          </div>
        </div>
        <p className="text-xl font-semibold leading-snug text-[#1B3A2E]">
          {perfil.promessa}
        </p>
        <p className="text-base leading-relaxed text-[#1A1A18]">
          {perfil.resumo}
        </p>
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {provas.map((prova) => (
            <div key={prova.valor} className="rounded-lg bg-[#1B3A2E] px-4 py-3 text-[#FAF7F1]">
              <dt className="text-lg font-bold leading-tight">{prova.valor}</dt>
              <dd className="mt-1 text-xs leading-relaxed text-[#E8D5CC]">{prova.rotulo}</dd>
            </div>
          ))}
        </dl>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[#1B3A2E]">{rotulos.formacao}</h3>
            <ul className="text-sm leading-relaxed text-[#1A1A18] space-y-1">
              {perfil.formacao.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[#1B3A2E]">{rotulos.idiomas}</h3>
            <ul className="text-sm leading-relaxed text-[#1A1A18] space-y-1">
              {perfil.idiomas.map((i) => (
                <li key={i.idioma}>
                  {i.idioma} — {i.nivel}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    ),
    paraQuem: (
      <section key="paraQuem" className="space-y-4">
        <TituloSecao>{rotulos.paraQuem}</TituloSecao>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {publicos.map((p) => (
            <article key={p.segmento} className="p-4 rounded-lg border border-[#E8D5CC] space-y-2">
              <h3 className="text-base font-semibold text-[#1B3A2E]">{p.segmento}</h3>
              <p className="text-sm leading-relaxed text-[#6E5E52]">
                <span className="font-semibold text-[#8A5641]">{rotulos.ondeTrava}: </span>
                {p.dor}
              </p>
              <p className="text-sm leading-relaxed text-[#1A1A18]">
                <span className="font-semibold text-[#1B3A2E]">{rotulos.oQueEntrego}: </span>
                {p.entrega}
              </p>
              <p className="text-sm leading-relaxed text-[#1A1A18] border-t border-[#EFE4D6] pt-2">
                <span className="font-semibold text-[#2F5240]">{rotulos.oQueMuda}: </span>
                {p.resultado}
              </p>
            </article>
          ))}
        </div>
      </section>
    ),
    servicos: (
      <section key="servicos" className="space-y-4">
        <TituloSecao>{rotulos.servicos}</TituloSecao>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {servicos.map((servico) => (
            <article
              key={servico.titulo}
              className="p-4 rounded-lg bg-[#EFE4D6]/60 border border-[#E8D5CC] space-y-1.5"
            >
              {servico.area && (
                <span className="inline-block text-xs px-2 py-0.5 rounded font-medium bg-[#F6ECE6] text-[#8A5641]">
                  {servico.area}
                </span>
              )}
              <h3 className="text-base font-semibold text-[#1B3A2E]">
                {servico.titulo}
              </h3>
              {servico.descricao && (
                <p className="text-sm leading-relaxed text-[#1A1A18]">
                  {servico.descricao}
                </p>
              )}
            </article>
          ))}
        </div>
      </section>
    ),
    comoFunciona: (
      <section key="comoFunciona" className="space-y-4">
        <TituloSecao>{rotulos.comoFunciona}</TituloSecao>
        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {passos.map((passo) => (
            <li key={passo.titulo} className="p-4 rounded-lg bg-[#EFE4D6]/60 border border-[#E8D5CC] space-y-1.5">
              <h3 className="text-base font-semibold text-[#1B3A2E]">{passo.titulo}</h3>
              <p className="text-sm leading-relaxed text-[#1A1A18]">{passo.descricao}</p>
              <p className="text-sm leading-relaxed text-[#6E5E52] border-t border-[#E8D5CC] pt-2">
                <span className="font-semibold text-[#8A5641]">{rotulos.entregaDoPasso}: </span>
                {passo.entrega}
              </p>
            </li>
          ))}
        </ol>
        <p className="text-base leading-relaxed text-[#1A1A18]">
          {rotulos.proximoPasso}{' '}
          <a href={contato.whatsappLink} className="font-semibold text-[#1B3A2E] underline decoration-[#CDA08C] underline-offset-2">WhatsApp {contato.whatsapp}</a>
          {' · '}
          <a href={`mailto:${contato.email}`} className="font-semibold text-[#1B3A2E] underline decoration-[#CDA08C] underline-offset-2">{contato.email}</a>
        </p>
      </section>
    ),
    perguntas: (
      <section key="perguntas" className="space-y-4">
        <TituloSecao>{rotulos.perguntas}</TituloSecao>
        <div className="space-y-3">
          {perguntas.map((item) => (
            <article key={item.pergunta} className="p-4 rounded-lg border border-[#E8D5CC] space-y-1.5">
              <h3 className="text-base font-semibold text-[#1B3A2E]">{item.pergunta}</h3>
              <p className="text-sm leading-relaxed text-[#1A1A18]">{item.resposta}</p>
            </article>
          ))}
        </div>
      </section>
    ),
    qualificacoes: (
      <section key="qualificacoes" className="space-y-4">
        <TituloSecao>{rotulos.qualificacoes}</TituloSecao>
        <p className="text-base leading-relaxed text-[#1A1A18]">
          <strong className="text-[#1B3A2E]">
            {qualificacoes.totalCertificados}{' '}
            {en ? 'certificates' : 'certificados'}
          </strong>{' '}
          {en
            ? 'of continuing education, totaling '
            : 'de formação complementar, somando '}
          <strong className="text-[#1B3A2E]">
            {qualificacoes.totalHoras.toLocaleString(locale)}{' '}
            {en ? 'hours' : 'horas'}
          </strong>{' '}
          {en ? 'declared.' : 'declaradas.'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
          {qualificacoes.grupos.map((grupo) => (
            <p
              key={grupo.instituicao}
              className="text-sm text-[#1A1A18] flex justify-between gap-3 border-b border-[#EFE4D6] pb-1"
            >
              <span>{grupo.instituicao}</span>
              <span className="tabular-nums font-medium text-[#2F5240]">
                {grupo.certificados}
              </span>
            </p>
          ))}
        </div>
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold text-[#1B3A2E]">
            {rotulos.destaques}
          </h3>
          <ul className="text-sm leading-relaxed text-[#1A1A18] space-y-1">
            {qualificacoes.destaques.map((destaque) => (
              <li key={destaque.curso}>
                {destaque.curso}{' '}
                <span className="text-[#6E5E52]">
                  ({destaque.instituicao}, {destaque.carga})
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    ),
    experiencia: (
      <section key="experiencia" className="space-y-4">
        <TituloSecao>{rotulos.experiencia}</TituloSecao>
        <ul className="flex flex-wrap gap-2">
          {experiencia.areas.map((area) => (
            <li
              key={area}
              className="text-sm px-3 py-1.5 rounded-full bg-[#EFE4D6] text-[#1B3A2E] border border-[#E8D5CC]"
            >
              {area}
            </li>
          ))}
        </ul>
        <GaleriaTrabalho fotos={fotos.trabalho} alt={rotulos.galeriaAlt} />
        {(experiencia.totalEstabelecimentos > 0 ||
          experiencia.totalVisitas > 0) && (
          <div className="space-y-2">
            <p className="text-sm leading-relaxed text-[#1A1A18]">
              {experiencia.totalEstabelecimentos > 0 && (
                <>
                  {en ? 'Registered service at ' : 'Atendimento registrado em '}
                  <strong className="text-[#1B3A2E]">
                    {experiencia.totalEstabelecimentos}{' '}
                    {en
                      ? experiencia.totalEstabelecimentos === 1
                        ? 'establishment'
                        : 'establishments'
                      : experiencia.totalEstabelecimentos === 1
                        ? 'estabelecimento'
                        : 'estabelecimentos'}
                  </strong>
                </>
              )}
              {experiencia.totalEstabelecimentos > 0 &&
                experiencia.totalVisitas > 0 &&
                (en ? ', with ' : ', com ')}
              {experiencia.totalVisitas > 0 && (
                <>
                  <strong className="text-[#1B3A2E]">
                    {experiencia.totalVisitas}{' '}
                    {en
                      ? experiencia.totalVisitas === 1
                        ? 'registered technical visit'
                        : 'registered technical visits'
                      : experiencia.totalVisitas === 1
                        ? 'visita técnica registrada'
                        : 'visitas técnicas registradas'}
                  </strong>
                </>
              )}
              .
              {experiencia.demo && (
                <span className="text-[#8A5641]"> ({rotulos.demo})</span>
              )}
            </p>
            {experiencia.segmentosAtendidos.length > 0 && (
              <ul className="text-sm text-[#1A1A18] space-y-1">
                {experiencia.segmentosAtendidos.map((segmento) => (
                  <li
                    key={segmento.segmento}
                    className="flex justify-between gap-3 border-b border-[#EFE4D6] pb-1"
                  >
                    <span>{segmento.segmento}</span>
                    <span className="tabular-nums font-medium text-[#2F5240]">
                      {segmento.estabelecimentos}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    ),
    diferenciais: (
      <section key="diferenciais" className="space-y-4">
        <TituloSecao>{rotulos.diferenciais}</TituloSecao>
        <ul className="text-base leading-relaxed text-[#1A1A18] space-y-2">
          {diferenciais.itens.map((item) => (
            <li key={item} className="flex gap-2.5">
              <span aria-hidden="true" className="text-[#B07A63] font-semibold">
                —
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        {diferenciais.demo && (
          <p className="text-xs text-[#8A5641]">{rotulos.demo}</p>
        )}
      </section>
    ),
  };

  return (
    <article
      id="portfolio-documento"
      lang={en ? 'en' : 'pt-BR'}
      className="rounded-xl bg-[#FAF7F1] border border-[#E8D5CC] shadow-sm px-6 py-8 sm:px-10 sm:py-10 space-y-10"
    >
      {preferencias
        .filter((p) => p.visivel)
        .map((p) => secoes[p.id])}
      <footer className="pt-4 border-t border-[#E8D5CC] text-xs text-[#8C7B6E] flex flex-wrap justify-between gap-2">
        <span>
          {perfil.nome} · {perfil.registro}
        </span>
        <span>
          {contato.email} · {contato.whatsapp} · {contato.instagram}
        </span>
        <span>{perfil.cidade}</span>
      </footer>
    </article>
  );
}
