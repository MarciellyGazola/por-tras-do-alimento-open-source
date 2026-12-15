import { useMemo, useState, type ChangeEvent } from 'react';
import {
  Download,
  Upload,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Lock,
  BellRing,
} from 'lucide-react';
import type {
  Anexo,
  ChecklistItem,
  Estab,
  StorageAuditReport,
  Visita,
} from '../types/domain';
import {
  buildBackupExportJson,
  parseBackupV17Json,
  resolveEstabCnpjConflicts,
  type ParsedBackupV17,
} from '../services/mappers';
import type { ImportSummary } from '../services/repository';
import { formatDateBR, formatDateTimeBR, toISODateLocal } from '../utils/date';
import { formatBytes } from '../utils/format';
import { pluralizar } from '../utils/pluralizar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ProntidaoPanel } from '../components/ProntidaoPanel';
import { OperacaoSegurancaPanel } from '../components/OperacaoSegurancaPanel';
import { travaDemo } from '../services/prontidaoLogic';
import { AVISO_LGPD_BACKUP } from '../services/avisosLgpd';
import {
  calcularLembreteBackup,
  criptografarBackup,
  descriptografarBackup,
  ehBackupCriptografado,
  registrarBackupFeito,
  SENHA_MINIMA,
  type ConfigLembreteBackup,
} from '../services/backupCriptoLogic';

// §79: lembrete local de backup — guarda SÓ frequência e data do
// último backup neste aparelho. A senha do backup criptografado
// NUNCA é armazenada (nem aqui, nem em outro lugar).
const CHAVE_LEMBRETE_BACKUP = 'pta-backup-lembrete-v1';

function carregarLembrete(): ConfigLembreteBackup {
  try {
    const bruto = window.localStorage.getItem(CHAVE_LEMBRETE_BACKUP);
    if (bruto) {
      const parsed = JSON.parse(bruto) as Partial<ConfigLembreteBackup>;
      if (
        typeof parsed.frequenciaDias === 'number' &&
        (parsed.ultimoBackupEm === null ||
          typeof parsed.ultimoBackupEm === 'string')
      ) {
        return {
          frequenciaDias: parsed.frequenciaDias,
          ultimoBackupEm: parsed.ultimoBackupEm ?? null,
        };
      }
    }
  } catch {
    // localStorage indisponível/corrompido: volta ao padrão.
  }
  return { frequenciaDias: 30, ultimoBackupEm: null };
}

function salvarLembrete(config: ConfigLembreteBackup): void {
  try {
    window.localStorage.setItem(CHAVE_LEMBRETE_BACKUP, JSON.stringify(config));
  } catch {
    // Sem persistência, o lembrete vale só nesta sessão.
  }
}

interface BackupPageProps {
  mode: 'supabase' | 'demo';
  dataLoaded: boolean;
  estabs: Estab[];
  anexos: Anexo[];
  checklist: ChecklistItem[];
  visitas: Visita[];
  // §74: demais coleções do app p/ backup completo v2.
  colecoesExtras?: Record<string, unknown[]>;
  onImportBackup: (
    parsed: ParsedBackupV17,
    replaceExisting: boolean
  ) => Promise<ImportSummary>;
  onAuditStorage: () => Promise<StorageAuditReport>;
  onResetDemo?: () => Promise<void>;
}

export function BackupPage({
  mode,
  dataLoaded,
  estabs,
  anexos,
  checklist,
  visitas,
  colecoesExtras,
  onImportBackup,
  onAuditStorage,
  onResetDemo,
}: BackupPageProps) {
  const [parsedPreview, setParsedPreview] = useState<ParsedBackupV17 | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportSummary | null>(null);

  const [auditing, setAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditReport, setAuditReport] = useState<StorageAuditReport | null>(null);

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  // §79 — backup criptografado + lembrete local.
  const [lembrete, setLembrete] = useState<ConfigLembreteBackup>(carregarLembrete);
  const [senhaExportar, setSenhaExportar] = useState('');
  const [senhaConfirmar, setSenhaConfirmar] = useState('');
  const [exportandoCripto, setExportandoCripto] = useState(false);
  const [senhaImportar, setSenhaImportar] = useState('');
  const [arquivoCriptoNome, setArquivoCriptoNome] = useState('');
  const [arquivoCriptoTexto, setArquivoCriptoTexto] = useState<string | null>(null);
  const [importandoCripto, setImportandoCripto] = useState(false);
  const [criptoErro, setCriptoErro] = useState<string | null>(null);
  const [criptoOk, setCriptoOk] = useState<string | null>(null);

  const estadoLembrete = useMemo(() => {
    try {
      return calcularLembreteBackup(lembrete, toISODateLocal(new Date()));
    } catch {
      return null;
    }
  }, [lembrete]);

  const atualizarLembrete = (config: ConfigLembreteBackup) => {
    setLembrete(config);
    salvarLembrete(config);
  };

  const registrarBackupAgora = () => {
    atualizarLembrete(
      registrarBackupFeito(lembrete, toISODateLocal(new Date()))
    );
  };

  const previewCnpjConflicts = useMemo(() => {
    if (!parsedPreview) return [];
    return resolveEstabCnpjConflicts(estabs, parsedPreview.estab).conflicts;
  }, [estabs, parsedPreview]);

  const handleExport = () => {
    if (!dataLoaded) return;
    const payload = buildBackupExportJson(estabs, anexos, checklist, visitas, colecoesExtras ?? {});
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');

    const a = document.createElement('a');
    a.href = url;
    a.download = `por-tras-do-alimento-backup-${y}-${m}-${d}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    registrarBackupAgora();
  };

  const handleExportCripto = async () => {
    if (!dataLoaded || exportandoCripto) return;
    setCriptoErro(null);
    setCriptoOk(null);
    if (senhaExportar.length < SENHA_MINIMA) {
      setCriptoErro(
        `Defina uma senha de pelo menos ${SENHA_MINIMA} caracteres para o backup criptografado.`
      );
      return;
    }
    if (senhaExportar !== senhaConfirmar) {
      setCriptoErro('A confirmação não confere com a senha. Digite a mesma senha nos dois campos.');
      return;
    }
    setExportandoCripto(true);
    try {
      const payload = buildBackupExportJson(
        estabs, anexos, checklist, visitas, colecoesExtras ?? {}
      );
      const envelope = await criptografarBackup(payload, senhaExportar);
      const blob = new Blob([envelope], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      const a = document.createElement('a');
      a.href = url;
      a.download = `por-tras-do-alimento-backup-${y}-${m}-${d}.json.enc`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      // Senha sai da memória da tela assim que o arquivo é gerado.
      setSenhaExportar('');
      setSenhaConfirmar('');
      registrarBackupAgora();
      setCriptoOk(
        'Backup criptografado (.json.enc) gerado. Guarde a senha separada do arquivo — sem ela, ninguém recupera o conteúdo.'
      );
    } catch (err) {
      setCriptoErro(
        err instanceof Error ? err.message : 'Falha ao criptografar o backup.'
      );
    } finally {
      setExportandoCripto(false);
    }
  };

  const handleArquivoCriptoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    if (trava.importacaoBloqueada) {
      e.target.value = '';
      setCriptoErro(trava.mensagem);
      return;
    }
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCriptoErro(null);
    setCriptoOk(null);
    try {
      const text = await file.text();
      if (!ehBackupCriptografado(text)) {
        setArquivoCriptoTexto(null);
        setArquivoCriptoNome('');
        setCriptoErro(
          'Este arquivo não é um backup criptografado (.json.enc) do Por Trás do Alimento. Para backup comum (.json), use a importação abaixo.'
        );
        return;
      }
      setArquivoCriptoTexto(text);
      setArquivoCriptoNome(file.name);
    } catch {
      setCriptoErro('Não foi possível ler o arquivo selecionado.');
    }
  };

  const handleImportCripto = async () => {
    if (trava.importacaoBloqueada) {
      setCriptoErro(trava.mensagem);
      return;
    }
    if (!arquivoCriptoTexto || importandoCripto) return;
    setCriptoErro(null);
    setCriptoOk(null);
    if (!senhaImportar) {
      setCriptoErro('Informe a senha usada quando este backup foi gerado.');
      return;
    }
    setImportandoCripto(true);
    try {
      const payload = await descriptografarBackup(arquivoCriptoTexto, senhaImportar);
      const parsed = parseBackupV17Json(payload);
      setSenhaImportar('');
      setArquivoCriptoTexto(null);
      setArquivoCriptoNome('');
      setImportResult(null);
      setReplaceExisting(false);
      setSelectedFileName('backup criptografado (descriptografado)');
      setParsedPreview(parsed);
      setCriptoOk(
        'Backup descriptografado com sucesso. Confira a pré-visualização na seção "Importar backup" abaixo e confirme a importação.'
      );
    } catch (err) {
      setCriptoErro(
        err instanceof Error ? err.message : 'Falha ao descriptografar o backup.'
      );
    } finally {
      setImportandoCripto(false);
    }
  };

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    if (trava.importacaoBloqueada) {
      e.target.value = '';
      setParseError(trava.mensagem);
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;

    setParseError(null);
    setImportResult(null);
    setParsedPreview(null);
    setReplaceExisting(false);
    setSelectedFileName(file.name);

    try {
      const text = await file.text();
      const rawJson = JSON.parse(text);
      const parsed = parseBackupV17Json(rawJson);
      setParsedPreview(parsed);
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'Não foi possível interpretar o arquivo JSON.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (trava.importacaoBloqueada) {
      setParseError(trava.mensagem);
      return;
    }
    if (!parsedPreview || importing) return;
    setImporting(true);
    setParseError(null);
    try {
      const summary = await onImportBackup(parsedPreview, replaceExisting);
      setImportResult(summary);
      setParsedPreview(null);
      setSelectedFileName('');
      setReplaceExisting(false);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'Erro ao gravar os registros importados.'
      );
    } finally {
      setImporting(false);
    }
  };

  const handleRunAudit = async () => {
    if (auditing) return;
    setAuditing(true);
    setAuditError(null);
    try {
      const report = await onAuditStorage();
      setAuditReport(report);
    } catch (err) {
      setAuditError(
        err instanceof Error ? err.message : 'Falha ao conferir arquivos no Storage.'
      );
    } finally {
      setAuditing(false);
    }
  };

  const totalDbBytes = anexos.reduce((acc, a) => acc + (a.tamanho || 0), 0);

  // §98 — trava anti-dado-real do demo + estimativa de cota: no demo,
  // importar backup real é bloqueado (banner fixo fica no Layout).
  const trava = travaDemo(mode);
  const dbBytesEstimado = useMemo(() => {
    if (!dataLoaded) return null;
    try {
      const payload = buildBackupExportJson(
        estabs, anexos, checklist, visitas, colecoesExtras ?? {}
      );
      return new Blob([JSON.stringify(payload)]).size;
    } catch {
      return null;
    }
  }, [dataLoaded, estabs, anexos, checklist, visitas, colecoesExtras]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#E8D5CC] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-wide text-[#B07A63] font-medium">
            Segurança de Dados e Migração v17
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-[#1B3A2E]">
            Backup e conferência
          </h1>
          <p className="mt-1 text-sm text-[#6E5E52]">
            Exportação completa em JSON de todas as coleções do sistema,
            importação de backups antigos da v17 e conferência de
            quantidade e tamanho dos arquivos guardados.
          </p>
        </div>

        {mode === 'demo' && onResetDemo && (
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-md border border-[#CDA08C] text-[#5C4F44] hover:bg-[#EFE4D6] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar dados demo</span>
          </button>
        )}
      </div>

      {/* §98 — prontidão pré-produção: gates manuais + cota estimada */}
      <ProntidaoPanel
        mode={mode}
        storageBytes={dataLoaded ? totalDbBytes : null}
        dbBytesEstimado={dbBytesEstimado}
      />

      {/* Bloco 0 — operação: backup externo/restore/antipausa/cota/retenção/incidente */}
      <OperacaoSegurancaPanel storageBytes={dataLoaded ? totalDbBytes : null} />

      {/* §79 — Backup criptografado + lembrete local */}
      <section className="p-6 rounded-lg bg-[#FAF7F1] border border-[#CDA08C] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1B3A2E] inline-flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#B07A63]" />
              <span>Backup criptografado (.json.enc)</span>
            </h2>
            <p className="text-sm text-[#6E5E52] leading-relaxed mt-1">
              Mesmo conteúdo do backup completo, protegido por uma senha
              sua (AES-GCM + PBKDF2, no próprio aparelho). É o formato
              recomendado para guardar fora do sistema — nuvem, pen drive,
              e-mail para você mesma.
            </p>
          </div>
          {estadoLembrete && (
            <div
              className={`p-3 rounded-md border text-xs shrink-0 ${
                estadoLembrete.deveLembrar
                  ? 'bg-[#F6ECE6] border-[#B07A63] text-[#7D4D39]'
                  : 'bg-[#EFE4D6]/60 border-[#CDA08C] text-[#5C4F44]'
              }`}
            >
              <p className="font-semibold inline-flex items-center gap-1.5">
                <BellRing className="w-3.5 h-3.5" />
                <span>Lembrete de backup</span>
              </p>
              <p className="mt-1 tabular-nums">
                {lembrete.ultimoBackupEm
                  ? `Último backup: ${formatDateBR(lembrete.ultimoBackupEm)} · próximo até ${formatDateBR(estadoLembrete.proximoEm)}`
                  : 'Nenhum backup registrado neste aparelho ainda.'}
              </p>
              {estadoLembrete.estado === 'vencido' && (
                <p className="mt-0.5 font-medium">
                  Vencido há {Math.abs(estadoLembrete.diasRestantes)}{' '}
                  {Math.abs(estadoLembrete.diasRestantes) === 1 ? 'dia' : 'dias'} — faça um backup agora.
                </p>
              )}
              {estadoLembrete.estado === 'vence_hoje' && (
                <p className="mt-0.5 font-medium">Vence hoje — faça um backup.</p>
              )}
              <label className="mt-2 flex items-center gap-2">
                <span>Lembrar a cada</span>
                <select
                  aria-label="Frequência do lembrete de backup"
                  value={lembrete.frequenciaDias}
                  onChange={(e) =>
                    atualizarLembrete({
                      ...lembrete,
                      frequenciaDias: Number(e.target.value),
                    })
                  }
                  className="px-2 py-1 rounded border border-[#CDA08C] bg-[#FAF7F1] text-[#1A1A18]"
                >
                  {[7, 15, 30, 60, 90].map((dias) => (
                    <option key={dias} value={dias}>
                      {dias} dias
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </div>

        <div
          role="note"
          className="p-3 rounded-md bg-[#F6ECE6] border border-[#B07A63] text-xs text-[#7D4D39] leading-relaxed"
        >
          <strong>LGPD e senha:</strong> o backup contém dados pessoais de
          clientes. Criptografado, ele pode sair do aparelho, mas a senha
          deve ficar guardada <strong>separada do arquivo</strong>. A senha
          não é armazenada pelo sistema e <strong>não há recuperação</strong>:
          sem ela, o arquivo não abre — nem para você, nem para o sistema.
        </div>

        {criptoErro && (
          <div
            role="alert"
            className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-xs text-[#8F2D2D]"
          >
            {criptoErro}
          </div>
        )}
        {criptoOk && (
          <div className="p-3 rounded-md bg-[#4A7A60] border border-[#4A7A60] text-xs text-[#FAF7F1] inline-flex items-start gap-1.5 w-full">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{criptoOk}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#1B3A2E]">
              Exportar com senha
            </h3>
            <div>
              <label htmlFor="backup-cripto-senha" className="text-xs text-[#6E5E52]">
                Senha do backup (mínimo {SENHA_MINIMA} caracteres)
              </label>
              <input
                id="backup-cripto-senha"
                type="password"
                autoComplete="new-password"
                value={senhaExportar}
                onChange={(e) => setSenhaExportar(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-md bg-[#FFFDF9] border border-[#CDA08C] text-[#1A1A18]"
              />
            </div>
            <div>
              <label htmlFor="backup-cripto-senha-confirma" className="text-xs text-[#6E5E52]">
                Repita a senha
              </label>
              <input
                id="backup-cripto-senha-confirma"
                type="password"
                autoComplete="new-password"
                value={senhaConfirmar}
                onChange={(e) => setSenhaConfirmar(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-md bg-[#FFFDF9] border border-[#CDA08C] text-[#1A1A18]"
              />
            </div>
            <button
              type="button"
              onClick={handleExportCripto}
              disabled={!dataLoaded || exportandoCripto}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              <span>
                {exportandoCripto
                  ? 'Criptografando...'
                  : dataLoaded
                    ? 'Exportar backup criptografado (.json.enc)'
                    : 'Aguardando carregamento...'}
              </span>
            </button>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#1B3A2E]">
              Importar backup criptografado
            </h3>
            {trava.importacaoBloqueada && (
              <p role="alert" className="text-xs text-[#8F2D2D] bg-[#F7E8E6] border border-[#D8B4B0] rounded-md p-2.5">
                {trava.mensagem}
              </p>
            )}
            <div>
              <label
                htmlFor="backup-cripto-input"
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-md border border-dashed border-[#B07A63] bg-[#FAF7F1] hover:bg-[#EFE4D6]/50 transition-colors cursor-pointer text-center"
              >
                <Upload className="w-5 h-5 text-[#B07A63]" />
                <span className="text-sm text-[#1A1A18]">
                  {arquivoCriptoNome
                    ? `Arquivo selecionado: ${arquivoCriptoNome}`
                    : 'Selecionar arquivo .json.enc'}
                </span>
                <input
                  id="backup-cripto-input"
                  type="file"
                  accept=".enc,application/json"
                  onChange={handleArquivoCriptoSelect}
                  disabled={importandoCripto || trava.importacaoBloqueada}
                  className="sr-only"
                />
              </label>
            </div>
            <div>
              <label htmlFor="backup-cripto-senha-importar" className="text-xs text-[#6E5E52]">
                Senha deste backup
              </label>
              <input
                id="backup-cripto-senha-importar"
                type="password"
                autoComplete="current-password"
                value={senhaImportar}
                onChange={(e) => setSenhaImportar(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm rounded-md bg-[#FFFDF9] border border-[#CDA08C] text-[#1A1A18]"
              />
            </div>
            <button
              type="button"
              onClick={handleImportCripto}
              disabled={!arquivoCriptoTexto || importandoCripto || trava.importacaoBloqueada}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              <span>
                {importandoCripto
                  ? 'Descriptografando...'
                  : 'Descriptografar e pré-visualizar'}
              </span>
            </button>
            <p className="text-xs text-[#6E5E52] leading-relaxed">
              Depois de descriptografar, a pré-visualização aparece na seção
              de importação abaixo — nada é gravado antes da sua confirmação.
            </p>
          </div>
        </div>
      </section>

      {/* Export + Import Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Export Section */}
        <section className="p-6 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <h2 className="text-xl font-semibold text-[#1B3A2E]">Exportar backup (.json)</h2>
            <p className="text-sm text-[#6E5E52] leading-relaxed">
              Gera uma cópia completa de todos os registros do sistema
              (clientes, anexos, checklist, visitas, PACs, financeiro,
              ARTs, produtos, documentos, casos, normas, modelos,
              exigências, treinamentos e demais coleções), com a
              contagem de cada coleção para conferência. Os arquivos
              guardados no Storage (PDFs/fotos) não vão dentro do JSON —
              só os dados deles; guarde também a pasta de arquivos.
              O botão só é liberado após o carregamento de todas as tabelas.
            </p>

            <div
              role="alert"
              className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 flex gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>{AVISO_LGPD_BACKUP}</p>
            </div>

            <div className="pt-2 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded bg-[#FAF7F1] border border-[#E8D5CC]">
                <p className="text-xs text-[#8C7B6E]">Clientes</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-[#1B3A2E]">
                  {dataLoaded ? estabs.length : '—'}
                </p>
              </div>
              <div className="p-3 rounded bg-[#FAF7F1] border border-[#E8D5CC]">
                <p className="text-xs text-[#8C7B6E]">Anexos</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-[#1B3A2E]">
                  {dataLoaded ? anexos.length : '—'}
                </p>
              </div>
              <div className="p-3 rounded bg-[#FAF7F1] border border-[#E8D5CC]">
                <p className="text-xs text-[#8C7B6E]">Visitas</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-[#1B3A2E]">
                  {dataLoaded ? visitas.length : '—'}
                </p>
              </div>
              <div className="p-3 rounded bg-[#FAF7F1] border border-[#E8D5CC]">
                <p className="text-xs text-[#8C7B6E]">Acervo (bytes)</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-[#1B3A2E]">
                  {dataLoaded ? formatBytes(totalDbBytes) : '—'}
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={!dataLoaded}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>
              {dataLoaded ? 'Exportar backup completo (.json)' : 'Aguardando carregamento...'}
            </span>
          </button>
        </section>

        {/* Import v17 Section */}
        <section className="p-6 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-4">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-[#1B3A2E]">
              Importar backup da v17 (.json)
            </h2>
            <p className="text-sm text-[#6E5E52] leading-relaxed">
              Aceita backups antigos da v17 em qualquer um dos formatos que
              ela gerava. Mantém a situação do cliente como veio no arquivo,
              preserva o arquivamento quando ele vier informado (em backups
              da v17 sem esse campo, considera não arquivado) e pula clientes
              com CNPJ já cadastrado em outro registro, sem interromper a
              importação.
            </p>
            {trava.importacaoBloqueada && (
              <p role="alert" className="text-xs text-[#8F2D2D] bg-[#F7E8E6] border border-[#D8B4B0] rounded-md p-2.5">
                {trava.mensagem}
              </p>
            )}
            <p className="text-xs text-[#8A5641]">
              Os arquivos antigos guardados no formato anterior precisam ser
              enviados manualmente — o sistema não baixa esses arquivos
              sozinho.
            </p>
          </div>

          <div>
            <label
              htmlFor="backup-v17-input"
              className="flex flex-col items-center justify-center gap-2 p-4 rounded-md border border-dashed border-[#B07A63] bg-[#FAF7F1] hover:bg-[#EFE4D6]/50 transition-colors cursor-pointer text-center"
            >
              <Upload className="w-5 h-5 text-[#B07A63]" />
              <span className="text-sm text-[#1A1A18]">
                {selectedFileName
                  ? `Arquivo selecionado: ${selectedFileName}`
                  : 'Selecionar arquivo .json da v17'}
              </span>
              <input
                id="backup-v17-input"
                type="file"
                accept="application/json,.json"
                onChange={handleFileSelect}
                disabled={importing || trava.importacaoBloqueada}
                className="sr-only"
              />
            </label>
          </div>

          {parseError && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-xs text-[#8F2D2D]"
            >
              {parseError}
            </div>
          )}

          {parsedPreview && (
            <div className="p-4 rounded-md bg-[#EFE4D6]/60 border border-[#CDA08C] space-y-3 text-xs">
              <p className="font-semibold text-[#1B3A2E] text-sm">
                Pré-visualização da importação
              </p>
              <div className="grid grid-cols-4 gap-2 tabular-nums">
                <div>
                  <span className="text-[#8C7B6E] block">Clientes</span>
                  <strong className="text-sm text-[#1A1A18]">
                    {parsedPreview.estab.length}
                  </strong>
                </div>
                <div>
                  <span className="text-[#8C7B6E] block">Anexos</span>
                  <strong className="text-sm text-[#1A1A18]">
                    {parsedPreview.anexos.length}
                  </strong>
                </div>
                <div>
                  <span className="text-[#8C7B6E] block">Checklist</span>
                  <strong className="text-sm text-[#1A1A18]">
                    {parsedPreview.checklist.length}
                  </strong>
                </div>
                <div>
                  <span className="text-[#8C7B6E] block">Visitas</span>
                  <strong className="text-sm text-[#1A1A18]">
                    {parsedPreview.visitas.length}
                  </strong>
                </div>
              </div>

              {previewCnpjConflicts.length > 0 && (
                <div
                  role="alert"
                  className="p-3 rounded bg-[#F6ECE6] border border-[#B07A63] text-[#7D4D39] space-y-1.5"
                >
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-[#B07A63]" />
                    <span>
                      Conflito de CNPJ detectado ({previewCnpjConflicts.length} cliente
                      {previewCnpjConflicts.length === 1 ? '' : 's'} será
                      {previewCnpjConflicts.length === 1 ? '' : 'ão'} pulado
                      {previewCnpjConflicts.length === 1 ? '' : 's'})
                    </span>
                  </p>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {previewCnpjConflicts.map((c) => (
                      <li key={c.incomingId}>
                        <strong>{c.incomingNome}</strong> (CNPJ {c.cnpj}) — CNPJ já cadastrado em{' '}
                        <strong>{c.existingNome}</strong> com outro ID. Registro será pulado sem
                        abortar a importação.
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {parsedPreview.warnings.length > 0 && (
                <ul className="space-y-1 text-[#7D4D39] list-disc pl-4">
                  {parsedPreview.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              )}

              <div className="pt-2 border-t border-[#CDA08C]/60 space-y-2">
                <label className="flex items-start gap-2.5 text-xs text-[#1A1A18] cursor-pointer select-none">
                  <input
                    id="backup-replace-existing"
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(e) => setReplaceExisting(e.target.checked)}
                    disabled={importing}
                    className="mt-0.5 accent-[#8F2D2D]"
                  />
                  <span>
                    <strong className="font-medium">
                      Substituir registros existentes com o mesmo ID
                    </strong>
                    <span className="block text-[#6E5E52] mt-0.5">
                      Desmarcado por padrão: apenas registros novos são acrescentados e os
                      existentes são mantidos intactos.
                    </span>
                  </span>
                </label>

                {replaceExisting && (
                  <div
                    role="alert"
                    className="p-2.5 rounded bg-[#F7E8E6] border border-[#D8B4B0] text-[#8F2D2D] flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong>Atenção:</strong> clientes, anexos ou itens de checklist já
                      cadastrados com o mesmo ID serão sobrescritos pelos dados deste arquivo
                      JSON.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setParsedPreview(null);
                    setSelectedFileName('');
                    setReplaceExisting(false);
                  }}
                  disabled={importing}
                  className="px-3 py-1.5 rounded border border-[#CDA08C] text-[#1A1A18] hover:bg-[#FAF7F1]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={importing || trava.importacaoBloqueada}
                  className={`px-4 py-1.5 rounded text-[#FAF7F1] font-medium disabled:opacity-50 ${
                    replaceExisting
                      ? 'bg-[#8F2D2D] hover:bg-[#752323]'
                      : 'bg-[#1B3A2E] hover:bg-[#2F5240]'
                  }`}
                >
                  {importing
                    ? 'Importando...'
                    : replaceExisting
                      ? 'Importar e substituir existentes'
                      : 'Confirmar importação'}
                </button>
              </div>
            </div>
          )}

          {importResult && (
            <div className="p-3.5 rounded-md bg-[#4A7A60] border border-[#4A7A60] text-xs text-[#FAF7F1] space-y-2">
              <p className="font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {importResult.replaceExisting
                    ? 'Importação concluída (modo substituição)'
                    : 'Importação concluída (existentes preservados)'}
                </span>
              </p>
              {importResult.replaceExisting ? (
                <ul className="space-y-0.5 tabular-nums pl-5 list-disc">
                  <li>
                    Clientes: {pluralizar(importResult.estabImported, 'novo', 'novos')},{' '}
                    {pluralizar(importResult.estabReplaced, 'substituído', 'substituídos')}
                  </li>
                  <li>
                    Anexos: {pluralizar(importResult.anexosImported, 'novo', 'novos')},{' '}
                    {pluralizar(importResult.anexosReplaced, 'substituído', 'substituídos')}
                  </li>
                  <li>
                    Checklist: {pluralizar(importResult.checklistImported, 'novo', 'novos')},{' '}
                    {pluralizar(importResult.checklistReplaced, 'substituído', 'substituídos')}
                  </li>
                  {importResult.visitasCount > 0 && (
                    <li>
                      Visitas: {pluralizar(importResult.visitasImported, 'nova', 'novas')},{' '}
                      {pluralizar(importResult.visitasReplaced, 'substituída', 'substituídas')}
                    </li>
                  )}
                </ul>
              ) : (
                <ul className="space-y-0.5 tabular-nums pl-5 list-disc">
                  <li>
                    Clientes: {pluralizar(importResult.estabImported, 'importado', 'importados')},{' '}
                    {pluralizar(importResult.estabKept, 'mantido', 'mantidos')}
                  </li>
                  <li>
                    Anexos: {pluralizar(importResult.anexosImported, 'importado', 'importados')},{' '}
                    {pluralizar(importResult.anexosKept, 'mantido', 'mantidos')}
                  </li>
                  <li>
                    Checklist: {pluralizar(importResult.checklistImported, 'importado', 'importados')},{' '}
                    {pluralizar(importResult.checklistKept, 'mantido', 'mantidos')}
                  </li>
                  {(importResult.visitasImported > 0 || importResult.visitasKept > 0) && (
                    <li>
                      Visitas: {pluralizar(importResult.visitasImported, 'importada', 'importadas')},{' '}
                      {pluralizar(importResult.visitasKept, 'mantida', 'mantidas')}
                    </li>
                  )}
                </ul>
              )}

              {importResult.estabCnpjConflicts.length > 0 && (
                <div
                  role="alert"
                  className="p-2.5 rounded bg-[#F6ECE6] border border-[#B07A63] text-[#7D4D39] space-y-1"
                >
                  <p className="font-semibold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-[#B07A63]" />
                    <span>
                      {pluralizar(
                        importResult.estabCnpjConflicts.length,
                        'registro pulado',
                        'registros pulados'
                      )}{' '}
                      por conflito de CNPJ:
                    </span>
                  </p>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {importResult.estabCnpjConflicts.map((c) => (
                      <li key={c.incomingId}>
                        <strong>{c.incomingNome}</strong> (CNPJ {c.cnpj}) — mantido o cliente
                        existente <strong>{c.existingNome}</strong>.
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {importResult.legacyBlobAnexosCount > 0 && (
                <p>
                  Execute a conferência do Storage abaixo para acompanhar o envio manual dos{' '}
                  {pluralizar(importResult.legacyBlobAnexosCount, 'arquivo antigo', 'arquivos antigos')}.
                </p>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Storage Integrity Audit Section */}
      <section className="p-6 rounded-lg bg-[#FAF7F1] border border-[#E8D5CC] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1B3A2E]">
              Conferência dos arquivos guardados
            </h2>
            <p className="text-sm text-[#6E5E52] mt-0.5">
              Valida cada anexo registrado contra os arquivos guardados, por
              quantidade e tamanho exato em bytes.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunAudit}
            disabled={auditing || !dataLoaded}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{auditing ? 'Conferindo...' : 'Conferir Storage agora'}</span>
          </button>
        </div>

        {auditError && (
          <div
            role="alert"
            className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-sm text-[#8F2D2D]"
          >
            {auditError}
          </div>
        )}

        {auditReport && (
          <div className="space-y-4">
            <p className="text-xs text-[#8C7B6E] tabular-nums">
              Última conferência: {formatDateTimeBR(auditReport.checkedAt)}
            </p>

            {/* Audit Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded bg-[#FAF7F1] border border-[#E8D5CC]">
                <p className="text-xs text-[#8C7B6E]">Registros no banco</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-[#1B3A2E]">
                  {auditReport.dbCount}
                </p>
                <p className="text-xs text-[#8C7B6E] tabular-nums">
                  {auditReport.dbTotalBytes.toLocaleString('pt-BR')} bytes (
                  {formatBytes(auditReport.dbTotalBytes)})
                </p>
              </div>

              <div className="p-4 rounded bg-[#FAF7F1] border border-[#E8D5CC]">
                <p className="text-xs text-[#8C7B6E]">Arquivos no Storage</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-[#1B3A2E]">
                  {auditReport.storageCount}
                </p>
                <p className="text-xs text-[#8C7B6E] tabular-nums">
                  {auditReport.storageTotalBytes.toLocaleString('pt-BR')} bytes (
                  {formatBytes(auditReport.storageTotalBytes)})
                </p>
              </div>

              <div className="p-4 rounded bg-[#4A7A60] border border-[#4A7A60]">
                <p className="text-xs text-[#FAF7F1]">Íntegros (contagem + bytes)</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-[#FAF7F1]">
                  {auditReport.matchedCount}
                </p>
              </div>

              <div
                className={`p-4 rounded border ${
                  auditReport.missingCount + auditReport.mismatchCount > 0
                    ? 'bg-[#F7E8E6] border-[#D8B4B0]'
                    : 'bg-[#FAF7F1] border-[#E8D5CC]'
                }`}
              >
                <p className="text-xs text-[#6E5E52]">Ausentes / divergentes</p>
                <p
                  className={`mt-1 text-xl font-semibold tabular-nums ${
                    auditReport.missingCount + auditReport.mismatchCount > 0
                      ? 'text-[#8F2D2D]'
                      : 'text-[#2F5240]'
                  }`}
                >
                  {auditReport.missingCount + auditReport.mismatchCount}
                </p>
              </div>
            </div>

            {/* Detailed Audit Table */}
            <div className="overflow-x-auto rounded border border-[#E8D5CC]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#EFE4D6]/70 text-[#1B3A2E]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">Cliente / Documento</th>
                    <th className="px-3.5 py-2.5 font-semibold">assetId</th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">Esperado (B)</th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">Storage (B)</th>
                    <th className="px-3.5 py-2.5 font-semibold">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8D5CC] bg-[#FAF7F1]">
                  {auditReport.items.map((item) => (
                    <tr key={item.anexoId}>
                      <td className="px-3.5 py-2.5">
                        <p className="font-medium text-[#1A1A18]">{item.nome}</p>
                        <p className="text-[#8C7B6E]">{item.estabNome}</p>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[11px] text-[#5C4F44]">
                        {item.assetId}
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums text-[#1A1A18]">
                        {item.expectedBytes.toLocaleString('pt-BR')}
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums text-[#1A1A18]">
                        {item.actualBytes !== null
                          ? item.actualBytes.toLocaleString('pt-BR')
                          : '—'}
                      </td>
                      <td className="px-3.5 py-2.5">
                        {item.status === 'ok' ? (
                          <span className="inline-flex items-center gap-1 text-[#4A7A60] font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Conferido</span>
                          </span>
                        ) : item.status === 'ausente' ? (
                          <span className="inline-flex items-center gap-1 text-[#8F2D2D] font-medium">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>
                              {item.legacyBlobPath
                                ? 'Aguardando envio manual'
                                : 'Ausente no Storage'}
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#8A5641] font-medium">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Tamanho divergente</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {auditReport.orphanStorageFiles.length > 0 && (
              <div className="p-3.5 rounded bg-[#F6ECE6] border border-[#CDA08C] text-xs text-[#7D4D39]">
                <strong>
                  {pluralizar(auditReport.orphanStorageFiles.length, 'arquivo', 'arquivos')}{' '}
                  no Storage sem registro no banco:
                </strong>{' '}
                {auditReport.orphanStorageFiles.map((f) => f.name).join(', ')}
              </div>
            )}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Restaurar dados de demonstração?"
        description="As alterações feitas no modo demonstração serão descartadas e os estabelecimentos, anexos, checklist e visitas de exemplo voltarão ao estado inicial."
        confirmLabel="Restaurar demonstração"
        variant="danger"
        loading={resetting}
        onConfirm={async () => {
          if (!onResetDemo || resetting) return;
          setResetting(true);
          try {
            await onResetDemo();
            setAuditReport(null);
            setConfirmResetOpen(false);
          } finally {
            setResetting(false);
          }
        }}
        onCancel={() => !resetting && setConfirmResetOpen(false)}
      />
    </div>
  );
}
