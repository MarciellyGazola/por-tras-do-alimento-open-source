// Onda §79 frente C — QR code de equipamento (registro F01).
//
// O que existe aqui:
// 1. Payload do QR: URL de deep-link para o lançamento F01 com o
//    equipamento pré-selecionado, só com ids opacos de estabelecimento
//    e equipamento — nenhum dado pessoal (sem nome de pessoa, sem
//    documento) dentro do código impresso (LGPD: a etiqueta fica
//    colada no equipamento, visível para quem passar).
// 2. Gerador de QR próprio, vendorizado neste arquivo (custo zero,
//    nenhuma dependência nova): modo byte (UTF-8), correção de erro
//    nível M, versões 1–10 (até 213 bytes — de sobra para a URL do
//    deep-link). Matriz conferida contra implementação de referência
//    durante o desenvolvimento; testes travam estrutura e payload.
// 3. Texto da etiqueta imprimível (equipamento/cliente/setor +
//    instrução de uso).
//
// Fluxo de lançamento: LOGADO. Quem escaneia cai no app, faz login
// (se ainda não estiver logado) e o coordenador fia o deep-link para
// abrir Registros Diários na aba F01 com o equipamento selecionado.
// Lançamento SEM login NÃO está implementado: depende do portal do
// cliente (§56 — plano aprovado em desenho, construção ainda não
// liberada; login próprio por estabelecimento + RLS). O payload já
// nasce pronto para esse futuro: quando o portal existir, a mesma
// etiqueta passa a abrir o lançamento do cliente sem trocar o QR.

export const INSTRUCAO_ETIQUETA_QR =
  'Aponte a câmera do celular para o código e lance a temperatura deste equipamento (F01).';

export const AVISO_ETIQUETA_QR =
  'É preciso estar com login ativo no sistema para concluir o lançamento.';

export const DEPENDENCIA_QR_SEM_LOGIN =
  'Lançamento sem login depende do portal do cliente (§56): login próprio ' +
  'por estabelecimento e regras de acesso por cliente ainda não construídos. ' +
  'Até lá, o QR abre o lançamento F01 para quem já tem login; a etiqueta ' +
  'impressa não muda quando o portal entrar.';

// ---------------------------------------------------------------------------
// Payload (deep-link) — ids opacos, sem dado pessoal
// ---------------------------------------------------------------------------

const ID_OPACO_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{5,63}$/;

/**
 * Id aceito no QR: opaco (letras/dígitos/-/_), sem espaço nem @, e
 * nunca uma sequência só de dígitos com cara de documento (11–14).
 */
export function idOpacoValido(id: string): boolean {
  if (!ID_OPACO_RE.test(id)) return false;
  if (/^\d{11,14}$/.test(id)) return false;
  return true;
}

export interface PayloadQrEquipamento {
  /** Origem do app publicado, ex.: https://exemplo.com.br (sem caminho). */
  baseUrl: string;
  estabId: string;
  equipamentoId: string;
}

/**
 * Monta a URL do QR: `<base>/?registros=f01&estab=<id>&equip=<id>`.
 * Mesmo padrão de query que o App já usa (?demo=1). Lança erro com
 * mensagem clara se algum id não for opaco — melhor falhar na hora
 * de imprimir do que vazar dado pessoal numa etiqueta.
 */
export function montarPayloadQrEquipamento(args: PayloadQrEquipamento): string {
  let base: URL;
  try {
    base = new URL(args.baseUrl);
  } catch {
    throw new Error('Endereço do sistema inválido para gerar o QR.');
  }
  if (base.protocol !== 'https:' && base.protocol !== 'http:') {
    throw new Error('Endereço do sistema deve começar com https://');
  }
  if (!idOpacoValido(args.estabId) || !idOpacoValido(args.equipamentoId)) {
    throw new Error(
      'Identificadores do QR precisam ser códigos opacos do sistema ' +
        '(sem nome, documento ou contato).',
    );
  }
  const params = new URLSearchParams({
    registros: 'f01',
    estab: args.estabId,
    equip: args.equipamentoId,
  });
  return `${base.origin}/?${params.toString()}`;
}

export interface DeepLinkQrEquipamento {
  tipo: 'registro-temperatura';
  formulario: 'F01';
  estabId: string;
  equipamentoId: string;
}

/**
 * Lê o deep-link escaneado (URL completa ou só a query). Devolve null
 * para qualquer coisa que não seja um QR de equipamento válido — o
 * App ignora e segue o fluxo normal de login.
 */
export function parseDeepLinkQrEquipamento(bruto: string): DeepLinkQrEquipamento | null {
  let params: URLSearchParams;
  try {
    params = new URL(bruto, 'https://qr.local/').searchParams;
  } catch {
    return null;
  }
  if (params.get('registros') !== 'f01') return null;
  const estabId = params.get('estab') ?? '';
  const equipamentoId = params.get('equip') ?? '';
  if (!idOpacoValido(estabId) || !idOpacoValido(equipamentoId)) return null;
  return { tipo: 'registro-temperatura', formulario: 'F01', estabId, equipamentoId };
}

// ---------------------------------------------------------------------------
// Etiqueta imprimível (texto puro; o componente só desenha)
// ---------------------------------------------------------------------------

export interface DadosEtiquetaQr {
  equipamentoNome: string;
  clienteNome: string;
  setor?: string | null;
}

export interface TextoEtiquetaQr {
  titulo: string;
  linhas: string[];
  instrucao: string;
  aviso: string;
}

export function montarTextoEtiquetaQr(dados: DadosEtiquetaQr): TextoEtiquetaQr {
  const linhas = [dados.equipamentoNome.trim(), dados.clienteNome.trim()];
  if (dados.setor?.trim()) linhas.push(`Setor: ${dados.setor.trim()}`);
  return {
    titulo: 'Registro de temperatura · F01',
    linhas: linhas.filter(Boolean),
    instrucao: INSTRUCAO_ETIQUETA_QR,
    aviso: AVISO_ETIQUETA_QR,
  };
}

// ---------------------------------------------------------------------------
// Gerador de QR (código próprio, sem dependência)
//
// Modo byte, nível M, versões 1–10. Tabelas da especificação QR
// (ISO/IEC 18004): blocos de correção nível M e centros de alinhamento.
// ---------------------------------------------------------------------------

interface TabelaVersaoM {
  ecPorBloco: number;
  /** Grupos [nº de blocos, codewords de dados por bloco]. */
  grupos: Array<[number, number]>;
  alinhamento: number[];
  bitsRestantes: number;
}

const TABELA_M: TabelaVersaoM[] = [
  { ecPorBloco: 10, grupos: [[1, 16]], alinhamento: [], bitsRestantes: 0 },
  { ecPorBloco: 16, grupos: [[1, 28]], alinhamento: [6, 18], bitsRestantes: 7 },
  { ecPorBloco: 26, grupos: [[1, 44]], alinhamento: [6, 22], bitsRestantes: 7 },
  { ecPorBloco: 18, grupos: [[2, 32]], alinhamento: [6, 26], bitsRestantes: 7 },
  { ecPorBloco: 24, grupos: [[2, 43]], alinhamento: [6, 30], bitsRestantes: 7 },
  { ecPorBloco: 16, grupos: [[4, 27]], alinhamento: [6, 34], bitsRestantes: 7 },
  { ecPorBloco: 18, grupos: [[4, 31]], alinhamento: [6, 22, 38], bitsRestantes: 0 },
  { ecPorBloco: 22, grupos: [[2, 38], [2, 39]], alinhamento: [6, 24, 42], bitsRestantes: 0 },
  { ecPorBloco: 22, grupos: [[3, 36], [2, 37]], alinhamento: [6, 26, 46], bitsRestantes: 0 },
  { ecPorBloco: 26, grupos: [[4, 43], [1, 44]], alinhamento: [6, 28, 50], bitsRestantes: 0 },
];

function totalDadosCodewords(versao: number): number {
  return TABELA_M[versao - 1].grupos.reduce((soma, [n, d]) => soma + n * d, 0);
}

/** Capacidade em bytes (modo byte, nível M) da versão. */
export function capacidadeBytesQr(versao: number): number {
  // Cabeçalho: modo (4 bits) + contagem (8 bits até v9; 16 bits na v10).
  return totalDadosCodewords(versao) - (versao <= 9 ? 2 : 3);
}

// --- Campo de Galois GF(256), polinômio primitivo 0x11D ---
const GF_EXP = new Array<number>(512).fill(0);
const GF_LOG = new Array<number>(256).fill(0);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

/** Resto de Reed–Solomon (codewords de correção) de um bloco. */
function reedSolomon(dados: number[], ec: number): number[] {
  // Polinômio gerador ∏ (x − α^i), i = 0..ec−1.
  let gerador = [1];
  for (let i = 0; i < ec; i++) {
    const proximo = new Array<number>(gerador.length + 1).fill(0);
    for (let j = 0; j < gerador.length; j++) {
      proximo[j] ^= gfMul(gerador[j], GF_EXP[i]);
      proximo[j + 1] ^= gerador[j];
    }
    gerador = proximo;
  }
  const resto = new Array<number>(ec).fill(0);
  for (const byte of dados) {
    const fator = byte ^ resto.shift()!;
    resto.push(0);
    for (let i = 0; i < ec; i++) {
      resto[i] ^= gfMul(gerador[ec - 1 - i], fator);
    }
  }
  return resto;
}

/** Codewords finais (dados intercalados + correção intercalada). */
function montarCodewords(bytes: number[], versao: number): number[] {
  const totalDados = totalDadosCodewords(versao);
  const bits: number[] = [];
  const empurrar = (valor: number, n: number) => {
    for (let i = n - 1; i >= 0; i--) bits.push((valor >>> i) & 1);
  };
  empurrar(0b0100, 4); // modo byte
  empurrar(bytes.length, versao <= 9 ? 8 : 16);
  for (const b of bytes) empurrar(b, 8);
  const capacidadeBits = totalDados * 8;
  empurrar(0, Math.min(4, capacidadeBits - bits.length)); // terminador
  while (bits.length % 8 !== 0) bits.push(0);
  const dados: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
    dados.push(byte);
  }
  for (let pad = 0xec; dados.length < totalDados; pad ^= 0xec ^ 0x11) dados.push(pad);

  const tabela = TABELA_M[versao - 1];
  const blocosDados: number[][] = [];
  const blocosEc: number[][] = [];
  let pos = 0;
  for (const [nBlocos, porBloco] of tabela.grupos) {
    for (let i = 0; i < nBlocos; i++) {
      const bloco = dados.slice(pos, pos + porBloco);
      pos += porBloco;
      blocosDados.push(bloco);
      blocosEc.push(reedSolomon(bloco, tabela.ecPorBloco));
    }
  }
  const resultado: number[] = [];
  const maior = Math.max(...blocosDados.map((b) => b.length));
  for (let i = 0; i < maior; i++) {
    for (const bloco of blocosDados) if (i < bloco.length) resultado.push(bloco[i]);
  }
  for (let i = 0; i < tabela.ecPorBloco; i++) {
    for (const bloco of blocosEc) resultado.push(bloco[i]);
  }
  return resultado;
}

function bitEm(valor: number, i: number): boolean {
  return ((valor >>> i) & 1) !== 0;
}

function mascaraAplica(mascara: number, linha: number, coluna: number): boolean {
  const r = linha;
  const c = coluna;
  switch (mascara) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function desenharMatriz(codewords: number[], versao: number, mascara: number): boolean[][] {
  const tamanho = versao * 4 + 17;
  const modulos: boolean[][] = Array.from({ length: tamanho }, () => new Array(tamanho).fill(false));
  const funcao: boolean[][] = Array.from({ length: tamanho }, () => new Array(tamanho).fill(false));
  const marcar = (x: number, y: number, escuro: boolean) => {
    if (x >= 0 && x < tamanho && y >= 0 && y < tamanho) {
      modulos[y][x] = escuro;
      funcao[y][x] = true;
    }
  };

  // Temporização
  for (let i = 0; i < tamanho; i++) {
    marcar(6, i, i % 2 === 0);
    marcar(i, 6, i % 2 === 0);
  }
  // Padrões de localização (cantos) com separadores
  const localizador = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        marcar(cx + dx, cy + dy, dist !== 2 && dist !== 4);
      }
    }
  };
  localizador(3, 3);
  localizador(tamanho - 4, 3);
  localizador(3, tamanho - 4);
  // Padrões de alinhamento
  const centros = TABELA_M[versao - 1].alinhamento;
  for (const cy of centros) {
    for (const cx of centros) {
      const canto =
        (cx === centros[0] && cy === centros[0]) ||
        (cx === centros[0] && cy === centros[centros.length - 1]) ||
        (cx === centros[centros.length - 1] && cy === centros[0]);
      if (canto) continue;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          marcar(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
  }
  // Reserva de formato (preenchida no fim) e módulo escuro
  const reservarFormato = () => {
    for (let i = 0; i <= 5; i++) marcar(8, i, true);
    marcar(8, 7, true);
    marcar(8, 8, true);
    marcar(7, 8, true);
    for (let i = 9; i < 15; i++) marcar(14 - i, 8, true);
    for (let i = 0; i < 8; i++) marcar(tamanho - 1 - i, 8, true);
    for (let i = 8; i < 15; i++) marcar(8, tamanho - 15 + i, true);
    marcar(8, tamanho - 8, true);
  };
  reservarFormato();
  // Informação de versão (v7+)
  if (versao >= 7) {
    let resto = versao;
    for (let i = 0; i < 12; i++) resto = (resto << 1) ^ ((resto >>> 11) * 0x1f25);
    const bitsVersao = (versao << 12) | resto;
    for (let i = 0; i < 18; i++) {
      const escuro = bitEm(bitsVersao, i);
      marcar(tamanho - 11 + (i % 3), Math.floor(i / 3), escuro);
      marcar(Math.floor(i / 3), tamanho - 11 + (i % 3), escuro);
    }
  }

  // Dados em zigue-zague, da direita para a esquerda, pulando a coluna 6
  const totalBits = codewords.length * 8 + TABELA_M[versao - 1].bitsRestantes;
  let indiceBit = 0;
  for (let direita = tamanho - 1; direita >= 1; direita -= 2) {
    if (direita === 6) direita = 5;
    for (let vertical = 0; vertical < tamanho; vertical++) {
      for (let j = 0; j < 2; j++) {
        const x = direita - j;
        const paraCima = ((direita + 1) & 2) === 0;
        const y = paraCima ? tamanho - 1 - vertical : vertical;
        if (!funcao[y][x] && indiceBit < totalBits) {
          let escuro = false;
          if (indiceBit < codewords.length * 8) {
            escuro = bitEm(codewords[indiceBit >>> 3], 7 - (indiceBit & 7));
          }
          if (mascaraAplica(mascara, y, x)) escuro = !escuro;
          modulos[y][x] = escuro;
          indiceBit++;
        }
      }
    }
  }

  // Informação de formato: nível M (00) + máscara, BCH + máscara fixa
  const dadosFormato = mascara; // (00 << 3) | mascara
  let restoFormato = dadosFormato;
  for (let i = 0; i < 10; i++) restoFormato = (restoFormato << 1) ^ ((restoFormato >>> 9) * 0x537);
  const bitsFormato = ((dadosFormato << 10) | restoFormato) ^ 0x5412;
  for (let i = 0; i <= 5; i++) marcar(8, i, bitEm(bitsFormato, i));
  marcar(8, 7, bitEm(bitsFormato, 6));
  marcar(8, 8, bitEm(bitsFormato, 7));
  marcar(7, 8, bitEm(bitsFormato, 8));
  for (let i = 9; i < 15; i++) marcar(14 - i, 8, bitEm(bitsFormato, i));
  for (let i = 0; i < 8; i++) marcar(tamanho - 1 - i, 8, bitEm(bitsFormato, i));
  for (let i = 8; i < 15; i++) marcar(8, tamanho - 15 + i, bitEm(bitsFormato, i));
  marcar(8, tamanho - 8, true); // módulo escuro
  return modulos;
}

/** Penalidade da máscara (regras da especificação) — menor é melhor. */
function penalidade(modulos: boolean[][]): number {
  const tamanho = modulos.length;
  let pontos = 0;
  const linhasEColunas: boolean[][] = [...modulos];
  for (let x = 0; x < tamanho; x++) linhasEColunas.push(modulos.map((linha) => linha[x]));
  for (const sequencia of linhasEColunas) {
    // Sequências de 5+ módulos iguais
    let corrida = 1;
    for (let i = 1; i <= tamanho; i++) {
      if (i < tamanho && sequencia[i] === sequencia[i - 1]) {
        corrida++;
      } else {
        if (corrida >= 5) pontos += 3 + (corrida - 5);
        corrida = 1;
      }
    }
    // Padrão parecido com localizador
    for (let i = 0; i + 11 <= tamanho; i++) {
      const janela = sequencia.slice(i, i + 11).map((b) => (b ? '1' : '0')).join('');
      if (janela === '10111010000' || janela === '00001011101') pontos += 40;
    }
  }
  // Blocos 2×2 iguais
  for (let y = 0; y < tamanho - 1; y++) {
    for (let x = 0; x < tamanho - 1; x++) {
      const v = modulos[y][x];
      if (v === modulos[y][x + 1] && v === modulos[y + 1][x] && v === modulos[y + 1][x + 1]) {
        pontos += 3;
      }
    }
  }
  // Proporção de módulos escuros longe de 50%
  const escuros = modulos.flat().filter(Boolean).length;
  const percentual = (escuros / (tamanho * tamanho)) * 100;
  pontos += Math.floor(Math.abs(percentual - 50) / 5) * 10;
  return pontos;
}

export interface MatrizQr {
  versao: number;
  mascara: number;
  tamanho: number;
  /** modulos[linha][coluna]; true = módulo escuro. Sem margem. */
  modulos: boolean[][];
}

export interface OpcoesMatrizQr {
  /** Força a máscara (0–7); padrão: a de menor penalidade. */
  mascara?: number;
  /** Versão mínima (1–10); padrão: a menor que cabe. */
  versaoMinima?: number;
}

/**
 * Gera a matriz do QR do texto (UTF-8, nível M, versões 1–10).
 * Lança erro se o texto passar de 213 bytes.
 */
export function gerarMatrizQr(texto: string, opcoes: OpcoesMatrizQr = {}): MatrizQr {
  const bytes = [...new TextEncoder().encode(texto)];
  let versao = Math.max(1, opcoes.versaoMinima ?? 1);
  while (versao <= 10 && bytes.length > capacidadeBytesQr(versao)) versao++;
  if (versao > 10) {
    throw new Error(
      `Texto longo demais para o QR do equipamento (${bytes.length} bytes; máximo ${capacidadeBytesQr(10)}).`,
    );
  }
  const codewords = montarCodewords(bytes, versao);
  const mascaras =
    opcoes.mascara !== undefined ? [opcoes.mascara] : [0, 1, 2, 3, 4, 5, 6, 7];
  let melhor: MatrizQr | null = null;
  let menorPenalidade = Infinity;
  for (const mascara of mascaras) {
    const modulos = desenharMatriz(codewords, versao, mascara);
    const pontos = penalidade(modulos);
    if (pontos < menorPenalidade) {
      menorPenalidade = pontos;
      melhor = { versao, mascara, tamanho: modulos.length, modulos };
    }
  }
  return melhor!;
}

/**
 * SVG imprimível do QR (fundo branco, margem de silêncio incluída).
 * Módulos escuros viram um único path — arquivo leve para imprimir.
 */
export function gerarSvgQr(
  texto: string,
  opcoes: { modulo?: number; margem?: number } = {},
): string {
  const { tamanho, modulos } = gerarMatrizQr(texto);
  const modulo = opcoes.modulo ?? 8;
  const margem = opcoes.margem ?? 4;
  const lado = (tamanho + margem * 2) * modulo;
  let caminho = '';
  for (let y = 0; y < tamanho; y++) {
    let x = 0;
    while (x < tamanho) {
      if (!modulos[y][x]) {
        x++;
        continue;
      }
      let fim = x;
      while (fim < tamanho && modulos[y][fim]) fim++;
      const px = (x + margem) * modulo;
      const py = (y + margem) * modulo;
      const largura = (fim - x) * modulo;
      caminho += `M${px} ${py}h${largura}v${modulo}h${-largura}z`;
      x = fim;
    }
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" ` +
    `viewBox="0 0 ${lado} ${lado}" role="img" aria-label="QR code do equipamento">` +
    `<rect width="${lado}" height="${lado}" fill="#ffffff"/>` +
    `<path d="${caminho}" fill="#000000"/></svg>`
  );
}
