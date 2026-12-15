import { ArrowRight, Radar } from 'lucide-react';
import type { RadarCarteira } from '../services/radarCarteiraLogic';

// Radar de risco da carteira: quem atender primeiro, com o motivo à
// vista. Sem nota única — cada sinal mostra quantidade, data e ação
// sugerida; clicar abre o cliente. Só aparece quando há sinal.
export function RadarCarteiraPanel({
  radar,
  onOpenClient,
}: {
  radar: RadarCarteira;
  onOpenClient: (estabId: string) => void;
}) {
  if (radar.clientes.length === 0) return null;
  return (
    <section
      aria-label="Radar da carteira"
      className="rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] p-5"
    >
      <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1B3A2E]">
        <Radar className="w-5 h-5 text-[#B07A63]" />
        Radar da carteira — quem atender primeiro
      </h2>
      <p className="mt-1 text-xs text-[#8C7B6E]">{radar.textoResumo}</p>
      <ul className="mt-4 space-y-3">
        {radar.clientes.map((cliente) => (
          <li
            key={cliente.estabId}
            className="rounded-md border border-[#E8D5CC] bg-white/60 p-3"
          >
            <button
              type="button"
              onClick={() => onOpenClient(cliente.estabId)}
              className="flex w-full items-center justify-between gap-2 text-left font-medium text-[#1B3A2E] hover:underline"
            >
              <span>{cliente.nome}</span>
              <ArrowRight className="w-4 h-4 shrink-0 text-[#B07A63]" />
            </button>
            <ul className="mt-2 space-y-1 text-sm text-[#6E5E52]">
              {cliente.sinais.map((sinal) => (
                <li key={sinal.tipo}>
                  <span className="font-medium text-[#8F2D2D]">
                    {sinal.rotulo}
                  </span>{' '}
                  — {sinal.detalhe}.{' '}
                  <span className="text-[#2F5240]">{sinal.acaoSugerida}.</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {radar.clientesSemSinal > 0 && (
        <p className="mt-3 text-xs text-[#8C7B6E]">
          {radar.clientesSemSinal}{' '}
          {radar.clientesSemSinal === 1
            ? 'cliente ativo sem sinal'
            : 'clientes ativos sem sinal'}{' '}
          nos critérios atuais (não é declaração de regularidade).
        </p>
      )}
    </section>
  );
}
