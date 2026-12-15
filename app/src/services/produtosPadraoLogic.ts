import {
  PRODUTO_PADRAO_CATEGORIA_LABEL,
  type ProdutoPadrao,
  type ProdutoPadraoCategoria,
  type TipoProduto,
} from '../types/domain';
import { matchesAccentInsensitive, normalizeSearch } from '../utils/search';
import { enriquecerProdutoPadraoNivel3 } from './catalogoNivel3Logic';

export type ProdutoPadraoCategoriaFilter = 'todas' | ProdutoPadraoCategoria;
export type ProdutoPadraoNivelFilter = 'todos' | 1 | 2;
export type ProdutoPadraoStatusFilter = 'todos' | 'vigente' | 'revogada';
/** §91 — filtro da camada nível 3: RTIQ confirmado × quarentena. */
export type ProdutoPadraoQuarentenaFilter =
  | 'todos'
  | 'confirmado'
  | 'quarentena';

export interface FiltroProdutosPadrao {
  busca: string;
  categoria: ProdutoPadraoCategoriaFilter;
  nivel: ProdutoPadraoNivelFilter;
  status: ProdutoPadraoStatusFilter;
  quarentena?: ProdutoPadraoQuarentenaFilter;
}

export const FILTRO_PRODUTOS_PADRAO_INICIAL: FiltroProdutosPadrao = {
  busca: '',
  categoria: 'todas',
  nivel: 'todos',
  status: 'todos',
};

/**
 * Onda §60 — filtro do catálogo de produtos padrão (migração 028).
 * A busca é sem acento e cobre nome-padrão, sinônimos, subtipos,
 * norma, artigo e slug da norma — é assim que a RT acha "carne seca"
 * (sinônimo de charque) ou "IN 4/2000" sem saber o slug exato.
 */
export function filtrarProdutosPadrao(
  lista: ProdutoPadrao[],
  filtro: FiltroProdutosPadrao
): ProdutoPadrao[] {
  const busca = filtro.busca.trim();
  return lista
    .filter((p) => {
      if (filtro.categoria !== 'todas' && p.categoria !== filtro.categoria) {
        return false;
      }
      if (filtro.nivel !== 'todos' && p.nivel !== filtro.nivel) return false;
      if (filtro.status !== 'todos' && p.status !== filtro.status) return false;
      if (filtro.quarentena && filtro.quarentena !== 'todos') {
        const emQuarentena = enriquecerProdutoPadraoNivel3(p).emQuarentena;
        if (filtro.quarentena === 'quarentena' && !emQuarentena) return false;
        if (filtro.quarentena === 'confirmado' && emQuarentena) return false;
      }
      if (
        busca &&
        !matchesAccentInsensitive(busca, [
          p.nomePadrao,
          ...p.sinonimos,
          ...p.subtipos.map((s) => s.nome),
          p.normaRef,
          p.artigoRef,
          p.normaSlug,
          ...enriquecerProdutoPadraoNivel3(p).pacTemas,
        ])
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => a.nomePadrao.localeCompare(b.nomePadrao, 'pt-BR'));
}

/**
 * Onda §62 (bug 2 do §61) — validação do vínculo produto ×
 * produto-padrão. O select livre da §60 aceitava "Mel" (categoria
 * mel_apicolas) como padrão de uma Linguiça sem aviso; aqui a trava
 * é pura e compartilhada pelo formulário do produto, pela ação
 * "Vincular a produto" do catálogo e pela sinalização de legados.
 *
 * - `bloqueio`: não grava (id fora do catálogo, padrão revogado,
 *   categoria incompatível com o tipo do produto).
 * - `aviso`: grava, mas mostra (nome divergente, nível 2 só
 *   definição, referência conferida em espelho).
 * - `ok`: sem vínculo ou vínculo coerente, sem mensagens.
 *
 * Produto NÃO tem campo categoria e não ganha um: a categoria vem
 * do padrão (JOIN). A única trava de categoria é a que o tipo de
 * produto já declara — `tipoProduto='linguica'` exige padrão de
 * `carnes`. Não preencher `tipoProduto` a partir do padrão.
 */
export interface ValidacaoVinculoProduto {
  nivel: 'ok' | 'aviso' | 'bloqueio';
  mensagens: string[];
}

export interface ProdutoParaValidacaoVinculo {
  nome: string;
  tipoProduto: TipoProduto | null;
  produtoPadraoId: string | null;
}

function nomeCorrespondeAoPadrao(nome: string, padrao: ProdutoPadrao): boolean {
  const nomeNorm = normalizeSearch(nome);
  if (!nomeNorm) return true; // nome ainda vazio: nada a conferir
  const candidatos = [
    padrao.nomePadrao,
    ...padrao.sinonimos,
    ...padrao.subtipos.map((s) => s.nome),
  ];
  return candidatos.some((candidato) => {
    const candidatoNorm = normalizeSearch(candidato);
    return (
      candidatoNorm.length > 0 &&
      (nomeNorm.includes(candidatoNorm) || candidatoNorm.includes(nomeNorm))
    );
  });
}

export function validarVinculoProduto(
  produto: ProdutoParaValidacaoVinculo,
  padrao: ProdutoPadrao | null
): ValidacaoVinculoProduto {
  // Sem vínculo nunca é problema: o vínculo é opcional (§60).
  if (!produto.produtoPadraoId) {
    return { nivel: 'ok', mensagens: [] };
  }

  // Vínculo apontando para fora do catálogo (slug inexistente ou
  // catálogo não carregado): não dá para confiar no vínculo.
  if (!padrao) {
    return {
      nivel: 'bloqueio',
      mensagens: [
        `O produto-padrão vinculado (${produto.produtoPadraoId}) não está no catálogo — remova o vínculo ou escolha outro padrão.`,
      ],
    };
  }

  const bloqueios: string[] = [];
  const avisos: string[] = [];

  if (padrao.status === 'revogada') {
    bloqueios.push(
      `O padrão "${padrao.nomePadrao}" está revogado — padrão revogado não pode ser vinculado. Escolha outro padrão ou remova o vínculo.`
    );
  }

  if (produto.tipoProduto === 'linguica' && padrao.categoria !== 'carnes') {
    bloqueios.push(
      `Categoria incompatível: produto do tipo linguiça só pode vincular a padrão de ${PRODUTO_PADRAO_CATEGORIA_LABEL.carnes}, mas "${padrao.nomePadrao}" é de ${PRODUTO_PADRAO_CATEGORIA_LABEL[padrao.categoria]}.`
    );
  }

  if (!nomeCorrespondeAoPadrao(produto.nome, padrao)) {
    avisos.push(
      `O nome do produto ("${produto.nome.trim()}") não corresponde ao nome-padrão "${padrao.nomePadrao}" nem aos sinônimos/subtipos — confira se o vínculo é esse mesmo.`
    );
  }

  if (padrao.nivel === 2) {
    avisos.push(
      `"${padrao.nomePadrao}" é nível 2: só definição, sem RTIQ de parâmetros.`
    );
  }

  if (!padrao.fonteOficial) {
    avisos.push(
      `A referência de "${padrao.nomePadrao}" foi conferida em espelho — conferir na fonte oficial.`
    );
  }

  if (bloqueios.length > 0) {
    return { nivel: 'bloqueio', mensagens: [...bloqueios, ...avisos] };
  }
  if (avisos.length > 0) {
    return { nivel: 'aviso', mensagens: avisos };
  }
  return { nivel: 'ok', mensagens: [] };
}

export interface VinculoProdutoIncoerente<T extends ProdutoParaValidacaoVinculo> {
  produto: T;
  validacao: ValidacaoVinculoProduto;
}

/**
 * Sinalização de legados (§62): produtos cujo vínculo ATUAL é
 * bloqueio ou aviso, para a RT conferir um a um. Sem vínculo não
 * entra; nenhum dado é alterado automaticamente.
 */
export function listarVinculosIncoerentes<T extends ProdutoParaValidacaoVinculo>(
  produtos: T[],
  catalogo: ProdutoPadrao[]
): Array<VinculoProdutoIncoerente<T>> {
  const porId = new Map(catalogo.map((p) => [p.id, p]));
  const incoerentes: Array<VinculoProdutoIncoerente<T>> = [];
  for (const produto of produtos) {
    if (!produto.produtoPadraoId) continue;
    const validacao = validarVinculoProduto(
      produto,
      porId.get(produto.produtoPadraoId) ?? null
    );
    if (validacao.nivel !== 'ok') {
      incoerentes.push({ produto, validacao });
    }
  }
  return incoerentes;
}
