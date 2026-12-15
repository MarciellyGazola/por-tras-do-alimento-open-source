// Bloco 0 — painel de operação de segurança (backup externo,
// restore testado, antipausa, projeção de cota, retenção e
// incidente). Guarda NESTE aparelho só datas/contagens digitadas
// pela Marci — nunca senha, chave ou conteúdo de cliente.
// Nada aqui apaga dado nem executa ação de painel do provedor.

import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import {
  avaliarAntipausa,
  avaliarIncidente,
  avaliarSaudeBackup,
  MATRIZ_RETENCAO,
  PASSOS_INCIDENTE,
  projetarCota,
  type NivelOperacao,
} from '../services/operacaoSegurancaLogic';
import { LIMITES_COTA_REFERENCIA } from '../services/prontidaoLogic';
import { toISODateLocal } from '../utils/date';

const CHAVE = 'pta-operacao-seguranca-v1';

interface EstadoOperacao {
  ultimoBackupExternoEm: string;
  ultimoRestoreTestadoEm: string;
  copiasExternas: string;
  ultimaAtividadeEm: string;
  crescimentoStorageMbMes: string;
  passosIncidente: string[];
}

const ESTADO_VAZIO: EstadoOperacao = {
  ultimoBackupExternoEm: '',
  ultimoRestoreTestadoEm: '',
  copiasExternas: '',
  ultimaAtividadeEm: '',
  crescimentoStorageMbMes: '',
  passosIncidente: [],
};

function carregar(): EstadoOperacao {
  try {
    const bruto = window.localStorage.getItem(CHAVE);
    if (!bruto) return ESTADO_VAZIO;
    const parsed = JSON.parse(bruto) as Partial<EstadoOperacao>;
    return {
      ...ESTADO_VAZIO,
      ...Object.fromEntries(
        Object.entries(parsed).filter(
          ([, v]) => typeof v === 'string' || Array.isArray(v)
        )
      ),
      passosIncidente: Array.isArray(parsed.passosIncidente)
        ? parsed.passosIncidente.filter((p) => typeof p === 'string')
        : [],
    };
  } catch {
    return ESTADO_VAZIO;
  }
}

const CLASSE_NIVEL: Record<NivelOperacao, string> = {
  ok: 'bg-[#4A7A60] text-[#FAF7F1]',
  atencao: 'bg-[#F6ECE6] text-[#8A5641]',
  vencido: 'bg-[#8F2D2D] text-[#FAF7F1]',
  nunca: 'bg-[#8F2D2D] text-[#FAF7F1]',
  'sem-dado': 'bg-[#EFE4D6] text-[#6E5E52]',
};

const ROTULO_NIVEL: Record<NivelOperacao, string> = {
  ok: 'em dia',
  atencao: 'atenção',
  vencido: 'vencido',
  nunca: 'nunca feito',
  'sem-dado': 'sem dado',
};

function LinhaNivel({ nivel, mensagem }: { nivel: NivelOperacao; mensagem: string }) {
  return (
    <p className="text-sm flex flex-wrap items-center gap-2">
      <span className={`text-xs px-2 py-0.5 rounded font-medium ${CLASSE_NIVEL[nivel]}`}>
        {ROTULO_NIVEL[nivel]}
      </span>
      <span className="text-[#5C4F44]">{mensagem}</span>
      {nivel === 'ok' && <CheckCircle2 className="w-4 h-4 text-[#4A7A60]" />}
    </p>
  );
}

export interface OperacaoSegurancaPanelProps {
  /** Soma dos anexos (estimativa de storage) p/ projeção de cota. */
  storageBytes: number | null;
}

export function OperacaoSegurancaPanel({ storageBytes }: OperacaoSegurancaPanelProps) {
  const [estado, setEstado] = useState<EstadoOperacao>(carregar);
  const hoje = toISODateLocal(new Date());

  const atualizar = (patch: Partial<EstadoOperacao>) => {
    const proximo = { ...estado, ...patch };
    setEstado(proximo);
    try {
      window.localStorage.setItem(CHAVE, JSON.stringify(proximo));
    } catch {
      // Sem persistência, vale só nesta sessão.
    }
  };

  const saude = useMemo(
    () =>
      avaliarSaudeBackup(
        {
          ultimoBackupExternoEm: estado.ultimoBackupExternoEm || null,
          ultimoRestoreTestadoEm: estado.ultimoRestoreTestadoEm || null,
          copiasExternas: Number(estado.copiasExternas) || 0,
        },
        hoje
      ),
    [estado, hoje]
  );
  const antipausa = useMemo(
    () => avaliarAntipausa(estado.ultimaAtividadeEm || null, hoje),
    [estado.ultimaAtividadeEm, hoje]
  );
  const projecao = useMemo(() => {
    const mbMes = Number(estado.crescimentoStorageMbMes.replace(',', '.'));
    const bytesDia =
      estado.crescimentoStorageMbMes.trim() && Number.isFinite(mbMes) && mbMes > 0
        ? (mbMes * 1_000_000) / 30
        : null;
    return projetarCota(storageBytes, LIMITES_COTA_REFERENCIA.storageBytes, bytesDia);
  }, [estado.crescimentoStorageMbMes, storageBytes]);
  const incidente = useMemo(
    () => avaliarIncidente(estado.passosIncidente),
    [estado.passosIncidente]
  );

  const campoData = (
    rotulo: string,
    chave: 'ultimoBackupExternoEm' | 'ultimoRestoreTestadoEm' | 'ultimaAtividadeEm'
  ) => (
    <label className="block text-xs text-[#6E5E52]">
      {rotulo}
      <input
        type="date"
        value={estado[chave]}
        max={hoje}
        onChange={(e) => atualizar({ [chave]: e.target.value })}
        className="mt-1 px-3 py-2 text-sm rounded-md bg-[#FFFDF9] border border-[#CDA08C] text-[#1A1A18] block"
      />
    </label>
  );

  return (
    <section
      aria-label="Operação de segurança"
      className="p-6 rounded-lg bg-[#FAF7F1] border border-[#CDA08C] space-y-5"
    >
      <div>
        <h2 className="text-xl font-semibold text-[#1B3A2E] inline-flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#B07A63]" />
          <span>Operação de segurança</span>
        </h2>
        <p className="text-sm text-[#6E5E52] leading-relaxed mt-1">
          Backup fora do provedor, restore testado, risco de pausa do plano
          gratuito e projeção de cota. Você registra só as datas aqui (neste
          aparelho) — senha e chave nunca entram nesta tela.
        </p>
      </div>

      <div className="space-y-2">
        <LinhaNivel nivel={saude.backup.nivel} mensagem={saude.backup.mensagem} />
        <LinhaNivel nivel={saude.restore.nivel} mensagem={saude.restore.mensagem} />
        <LinhaNivel nivel={saude.copias.nivel} mensagem={saude.copias.mensagem} />
        <LinhaNivel nivel={antipausa.nivel} mensagem={antipausa.mensagem} />
        <p className="text-sm text-[#5C4F44]">{projecao.mensagem}</p>
        {saude.proximaAcao && (
          <p
            role="alert"
            className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-xs text-[#8F2D2D] inline-flex items-start gap-1.5"
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              <strong>Próxima ação:</strong> {saude.proximaAcao}
            </span>
          </p>
        )}
        <p className="text-xs text-[#6E5E52]">
          {saude.podeDescartarCopiaAntiga
            ? 'Cópia antiga pode ser descartada (restore recente e sobra cópia externa).'
            : 'Não descartar cópia antiga ainda: exige restore testado recente e outra cópia externa restante.'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {campoData('Último backup guardado fora do provedor', 'ultimoBackupExternoEm')}
        {campoData('Último restore testado de verdade', 'ultimoRestoreTestadoEm')}
        {campoData('Última atividade no projeto (antipausa)', 'ultimaAtividadeEm')}
        <label className="block text-xs text-[#6E5E52]">
          Cópias externas hoje (quantidade)
          <input
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={estado.copiasExternas}
            onChange={(e) => atualizar({ copiasExternas: e.target.value })}
            placeholder="Ex.: 2"
            className="mt-1 w-32 px-3 py-2 text-sm rounded-md bg-[#FFFDF9] border border-[#CDA08C] text-[#1A1A18] block"
          />
        </label>
        <label className="block text-xs text-[#6E5E52]">
          Crescimento do storage (MB/mês, opcional)
          <input
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            value={estado.crescimentoStorageMbMes}
            onChange={(e) => atualizar({ crescimentoStorageMbMes: e.target.value })}
            placeholder="Ex.: 40"
            className="mt-1 w-32 px-3 py-2 text-sm rounded-md bg-[#FFFDF9] border border-[#CDA08C] text-[#1A1A18] block"
          />
        </label>
      </div>

      <div className="border-t border-[#E8D5CC] pt-4 space-y-2">
        <h3 className="text-sm font-semibold text-[#1B3A2E]">Retenção (resumo)</h3>
        <ul className="text-xs text-[#5C4F44] space-y-1 leading-relaxed">
          {MATRIZ_RETENCAO.map((item) => (
            <li key={item.tipo}>
              <strong className="text-[#1B3A2E]">{item.rotulo}:</strong> {item.regra}
              {item.prazoADefinir && ' Prazo a fechar com profissional/contador.'}
            </li>
          ))}
        </ul>
        <p className="text-xs text-[#6E5E52]">
          Eliminação nunca é automática: no máximo vira revisão com confirmação
          explícita. Cliente encerrado é arquivado, não apagado.
        </p>
      </div>

      <div className="border-t border-[#E8D5CC] pt-4 space-y-2">
        <h3 className="text-sm font-semibold text-[#1B3A2E]">
          Se houver incidente ({incidente.feitos}/{incidente.total})
        </h3>
        {incidente.alertas.map((alerta) => (
          <p key={alerta} role="alert" className="text-xs text-[#8F2D2D]">
            {alerta}
          </p>
        ))}
        <ul className="space-y-2">
          {PASSOS_INCIDENTE.map((passo) => {
            const feito = estado.passosIncidente.includes(passo.id);
            return (
              <li key={passo.id} className="flex items-start gap-3 text-sm">
                <input
                  id={`incidente-${passo.id}`}
                  type="checkbox"
                  checked={feito}
                  onChange={() =>
                    atualizar({
                      passosIncidente: feito
                        ? estado.passosIncidente.filter((p) => p !== passo.id)
                        : [...estado.passosIncidente, passo.id],
                    })
                  }
                  className="mt-1 w-4 h-4 shrink-0 accent-[#1B3A2E]"
                />
                <label htmlFor={`incidente-${passo.id}`} className="cursor-pointer">
                  <span className="font-medium text-[#1B3A2E]">{passo.titulo}</span>
                  <span className="block text-xs text-[#6E5E52] leading-relaxed">
                    {passo.detalhe}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-[#6E5E52]">
          {incidente.completo
            ? 'Checklist completo — registrar causa/correção e reverificar os gates afetados.'
            : `Próximo passo: ${incidente.proximoPasso?.titulo}. Nunca abrir arquivo suspeito/infectado nem colar segredo em chat.`}
        </p>
      </div>
    </section>
  );
}
