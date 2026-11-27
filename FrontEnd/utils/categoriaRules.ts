import { CategoriaProduto, CategoriaProdutoResumo } from '@/types/estoque/categoriaProduto';

/**
 * Referência mínima de categoria para resolução de regras herdadas.
 * Aceita tanto a categoria completa (`CategoriaProduto`) quanto o resumo
 * (`CategoriaProdutoResumo`) emitido nos endpoints de produto.
 */
export type CategoriaRef = Pick<CategoriaProduto, 'id'> &
  Partial<Pick<CategoriaProduto, 'categoria_pai_id' | 'rastreia_lote_validade' | 'is_antimicrobiano' | 'is_psicotropico'>>;

export interface ControlesCategoria {
  rastreia_lote_validade: boolean;
  is_antimicrobiano: boolean;
  is_psicotropico: boolean;
}

/**
 * Monta a cadeia de categorias (folha → raiz) de uma categoria.
 * A categoria informada é resolvida contra a lista completa para obter os
 * campos de controle mesmo quando apenas um resumo está disponível.
 */
export function montarCadeiaCategoria(
  categoria: CategoriaRef | CategoriaProdutoResumo | null | undefined,
  categorias: CategoriaProduto[]
): CategoriaProduto[] {
  const cadeia: CategoriaProduto[] = [];
  if (!categoria) return cadeia;

  const visitados = new Set<number>();
  const raiz = categoria as CategoriaRef;
  let atual: CategoriaRef | undefined = raiz;

  while (atual && !visitados.has(atual.id)) {
    visitados.add(atual.id);
    const completa = categorias.find((c) => c.id === atual!.id);
    const no: CategoriaRef = completa ?? atual;
    cadeia.push(no as CategoriaProduto);
    atual = no.categoria_pai_id ? categorias.find((c) => c.id === no.categoria_pai_id) : undefined;
  }

  return cadeia;
}

/**
 * Resolve os controles efetivos de uma categoria percorrendo toda a cadeia
 * (categoria + pais) e aplicando OR sobre os flags de controle.
 */
export function resolverControlesCategoria(
  categoria: CategoriaRef | CategoriaProdutoResumo | null | undefined,
  categorias: CategoriaProduto[]
): ControlesCategoria {
  const cadeia = montarCadeiaCategoria(categoria, categorias);
  return cadeia.reduce<ControlesCategoria>(
    (acc, c) => ({
      rastreia_lote_validade: acc.rastreia_lote_validade || !!c.rastreia_lote_validade,
      is_antimicrobiano: acc.is_antimicrobiano || !!c.is_antimicrobiano,
      is_psicotropico: acc.is_psicotropico || !!c.is_psicotropico,
    }),
    { rastreia_lote_validade: false, is_antimicrobiano: false, is_psicotropico: false }
  );
}

/**
 * Indica se o produto exige controle de lote e validade (pela cadeia da categoria).
 */
export function produtoExigeLote(
  produto: { categoria?: CategoriaRef | CategoriaProdutoResumo | null } | null | undefined,
  categorias: CategoriaProduto[]
): boolean {
  return resolverControlesCategoria(produto?.categoria, categorias).rastreia_lote_validade;
}

/**
 * Mensagem de validação usada nos formulários de movimentação, alinhada à
 * rejeição do backend.
 */
export function mensagemLoteObrigatorio(nomeProduto: string): string {
  return `O produto '${nomeProduto}' exige controle de lote e validade.`;
}
