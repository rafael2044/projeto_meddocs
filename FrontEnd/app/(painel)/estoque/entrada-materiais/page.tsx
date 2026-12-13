'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  IconButton,
  Input,
  Portal,
  Select,
  Stack,
  Table,
  Text,
  Textarea,
  chakra,
  createListCollection,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Can } from '@/components/Can';
import { BuscadorAutocomplete } from '@/components/BuscadorAutocomplete';
import { InfoModal } from '@/components/InfoModal';
import { EspelhoMovimentacaoModal } from '@/components/movimentacao_estoque/EspelhoMovimentacaoModal';
import { AlmoxarifadoFormModal } from '@/components/almoxarifado/AlmoxarifadoFormModal';
import { FornecedorFormModal } from '@/components/fornecedor/FornecedorFormModal';
import { NotaFiscalFormModal } from '@/components/financeiro/NotaFiscalFormModal';
import { useAuth } from '@/contexts/AuthContext';
import { estoqueService } from '@/services/estoqueService';
import { fornecedorService } from '@/services/fornecedorService';
import { produtoService } from '@/services/produtoService';
import { categoriaProdutoService } from '@/services/categoriaProdutoService';
import { unidadeMedidaService } from '@/services/unidadeMedidaService';
import { notaFiscalService } from '@/services/financeiroDocumentoService';
import { movimentacaoService } from '@/services/movimentacaoService';
import {
  Estoque,
  LoteCreate,
  MovimentacaoEstoqueCreate,
  Produto,
  TipoEntradaMaterial,
  TipoMovimentacao,
} from '@/types/estoque/estoque';
import { CategoriaProduto } from '@/types/estoque/categoriaProduto';
import { Fornecedor } from '@/types/estoque/fornecedor';
import { UnidadeMedida } from '@/types/estoque/unidadeMedida';
import { NotaFiscal } from '@/types/financeiro/financeiroDocumento';
import { mensagemLoteObrigatorio, produtoExigeLote } from '@/utils/categoriaRules';
import { getApiErrorMessage } from '@/utils/apiError';

interface ItemEntradaLocal {
  id_temp: string;
  produto_id: number;
  produto_nome: string;
  produto_unidade: string;
  quantidade: number;
  valor_unitario: number;
  valor_total: number;
  unidade_entrada_id?: number;
  unidade_entrada_sigla?: string;
  quantidade_embalagem?: number;
  fator_conversao_entrada?: number;
  valor_embalagem?: number;
  lote_info?: LoteCreate;
  numero_lote_display?: string;
  data_validade_display?: string;
}

function getAgoraLocalInput(): string {
  const agora = new Date();
  agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
  return agora.toISOString().slice(0, 16);
}

function parseNumber(val: string | number | undefined | null): number {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const normalized = String(val).trim().replace(',', '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : 0;
}

function formatarMoeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isFinite(valor) ? valor : 0);
}

function formatarQtd(valor: number, maxFractionDigits = 4): string {
  return (Number.isFinite(valor) ? valor : 0).toLocaleString('pt-BR', {
    maximumFractionDigits: maxFractionDigits,
  });
}

export default function EntradaMateriaisPage() {
  const { permissions, user } = useAuth();
  const podeConsultarNotasFiscais =
    user?.role_nome === 'ADMINISTRADOR' || permissions.includes('nota_fiscal:ler');

  // Dados de apoio
  const [estoques, setEstoques] = useState<Estoque[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [notasFiscais, setNotasFiscais] = useState<NotaFiscal[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [categorias, setCategorias] = useState<CategoriaProduto[]>([]);
  const [unidades, setUnidades] = useState<UnidadeMedida[]>([]);
  const [loadingApoio, setLoadingApoio] = useState(true);
  const [loadingProdutos, setLoadingProdutos] = useState(false);

  // Cabeçalho da entrada
  const [tipoEntrada, setTipoEntrada] = useState<TipoEntradaMaterial>(TipoEntradaMaterial.COMPRA);
  const [estoqueDestinoId, setEstoqueDestinoId] = useState<string>('');
  const [dataMovimentacao, setDataMovimentacao] = useState<string>(getAgoraLocalInput);
  const [fornecedorId, setFornecedorId] = useState<string>('');
  const [notaFiscalId, setNotaFiscalId] = useState<string>('');
  const [numeroNotaFiscal, setNumeroNotaFiscal] = useState<string>('');
  const [observacao, setObservacao] = useState<string>('');

  // Formulário do item atual
  const [produtoId, setProdutoId] = useState<number | string>('');
  const [usarConversaoEmbalagem, setUsarConversaoEmbalagem] = useState(false);

  // Modo direto (1:1)
  const [quantidadeDireta, setQuantidadeDireta] = useState<string>('');
  const [valorUnitarioDireto, setValorUnitarioDireto] = useState<string>('');

  // Modo embalagem (conversão automática)
  const [unidadeEntradaId, setUnidadeEntradaId] = useState<string>('');
  const [quantidadeEmbalagem, setQuantidadeEmbalagem] = useState<string>('');
  const [fatorConversao, setFatorConversao] = useState<string>('');
  const [valorEmbalagem, setValorEmbalagem] = useState<string>('');

  // Lote / Validade
  const [numeroLote, setNumeroLote] = useState<string>('');
  const [dataValidade, setDataValidade] = useState<string>('');

  // Carrinho e feedback
  const [itens, setItens] = useState<ItemEntradaLocal[]>([]);
  const [itemEditandoId, setItemEditandoId] = useState<string | null>(null);
  const preenchendoEdicaoRef = useRef(false);
  const formItemRef = useRef<HTMLDivElement>(null);
  const [erro, setErro] = useState<string>('');
  const [salvando, setSalvando] = useState(false);
  const erroRef = useRef<HTMLDivElement>(null);

  // Modais auxiliares
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isEstoqueModalOpen, setIsEstoqueModalOpen] = useState(false);
  const [isFornecedorModalOpen, setIsFornecedorModalOpen] = useState(false);
  const [isNotaFiscalModalOpen, setIsNotaFiscalModalOpen] = useState(false);
  const [isEspelhoOpen, setIsEspelhoOpen] = useState(false);
  const [dadosParaEspelho, setDadosParaEspelho] = useState<any | null>(null);

  useEffect(() => {
    if (erro && erroRef.current) {
      erroRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [erro]);

  useEffect(() => {
    let cancelado = false;

    async function carregarListas() {
      setLoadingApoio(true);
      try {
        const [resEstoques, resFornecedores, resCategorias, resUnidades] = await Promise.all([
          estoqueService.lists(0, 100, undefined, true),
          fornecedorService.lists(0, 200, undefined, undefined, true),
          categoriaProdutoService.listar(),
          unidadeMedidaService.listar(undefined, undefined, true),
        ]);

        if (cancelado) return;
        setEstoques(resEstoques.dados || []);
        setFornecedores(resFornecedores.dados || []);
        setCategorias(resCategorias || []);
        setUnidades(resUnidades || []);

        if (podeConsultarNotasFiscais) {
          const resNotas = await notaFiscalService.list({ limit: 500 }).catch(() => null);
          if (!cancelado) setNotasFiscais(resNotas?.dados || []);
        }
      } catch {
        if (!cancelado) toast.error('Erro ao carregar dados de apoio.');
      } finally {
        if (!cancelado) setLoadingApoio(false);
      }
    }

    async function carregarProdutos() {
      setLoadingProdutos(true);
      try {
        const limite = 500;
        const primeira = await produtoService.lists(0, limite, undefined, undefined, undefined, false, true);
        const todos = [...primeira.dados];
        for (let p = 1; p < primeira.total_paginas && !cancelado; p++) {
          const resp = await produtoService.lists(p * limite, limite, undefined, undefined, undefined, false, true);
          todos.push(...resp.dados);
        }
        if (!cancelado) setProdutos(todos);
      } catch {
        if (!cancelado) toast.error('Erro ao carregar lista de produtos.');
      } finally {
        if (!cancelado) setLoadingProdutos(false);
      }
    }

    void carregarListas();
    void carregarProdutos();

    return () => {
      cancelado = true;
    };
  }, [podeConsultarNotasFiscais]);

  const produtoSelecionado = useMemo(
    () => produtos.find((p) => p.id === Number(produtoId)) || null,
    [produtos, produtoId]
  );

  const siglaBase = produtoSelecionado?.unidade?.sigla || produtoSelecionado?.unidade_nome || 'UN';

  const exigeLote = useMemo(() => {
    if (!produtoSelecionado) return false;
    return produtoExigeLote(produtoSelecionado, categorias);
  }, [produtoSelecionado, categorias]);

  const unidadeEntradaSelecionada = useMemo(
    () => unidades.find((u) => String(u.id) === String(unidadeEntradaId)) || null,
    [unidades, unidadeEntradaId]
  );

  const permiteValorZero =
    tipoEntrada === TipoEntradaMaterial.DOACAO || tipoEntrada === TipoEntradaMaterial.EMPRESTIMO;

  const labelFornecedor =
    tipoEntrada === TipoEntradaMaterial.DOACAO
      ? 'Doador (Empresa / Fornecedor)'
      : tipoEntrada === TipoEntradaMaterial.EMPRESTIMO
        ? 'Empresa / Fornecedor (Empréstimo)'
        : 'Fornecedor';

  const placeholderFornecedor =
    tipoEntrada === TipoEntradaMaterial.DOACAO
      ? 'Selecione a empresa doadora...'
      : tipoEntrada === TipoEntradaMaterial.EMPRESTIMO
        ? 'Selecione a empresa emprestadora...'
        : 'Selecione o fornecedor...';

  // Ao trocar produto, preenche custo de referência e limpa inputs do item
  useEffect(() => {
    if (preenchendoEdicaoRef.current) {
      preenchendoEdicaoRef.current = false;
      return;
    }
    if (produtoSelecionado) {
      setValorUnitarioDireto(
        permiteValorZero
          ? '0'
          : produtoSelecionado.valor_unitario
            ? String(produtoSelecionado.valor_unitario)
            : ''
      );
      setQuantidadeDireta('');
      setUsarConversaoEmbalagem(false);
      setUnidadeEntradaId('');
      setQuantidadeEmbalagem('');
      setFatorConversao('');
      setValorEmbalagem(permiteValorZero ? '0' : '');
      setNumeroLote('');
      setDataValidade('');
    } else {
      setValorUnitarioDireto('');
      setQuantidadeDireta('');
      setUsarConversaoEmbalagem(false);
      setUnidadeEntradaId('');
      setQuantidadeEmbalagem('');
      setFatorConversao('');
      setValorEmbalagem('');
      setNumeroLote('');
      setDataValidade('');
    }
  }, [produtoSelecionado, permiteValorZero]);

  // Cálculos em tempo real da conversão
  const previewConversao = useMemo(() => {
    const qtdEmb = parseNumber(quantidadeEmbalagem);
    const fator = parseNumber(fatorConversao);
    const valEmb = parseNumber(valorEmbalagem);

    const qtdBase = qtdEmb > 0 && fator > 0 ? qtdEmb * fator : 0;
    const custoUnitBase = valEmb > 0 && fator > 0 ? valEmb / fator : 0;
    const totalItem = qtdEmb > 0 && valEmb > 0 ? qtdEmb * valEmb : 0;

    return { qtdEmb, fator, valEmb, qtdBase, custoUnitBase, totalItem };
  }, [quantidadeEmbalagem, fatorConversao, valorEmbalagem]);

  const previewDireto = useMemo(() => {
    const qtd = parseNumber(quantidadeDireta);
    const unit = parseNumber(valorUnitarioDireto);
    return { qtd, unit, total: qtd > 0 && unit > 0 ? qtd * unit : 0 };
  }, [quantidadeDireta, valorUnitarioDireto]);

  // Coleções de Select
  const estoquesCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Selecione o almoxarifado de destino...' },
          ...estoques.map((e) => ({ value: String(e.id), label: e.nome })),
        ],
      }),
    [estoques]
  );

  const fornecedoresCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: placeholderFornecedor },
          ...fornecedores.map((f) => ({
            value: String(f.id),
            label: f.nome_fantasia ? `${f.razao_social} (${f.nome_fantasia})` : f.razao_social,
          })),
        ],
      }),
    [fornecedores, placeholderFornecedor]
  );

  const notasCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Sem vínculo com NF financeira' },
          ...notasFiscais.map((nf) => ({
            value: String(nf.id),
            label: `NF ${nf.numero}${nf.fornecedor?.razao_social ? ` — ${nf.fornecedor.razao_social}` : ''}`,
          })),
        ],
      }),
    [notasFiscais]
  );

  const unidadesEntradaCollection = useMemo(
    () =>
      createListCollection({
        items: [
          { value: '', label: 'Selecione a embalagem (ex.: CX, FD, PCT)...' },
          ...unidades.map((u) => ({
            value: String(u.id),
            label: `${u.sigla} — ${u.nome}`,
          })),
        ],
      }),
    [unidades]
  );

  const handleSelecionarNotaFiscal = (idNota: string) => {
    setNotaFiscalId(idNota);
    if (!idNota) return;
    const nota = notasFiscais.find((n) => String(n.id) === idNota);
    if (nota) {
      setNumeroNotaFiscal(nota.numero || '');
      if (nota.fornecedor_id) {
        setFornecedorId(String(nota.fornecedor_id));
      }
    }
  };

  const handleAdicionarItem = () => {
    setErro('');

    if (!estoqueDestinoId) {
      setErro('Selecione o almoxarifado de destino antes de adicionar itens.');
      return;
    }

    if (!produtoSelecionado) {
      setErro('Selecione um produto para adicionar à entrada.');
      return;
    }

    let qtdFinal = 0;
    let valorUnitarioFinal = 0;
    let valorTotalFinal = 0;
    let dadosEmbalagem: Partial<ItemEntradaLocal> = {};

    if (usarConversaoEmbalagem) {
      if (!unidadeEntradaId || !unidadeEntradaSelecionada) {
        setErro('Selecione a unidade de armazenamento/embalagem para realizar a conversão.');
        return;
      }
      if (previewConversao.qtdEmb <= 0) {
        setErro('Informe uma quantidade de embalagens maior que zero.');
        return;
      }
      if (previewConversao.fator <= 0) {
        setErro('Informe um fator de conversão maior que zero.');
        return;
      }
      if (previewConversao.valEmb < 0 || (!permiteValorZero && previewConversao.valEmb <= 0)) {
        setErro(
          permiteValorZero
            ? 'O valor da embalagem não pode ser negativo.'
            : 'Informe o valor unitário da embalagem maior que zero.'
        );
        return;
      }

      qtdFinal = Number(previewConversao.qtdBase.toFixed(6));
      valorUnitarioFinal = Number(previewConversao.custoUnitBase.toFixed(6));
      valorTotalFinal = Number(previewConversao.totalItem.toFixed(6));

      dadosEmbalagem = {
        unidade_entrada_id: unidadeEntradaSelecionada.id,
        unidade_entrada_sigla: unidadeEntradaSelecionada.sigla,
        quantidade_embalagem: previewConversao.qtdEmb,
        fator_conversao_entrada: previewConversao.fator,
        valor_embalagem: previewConversao.valEmb,
      };
    } else {
      if (previewDireto.qtd <= 0) {
        setErro('Informe uma quantidade maior que zero.');
        return;
      }
      if (previewDireto.unit < 0 || (!permiteValorZero && previewDireto.unit <= 0)) {
        setErro(
          permiteValorZero
            ? 'O valor unitário não pode ser negativo.'
            : 'Informe um valor unitário maior que zero.'
        );
        return;
      }
      qtdFinal = Number(previewDireto.qtd.toFixed(6));
      valorUnitarioFinal = Number(previewDireto.unit.toFixed(6));
      valorTotalFinal = Number(previewDireto.total.toFixed(6));
    }

    const loteLimpo = numeroLote.trim();
    if (exigeLote && (!loteLimpo || !dataValidade)) {
      setErro(mensagemLoteObrigatorio(produtoSelecionado.nome));
      return;
    }
    if ((loteLimpo && !dataValidade) || (!loteLimpo && dataValidade)) {
      setErro('Para registrar lote, informe tanto o número do lote quanto a data de validade.');
      return;
    }

    const loteInfo: LoteCreate | undefined =
      loteLimpo && dataValidade
        ? { numero_lote: loteLimpo, data_validade: dataValidade }
        : undefined;

    const novoItem: ItemEntradaLocal = {
      id_temp: itemEditandoId ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      produto_id: produtoSelecionado.id,
      produto_nome: produtoSelecionado.nome,
      produto_unidade: siglaBase,
      quantidade: qtdFinal,
      valor_unitario: valorUnitarioFinal,
      valor_total: valorTotalFinal,
      ...dadosEmbalagem,
      lote_info: loteInfo,
      numero_lote_display: loteLimpo || undefined,
      data_validade_display: dataValidade || undefined,
    };

    if (itemEditandoId) {
      setItens((prev) => prev.map((it) => (it.id_temp === itemEditandoId ? novoItem : it)));
      setItemEditandoId(null);
      setProdutoId('');
      toast.success(`${produtoSelecionado.nome} atualizado na entrada.`);
    } else {
      setItens((prev) => [...prev, novoItem]);
      setProdutoId('');
      toast.success(`${produtoSelecionado.nome} adicionado à entrada.`);
    }
  };

  const handleIniciarEdicao = (item: ItemEntradaLocal) => {
    setErro('');
    setItemEditandoId(item.id_temp);
    if (Number(produtoId) !== item.produto_id) {
      preenchendoEdicaoRef.current = true;
    }
    setProdutoId(item.produto_id);

    const usaConversao = Boolean(
      item.unidade_entrada_id && item.quantidade_embalagem && item.fator_conversao_entrada
    );
    setUsarConversaoEmbalagem(usaConversao);

    if (usaConversao) {
      setUnidadeEntradaId(String(item.unidade_entrada_id));
      setQuantidadeEmbalagem(String(item.quantidade_embalagem));
      setFatorConversao(String(item.fator_conversao_entrada));
      const valEmb =
        item.valor_embalagem !== undefined
          ? item.valor_embalagem
          : item.valor_unitario * (item.fator_conversao_entrada || 1);
      setValorEmbalagem(String(Number(valEmb.toFixed(6))));
      setQuantidadeDireta('');
      setValorUnitarioDireto('');
    } else {
      setQuantidadeDireta(String(item.quantidade));
      setValorUnitarioDireto(String(item.valor_unitario));
      setUnidadeEntradaId('');
      setQuantidadeEmbalagem('');
      setFatorConversao('');
      setValorEmbalagem('');
    }

    setNumeroLote(item.numero_lote_display || '');
    setDataValidade(item.data_validade_display || '');

    formItemRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleCancelarEdicao = () => {
    setItemEditandoId(null);
    setProdutoId('');
    setErro('');
  };

  const handleRemoverItem = (idTemp: string) => {
    setItens((prev) => prev.filter((item) => item.id_temp !== idTemp));
    if (itemEditandoId === idTemp) {
      setItemEditandoId(null);
      setProdutoId('');
    }
  };

  const handleLimparTudo = () => {
    setItens([]);
    setItemEditandoId(null);
    setProdutoId('');
    setFornecedorId('');
    setNotaFiscalId('');
    setNumeroNotaFiscal('');
    setObservacao('');
    setDataMovimentacao(getAgoraLocalInput());
    setErro('');
  };

  const totais = useMemo(() => {
    return itens.reduce(
      (acc, item) => ({
        qtdTotal: acc.qtdTotal + item.quantidade,
        valorTotal: acc.valorTotal + item.valor_total,
      }),
      { qtdTotal: 0, valorTotal: 0 }
    );
  }, [itens]);

  const handleAbrirConfirmacao = () => {
    setErro('');
    if (!estoqueDestinoId) {
      setErro('Selecione o almoxarifado de destino.');
      return;
    }
    if (!fornecedorId) {
      setErro(`Selecione o campo "${labelFornecedor}" para continuar.`);
      return;
    }
    if (tipoEntrada === TipoEntradaMaterial.COMPRA && !numeroNotaFiscal.trim() && !notaFiscalId) {
      setErro('Informe o número da Nota Fiscal ou vincule uma NF cadastrada para entradas de Compra.');
      return;
    }
    if (itens.length === 0) {
      setErro('Adicione pelo menos um material antes de finalizar a entrada.');
      return;
    }
    setIsConfirmModalOpen(true);
  };

  const executarFinalizarEntrada = async () => {
    setSalvando(true);
    setErro('');

    try {
      const payload: MovimentacaoEstoqueCreate = {
        tipo: TipoMovimentacao.ENTRADA,
        tipo_entrada: tipoEntrada,
        data_movimentacao: dataMovimentacao
          ? new Date(dataMovimentacao).toISOString()
          : new Date().toISOString(),
        fornecedor_id: Number(fornecedorId),
        nota_fiscal_id: notaFiscalId ? Number(notaFiscalId) : undefined,
        numero_nota_fiscal: numeroNotaFiscal.trim() || undefined,
        observacao: observacao.trim() || undefined,
        itens: itens.map((item) => ({
          produto_id: item.produto_id,
          quantidade: item.quantidade,
          valor_unitario: item.valor_unitario,
          estoque_destino_id: Number(estoqueDestinoId),
          lote_info: item.lote_info,
          unidade_entrada_id: item.unidade_entrada_id,
          quantidade_embalagem: item.quantidade_embalagem,
          fator_conversao_entrada: item.fator_conversao_entrada,
        })),
      };

      const criada = await movimentacaoService.create(payload);

      const estDestino = estoques.find((e) => String(e.id) === estoqueDestinoId);
      const fornSel = fornecedores.find((f) => String(f.id) === fornecedorId);

      setDadosParaEspelho({
        tipo: TipoMovimentacao.ENTRADA,
        tipoEntrada,
        dataMovimentacao: criada.data_movimentacao || payload.data_movimentacao,
        codigoPedido: criada.codigo_pedido,
        numeroNotaFiscal: numeroNotaFiscal.trim() || undefined,
        nomeFornecedor: fornSel?.razao_social,
        nomeEstoqueDestino: estDestino?.nome,
        itens: itens.map((item) => ({
          ...item,
          unidade_entrada: item.unidade_entrada_sigla
            ? { sigla: item.unidade_entrada_sigla }
            : undefined,
        })),
        totalItens: itens.length,
        totalQtd: totais.qtdTotal,
        valorTotalGeral: totais.valorTotal,
      });

      setIsConfirmModalOpen(false);
      setIsEspelhoOpen(true);
      handleLimparTudo();
      toast.success('Entrada de materiais registrada com sucesso!');
    } catch (error) {
      setIsConfirmModalOpen(false);
      const msg = getApiErrorMessage(error, 'Erro ao registrar a entrada de materiais.');
      setErro(msg);
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <ProtectedRoute permission="movimentacao_estoque:criar">
      <Stack gap={6} pb={8}>
        {/* Cabeçalho da Página */}
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          justify="space-between"
          align={{ base: 'stretch', sm: 'center' }}
          gap={4}
        >
          <HStack gap={3.5}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'brand.50', _dark: 'brand.900/35' }}
              borderWidth="1px"
              borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
              flexShrink={0}
            >
              <Icon icon="lucide:package-plus" width={22} height={22} />
            </Flex>
            <Box>
              <Heading as="h1" fontSize="xl" fontWeight="bold" color="fg.primary" letterSpacing="tight">
                Entrada de Materiais
              </Heading>
              <Text fontSize="sm" color="fg.muted">
                Registre o recebimento no estoque com conversão automática opcional de embalagens (ex.: Caixa → Unidade)
              </Text>
            </Box>
          </HStack>

          <HStack gap={2.5} justify="flex-end">
            <Button
              asChild
              variant="outline"
              size="sm"
              rounded="xl"
              borderColor="border.subtle"
              bg="bg.surface"
              color="fg.secondary"
              _hover={{ bg: 'bg.subtle', color: 'fg.primary' }}
            >
              <Link href="/movimentacoes">
                <Icon icon="mdi:hand-truck" width={16} height={16} />
                Histórico de Movimentações
              </Link>
            </Button>
          </HStack>
        </Flex>

        {/* Alerta de erro */}
        {erro && (
          <Flex
            ref={erroRef}
            align="center"
            gap={3}
            px={4}
            py={3}
            rounded="xl"
            bg={{ base: 'red.50', _dark: 'rgba(127, 29, 29, 0.25)' }}
            borderWidth="1px"
            borderColor={{ base: 'red.200', _dark: 'red.800' }}
            color={{ base: 'red.700', _dark: 'red.300' }}
          >
            <Icon icon="lucide:alert-circle" width={18} height={18} />
            <Text fontSize="sm" fontWeight="medium" flex="1">
              {erro}
            </Text>
            <IconButton
              type="button"
              aria-label="Fechar alerta"
              size="xs"
              variant="ghost"
              color="inherit"
              onClick={() => setErro('')}
            >
              <Icon icon="lucide:x" width={14} height={14} />
            </IconButton>
          </Flex>
        )}

        {/* Card 1: Dados do Documento / Recebimento */}
        <Box
          bg="bg.surface"
          borderWidth="1px"
          borderColor="border.subtle"
          rounded="2xl"
          p={{ base: 4, md: 5 }}
          shadow="xs"
        >
          <HStack gap={2} mb={4}>
            <Flex
              w={7}
              h={7}
              rounded="lg"
              bg={{ base: 'brand.50', _dark: 'brand.900/35' }}
              color={{ base: 'brand.600', _dark: 'brand.400' }}
              align="center"
              justify="center"
            >
              <Icon icon="lucide:file-text" width={15} height={15} />
            </Flex>
            <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary">
              Dados da Entrada
            </Heading>
          </HStack>

          {/* Seletor de Tipo de Entrada */}
          <Box mb={5}>
            <Text fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={2}>
              Tipo de Entrada{' '}
              <Text as="span" color="red.500">*</Text>
            </Text>
            <Grid templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }} gap={3}>
              {[
                {
                  value: TipoEntradaMaterial.COMPRA,
                  label: 'Compra',
                  desc: 'Fornecedor e Nota Fiscal obrigatórios',
                  icon: 'lucide:shopping-cart',
                },
                {
                  value: TipoEntradaMaterial.DOACAO,
                  label: 'Doação',
                  desc: 'Doador obrigatório • NF opcional • Permite R$ 0,00',
                  icon: 'lucide:heart-handshake',
                },
                {
                  value: TipoEntradaMaterial.EMPRESTIMO,
                  label: 'Empréstimo',
                  desc: 'Empresa obrigatória • NF opcional • Permite R$ 0,00',
                  icon: 'lucide:repeat',
                },
              ].map((opt) => {
                const ativo = tipoEntrada === opt.value;
                return (
                  <chakra.button
                    key={opt.value}
                    type="button"
                    display="flex"
                    alignItems="center"
                    gap={3}
                    p={3}
                    rounded="xl"
                    borderWidth="1.5px"
                    borderColor={ativo ? { base: 'brand.500', _dark: 'brand.400' } : 'border.subtle'}
                    bg={ativo ? { base: 'brand.50', _dark: 'brand.900/30' } : 'bg.subtle'}
                    textAlign="left"
                    cursor="pointer"
                    transition="all 0.15s"
                    _hover={{ borderColor: { base: 'brand.400', _dark: 'brand.500' } }}
                    onClick={() => {
                      setTipoEntrada(opt.value);
                      setErro('');
                    }}
                  >
                    <Flex
                      w={9}
                      h={9}
                      rounded="lg"
                      bg={ativo ? { base: 'brand.600', _dark: 'brand.500' } : 'bg.surface'}
                      color={ativo ? 'white' : 'fg.muted'}
                      align="center"
                      justify="center"
                      flexShrink={0}
                    >
                      <Icon icon={opt.icon} width={18} height={18} />
                    </Flex>
                    <Box minW={0}>
                      <Text fontSize="sm" fontWeight="bold" color={ativo ? { base: 'brand.700', _dark: 'brand.200' } : 'fg.primary'}>
                        {opt.label}
                      </Text>
                      <Text fontSize="11px" color="fg.muted" lineHeight="short">
                        {opt.desc}
                      </Text>
                    </Box>
                  </chakra.button>
                );
              })}
            </Grid>
          </Box>

          <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)', xl: 'repeat(4, 1fr)' }} gap={4}>
            {/* Almoxarifado de Destino */}
            <Box>
              <Flex justify="space-between" align="center" mb={1.5}>
                <Text as="label" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  Almoxarifado de Destino{' '}
                  <Text as="span" color="red.500">*</Text>
                </Text>
                <Can permission="estoque:criar">
                  <chakra.button
                    type="button"
                    display="inline-flex"
                    alignItems="center"
                    gap={1}
                    fontSize="xs"
                    fontWeight="semibold"
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    _hover={{ textDecoration: 'underline' }}
                    onClick={() => setIsEstoqueModalOpen(true)}
                  >
                    <Icon icon="lucide:plus" width={12} height={12} />
                    Novo
                  </chakra.button>
                </Can>
              </Flex>
              <Select.Root
                collection={estoquesCollection}
                value={[estoqueDestinoId]}
                onValueChange={(d) => setEstoqueDestinoId(d.value[0] ?? '')}
                disabled={loadingApoio}
                size="sm"
                positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger h="40px" rounded="xl" borderColor="border.input" bg="bg.surface" color="fg.primary" fontSize="sm">
                    <Select.ValueText placeholder="Selecione o almoxarifado..." truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={1500}>
                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto">
                      {estoquesCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="lg"
                          px={2.5}
                          py={2}
                          fontSize="sm"
                          cursor="pointer"
                          _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator />
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>
            </Box>

            {/* Data / Hora */}
            <Box>
              <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Data e Hora da Entrada
              </Text>
              <Input
                type="datetime-local"
                value={dataMovimentacao}
                onChange={(e) => setDataMovimentacao(e.target.value)}
                h="40px"
                rounded="xl"
                borderColor="border.input"
                bg="bg.surface"
                color="fg.primary"
                fontSize="sm"
              />
            </Box>

            {/* Fornecedor / Doador / Empresa Emprestadora */}
            <Box>
              <Flex justify="space-between" align="center" mb={1.5}>
                <Text as="label" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                  {labelFornecedor}{' '}
                  <Text as="span" color="red.500">*</Text>
                </Text>
                <Can permission="fornecedor:criar">
                  <chakra.button
                    type="button"
                    display="inline-flex"
                    alignItems="center"
                    gap={1}
                    fontSize="xs"
                    fontWeight="semibold"
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    _hover={{ textDecoration: 'underline' }}
                    onClick={() => setIsFornecedorModalOpen(true)}
                  >
                    <Icon icon="lucide:plus" width={12} height={12} />
                    Novo
                  </chakra.button>
                </Can>
              </Flex>
              <Select.Root
                collection={fornecedoresCollection}
                value={[fornecedorId]}
                onValueChange={(d) => setFornecedorId(d.value[0] ?? '')}
                disabled={loadingApoio}
                size="sm"
                positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
              >
                <Select.HiddenSelect />
                <Select.Control>
                  <Select.Trigger h="40px" rounded="xl" borderColor="border.input" bg="bg.surface" color="fg.primary" fontSize="sm">
                    <Select.ValueText placeholder={placeholderFornecedor} truncate />
                  </Select.Trigger>
                  <Select.IndicatorGroup>
                    <Select.Indicator />
                  </Select.IndicatorGroup>
                </Select.Control>
                <Portal>
                  <Select.Positioner zIndex={1500}>
                    <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto">
                      {fornecedoresCollection.items.map((item) => (
                        <Select.Item
                          key={item.value}
                          item={item}
                          rounded="lg"
                          px={2.5}
                          py={2}
                          fontSize="sm"
                          cursor="pointer"
                          _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                        >
                          <Select.ItemText>{item.label}</Select.ItemText>
                          <Select.ItemIndicator />
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Positioner>
                </Portal>
              </Select.Root>
            </Box>

            {/* Número da NF */}
            <Box>
              <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Número da Nota Fiscal{' '}
                {tipoEntrada === TipoEntradaMaterial.COMPRA ? (
                  <Text as="span" color="red.500">*</Text>
                ) : (
                  <Text as="span" color="fg.muted" fontWeight="normal">(Opcional)</Text>
                )}
              </Text>
              <Input
                placeholder="Ex.: NF-001234"
                value={numeroNotaFiscal}
                onChange={(e) => setNumeroNotaFiscal(e.target.value)}
                h="40px"
                rounded="xl"
                borderColor="border.input"
                bg="bg.surface"
                color="fg.primary"
                fontSize="sm"
              />
            </Box>

            {/* Nota Fiscal Financeira (quando tem permissão) */}
            {podeConsultarNotasFiscais && (
              <GridItem colSpan={{ base: 1, md: 2 }}>
                <Flex justify="space-between" align="center" mb={1.5}>
                  <Text as="label" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                    Vincular Nota Fiscal Cadastrada (Opcional)
                  </Text>
                  <Can permission="nota_fiscal:criar">
                    <chakra.button
                      type="button"
                      display="inline-flex"
                      alignItems="center"
                      gap={1}
                      fontSize="xs"
                      fontWeight="semibold"
                      color={{ base: 'brand.600', _dark: 'brand.400' }}
                      _hover={{ textDecoration: 'underline' }}
                      onClick={() => setIsNotaFiscalModalOpen(true)}
                    >
                      <Icon icon="lucide:plus" width={12} height={12} />
                      Nova NF
                    </chakra.button>
                  </Can>
                </Flex>
                <Select.Root
                  collection={notasCollection}
                  value={[notaFiscalId]}
                  onValueChange={(d) => handleSelecionarNotaFiscal(d.value[0] ?? '')}
                  disabled={loadingApoio}
                  size="sm"
                  positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger h="40px" rounded="xl" borderColor="border.input" bg="bg.surface" color="fg.primary" fontSize="sm">
                      <Select.ValueText placeholder="Sem vínculo com NF financeira" truncate />
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner zIndex={1500}>
                      <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto">
                        {notasCollection.items.map((item) => (
                          <Select.Item
                            key={item.value}
                            item={item}
                            rounded="lg"
                            px={2.5}
                            py={2}
                            fontSize="sm"
                            cursor="pointer"
                            _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                          >
                            <Select.ItemText>{item.label}</Select.ItemText>
                            <Select.ItemIndicator />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              </GridItem>
            )}

            {/* Observação */}
            <GridItem colSpan={{ base: 1, md: 2 }}>
              <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                Observação (Opcional)
              </Text>
              <Textarea
                placeholder="Ex.: Recebido conferido conforme nota fiscal, entrega parcial..."
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                rows={1}
                minH="40px"
                rounded="xl"
                borderColor="border.input"
                bg="bg.surface"
                color="fg.primary"
                fontSize="sm"
              />
            </GridItem>
          </Grid>
        </Box>

        {/* Área Principal: Formulário de Item (esquerda) + Lista de Itens da Entrada (direita) */}
        <Grid templateColumns={{ base: '1fr', lg: 'repeat(12, 1fr)' }} gap={6} alignItems="start">
          {/* Coluna Esquerda: Adicionar / Editar Material */}
          <GridItem colSpan={{ base: 1, lg: 5 }}>
            <Box
              ref={formItemRef}
              bg="bg.surface"
              borderWidth="1px"
              borderColor={itemEditandoId ? { base: 'brand.400', _dark: 'brand.600' } : 'border.subtle'}
              rounded="2xl"
              p={{ base: 4, md: 5 }}
              shadow="xs"
              transition="border-color 0.15s"
            >
              <Flex justify="space-between" align="center" gap={2} mb={4}>
                <HStack gap={2}>
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={
                      itemEditandoId
                        ? { base: 'brand.100', _dark: 'brand.900/50' }
                        : { base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.35)' }
                    }
                    color={
                      itemEditandoId
                        ? { base: 'brand.600', _dark: 'brand.300' }
                        : { base: 'emerald.600', _dark: 'emerald.400' }
                    }
                    align="center"
                    justify="center"
                  >
                    <Icon icon={itemEditandoId ? 'lucide:pencil' : 'lucide:plus-circle'} width={15} height={15} />
                  </Flex>
                  <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary">
                    {itemEditandoId ? 'Editar Material da Entrada' : 'Adicionar Material'}
                  </Heading>
                </HStack>

                {itemEditandoId && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    rounded="lg"
                    color="fg.muted"
                    _hover={{ color: 'fg.primary', bg: 'bg.subtle' }}
                    onClick={handleCancelarEdicao}
                  >
                    <Icon icon="lucide:x" width={14} height={14} />
                    Cancelar
                  </Button>
                )}
              </Flex>

              <Stack gap={4}>
                {/* Produto */}
                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Produto / Material{' '}
                    <Text as="span" color="red.500">*</Text>
                  </Text>
                  {!produtoSelecionado ? (
                    <BuscadorAutocomplete
                      items={produtos}
                      placeholder={loadingProdutos ? 'Carregando produtos...' : 'Buscar produto pelo nome...'}
                      onSelect={(id) => setProdutoId(id)}
                      renderItem={(p) => `${p.nome} (${p.unidade?.sigla || p.unidade_nome || 'UN'})`}
                    />
                  ) : (
                    <Flex
                      p={3}
                      bg={{ base: 'brand.50', _dark: 'brand.900/25' }}
                      borderWidth="1px"
                      borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                      rounded="xl"
                      align="center"
                      justify="space-between"
                      gap={3}
                    >
                      <HStack gap={3} minW={0}>
                        <Flex
                          w={9}
                          h={9}
                          rounded="lg"
                          bg={{ base: 'brand.100', _dark: 'brand.900/50' }}
                          color={{ base: 'brand.600', _dark: 'brand.300' }}
                          align="center"
                          justify="center"
                          flexShrink={0}
                        >
                          <Icon icon="lucide:package" width={17} height={17} />
                        </Flex>
                        <Box minW={0}>
                          <Text fontSize="sm" fontWeight="bold" color="fg.primary" truncate>
                            {produtoSelecionado.nome}
                          </Text>
                          <HStack gap={2} mt={0.5} flexWrap="wrap">
                            <Badge
                              size="sm"
                              rounded="md"
                              px={1.5}
                              bg={{ base: 'brand.100', _dark: 'brand.900/60' }}
                              color={{ base: 'brand.700', _dark: 'brand.200' }}
                              fontWeight="semibold"
                            >
                              Unidade base: {siglaBase}
                            </Badge>
                            {Number(produtoSelecionado.valor_unitario) > 0 && (
                              <Text fontSize="xs" color="fg.muted">
                                Ref.: {formatarMoeda(Number(produtoSelecionado.valor_unitario))}/{siglaBase}
                              </Text>
                            )}
                          </HStack>
                        </Box>
                      </HStack>
                      <IconButton
                        type="button"
                        aria-label="Trocar produto"
                        title="Trocar produto"
                        variant="ghost"
                        size="xs"
                        rounded="lg"
                        color="fg.muted"
                        _hover={{ color: 'red.500', bg: 'bg.surface' }}
                        onClick={() => setProdutoId('')}
                      >
                        <Icon icon="lucide:x" width={16} height={16} />
                      </IconButton>
                    </Flex>
                  )}
                </Box>

                {/* Seção de Conversão de Embalagem (visível quando há produto selecionado) */}
                {produtoSelecionado && (
                  <>
                    {/* Toggle de Conversão */}
                    <chakra.button
                      type="button"
                      display="flex"
                      alignItems="center"
                      justifyContent="space-between"
                      w="full"
                      p={3}
                      rounded="xl"
                      borderWidth="1px"
                      borderColor={
                        usarConversaoEmbalagem
                          ? { base: 'brand.300', _dark: 'brand.700' }
                          : 'border.subtle'
                      }
                      bg={
                        usarConversaoEmbalagem
                          ? { base: 'brand.50/70', _dark: 'brand.900/20' }
                          : 'bg.subtle'
                      }
                      textAlign="left"
                      cursor="pointer"
                      transition="all 0.15s"
                      onClick={() => setUsarConversaoEmbalagem((prev) => !prev)}
                    >
                      <HStack gap={2.5}>
                        <Flex
                          w={8}
                          h={8}
                          rounded="lg"
                          bg={
                            usarConversaoEmbalagem
                              ? { base: 'brand.100', _dark: 'brand.900/50' }
                              : 'bg.surface'
                          }
                          color={
                            usarConversaoEmbalagem
                              ? { base: 'brand.600', _dark: 'brand.300' }
                              : 'fg.muted'
                          }
                          align="center"
                          justify="center"
                          flexShrink={0}
                        >
                          <Icon icon="lucide:arrow-left-right" width={16} height={16} />
                        </Flex>
                        <Box>
                          <Text fontSize="xs" fontWeight="bold" color="fg.primary">
                            Converter embalagem na entrada
                          </Text>
                          <Text fontSize="11px" color="fg.muted">
                            Ex.: receber em Caixa (CX) e converter para {siglaBase}
                          </Text>
                        </Box>
                      </HStack>

                      {/* Pill switch visual */}
                      <Flex
                        w={10}
                        h={5.5}
                        rounded="full"
                        p={0.5}
                        bg={
                          usarConversaoEmbalagem
                            ? { base: 'brand.600', _dark: 'brand.500' }
                            : { base: 'slate.300', _dark: 'slate.600' }
                        }
                        align="center"
                        justify={usarConversaoEmbalagem ? 'flex-end' : 'flex-start'}
                        flexShrink={0}
                        transition="all 0.15s"
                      >
                        <Box w={4.5} h={4.5} rounded="full" bg="white" shadow="xs" />
                      </Flex>
                    </chakra.button>

                    {/* Campos de Quantidade e Valor */}
                    {!usarConversaoEmbalagem ? (
                      <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                        <Box>
                          <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                            Quantidade ({siglaBase}){' '}
                            <Text as="span" color="red.500">*</Text>
                          </Text>
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            placeholder="Ex.: 100"
                            value={quantidadeDireta}
                            onChange={(e) => setQuantidadeDireta(e.target.value)}
                            h="40px"
                            rounded="xl"
                            borderColor="border.input"
                            bg="bg.surface"
                            color="fg.primary"
                            fontSize="sm"
                          />
                        </Box>
                        <Box>
                          <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                            Valor Unit. (R$ / {siglaBase}){' '}
                            {!permiteValorZero ? (
                              <Text as="span" color="red.500">*</Text>
                            ) : (
                              <Text as="span" color="fg.muted" fontWeight="normal">(Permite R$ 0,00)</Text>
                            )}
                          </Text>
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            placeholder="Ex.: 1.50"
                            value={valorUnitarioDireto}
                            onChange={(e) => setValorUnitarioDireto(e.target.value)}
                            h="40px"
                            rounded="xl"
                            borderColor="border.input"
                            bg="bg.surface"
                            color="fg.primary"
                            fontSize="sm"
                          />
                        </Box>

                        {previewDireto.total > 0 && (
                          <GridItem colSpan={2}>
                            <Flex
                              justify="space-between"
                              align="center"
                              px={3.5}
                              py={2.5}
                              rounded="xl"
                              bg="bg.subtle"
                              borderWidth="1px"
                              borderColor="border.subtle"
                            >
                              <Text fontSize="xs" color="fg.muted" fontWeight="medium">
                                Total do item ({formatarQtd(previewDireto.qtd)} {siglaBase})
                              </Text>
                              <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                                {formatarMoeda(previewDireto.total)}
                              </Text>
                            </Flex>
                          </GridItem>
                        )}
                      </Grid>
                    ) : (
                      <Stack gap={3}>
                        {/* Unidade de Armazenamento / Embalagem */}
                        <Box>
                          <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                            Unidade de Armazenamento / Embalagem{' '}
                            <Text as="span" color="red.500">*</Text>
                          </Text>
                          <Select.Root
                            collection={unidadesEntradaCollection}
                            value={[unidadeEntradaId]}
                            onValueChange={(d) => setUnidadeEntradaId(d.value[0] ?? '')}
                            size="sm"
                            positioning={{ sameWidth: true, placement: 'bottom-start', gutter: 4 }}
                          >
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger h="40px" rounded="xl" borderColor="border.input" bg="bg.surface" color="fg.primary" fontSize="sm">
                                <Select.ValueText placeholder="Selecione a embalagem (ex.: CX, FD, PCT)..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={1500}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} maxH="240px" overflowY="auto">
                                  {unidadesEntradaCollection.items.map((item) => (
                                    <Select.Item
                                      key={item.value}
                                      item={item}
                                      rounded="lg"
                                      px={2.5}
                                      py={2}
                                      fontSize="sm"
                                      cursor="pointer"
                                      _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}
                                    >
                                      <Select.ItemText>{item.label}</Select.ItemText>
                                      <Select.ItemIndicator />
                                    </Select.Item>
                                  ))}
                                </Select.Content>
                              </Select.Positioner>
                            </Portal>
                          </Select.Root>
                        </Box>

                        <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                          {/* Qtd Embalagens */}
                          <Box>
                            <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                              Qtd. ({unidadeEntradaSelecionada?.sigla || 'Embalagem'}){' '}
                              <Text as="span" color="red.500">*</Text>
                            </Text>
                            <Input
                              type="number"
                              step="any"
                              min="0"
                              placeholder="Ex.: 10"
                              value={quantidadeEmbalagem}
                              onChange={(e) => setQuantidadeEmbalagem(e.target.value)}
                              h="40px"
                              rounded="xl"
                              borderColor="border.input"
                              bg="bg.surface"
                              color="fg.primary"
                              fontSize="sm"
                            />
                          </Box>

                          {/* Fator de Conversão */}
                          <Box>
                            <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                              1 {unidadeEntradaSelecionada?.sigla || 'Emb.'} = quantos {siglaBase}?{' '}
                              <Text as="span" color="red.500">*</Text>
                            </Text>
                            <Input
                              type="number"
                              step="any"
                              min="0"
                              placeholder="Ex.: 30"
                              value={fatorConversao}
                              onChange={(e) => setFatorConversao(e.target.value)}
                              h="40px"
                              rounded="xl"
                              borderColor="border.input"
                              bg="bg.surface"
                              color="fg.primary"
                              fontSize="sm"
                            />
                          </Box>
                        </Grid>

                        {/* Valor por Embalagem */}
                        <Box>
                          <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                            Valor por {unidadeEntradaSelecionada?.sigla || 'Embalagem'} (R$){' '}
                            {!permiteValorZero ? (
                              <Text as="span" color="red.500">*</Text>
                            ) : (
                              <Text as="span" color="fg.muted" fontWeight="normal">(Permite R$ 0,00)</Text>
                            )}
                          </Text>
                          <Input
                            type="number"
                            step="any"
                            min="0"
                            placeholder="Ex.: 45.00"
                            value={valorEmbalagem}
                            onChange={(e) => setValorEmbalagem(e.target.value)}
                            h="40px"
                            rounded="xl"
                            borderColor="border.input"
                            bg="bg.surface"
                            color="fg.primary"
                            fontSize="sm"
                          />
                        </Box>

                        {/* Preview Visual da Conversão Automática */}
                        {previewConversao.qtdBase > 0 && (
                          <Box
                            p={3.5}
                            rounded="xl"
                            bg={{ base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.25)' }}
                            borderWidth="1px"
                            borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                          >
                            <HStack gap={2} mb={1.5}>
                              <Box color={{ base: 'emerald.600', _dark: 'emerald.400' }}>
                                <Icon icon="lucide:calculator" width={15} height={15} />
                              </Box>
                              <Text fontSize="xs" fontWeight="bold" color={{ base: 'emerald.800', _dark: 'emerald.300' }}>
                                Conversão Automática para o Estoque
                              </Text>
                            </HStack>

                            <Stack gap={1} fontSize="xs" color={{ base: 'emerald.900', _dark: 'emerald.200' }}>
                              <Flex justify="space-between" align="center">
                                <Text>Quantidade lançada:</Text>
                                <Text fontWeight="bold">
                                  {formatarQtd(previewConversao.qtdEmb)}{' '}
                                  {unidadeEntradaSelecionada?.sigla || 'Emb.'} ×{' '}
                                  {formatarQtd(previewConversao.fator)} ={' '}
                                  {formatarQtd(previewConversao.qtdBase)} {siglaBase}
                                </Text>
                              </Flex>
                              {previewConversao.custoUnitBase > 0 && (
                                <Flex justify="space-between" align="center">
                                  <Text>Custo unitário calculado:</Text>
                                  <Text fontWeight="bold">
                                    {formatarMoeda(previewConversao.custoUnitBase)} / {siglaBase}
                                  </Text>
                                </Flex>
                              )}
                              {previewConversao.totalItem > 0 && (
                                <Flex
                                  justify="space-between"
                                  align="center"
                                  pt={1}
                                  mt={0.5}
                                  borderTopWidth="1px"
                                  borderColor={{ base: 'emerald.200', _dark: 'emerald.800' }}
                                >
                                  <Text fontWeight="semibold">Valor total do item:</Text>
                                  <Text fontSize="sm" fontWeight="bold">
                                    {formatarMoeda(previewConversao.totalItem)}
                                  </Text>
                                </Flex>
                              )}
                            </Stack>
                          </Box>
                        )}
                      </Stack>
                    )}

                    {/* Lote e Validade */}
                    <Box pt={2} borderTopWidth="1px" borderColor="border.subtle">
                      <HStack justify="space-between" mb={2}>
                        <Text fontSize="xs" fontWeight="bold" color="fg.secondary">
                          Rastreabilidade (Lote & Validade)
                        </Text>
                        <Badge
                          size="sm"
                          rounded="full"
                          px={2}
                          bg={
                            exigeLote
                              ? { base: 'amber.100', _dark: 'rgba(120, 53, 15, 0.35)' }
                              : 'bg.subtle'
                          }
                          color={
                            exigeLote
                              ? { base: 'amber.800', _dark: 'amber.300' }
                              : 'fg.muted'
                          }
                          fontWeight="semibold"
                        >
                          {exigeLote ? 'Obrigatório' : 'Opcional'}
                        </Badge>
                      </HStack>

                      <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                        <Box>
                          <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                            Número do Lote {exigeLote && <Text as="span" color="red.500">*</Text>}
                          </Text>
                          <Input
                            placeholder="Ex.: L2026A"
                            value={numeroLote}
                            onChange={(e) => setNumeroLote(e.target.value)}
                            h="40px"
                            rounded="xl"
                            borderColor="border.input"
                            bg="bg.surface"
                            color="fg.primary"
                            fontSize="sm"
                          />
                        </Box>
                        <Box>
                          <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                            Data de Validade {exigeLote && <Text as="span" color="red.500">*</Text>}
                          </Text>
                          <Input
                            type="date"
                            value={dataValidade}
                            onChange={(e) => setDataValidade(e.target.value)}
                            h="40px"
                            rounded="xl"
                            borderColor="border.input"
                            bg="bg.surface"
                            color="fg.primary"
                            fontSize="sm"
                          />
                        </Box>
                      </Grid>
                    </Box>

                    <HStack gap={2.5} w="full">
                      {itemEditandoId && (
                        <Button
                          type="button"
                          variant="outline"
                          size="md"
                          rounded="xl"
                          borderColor="border.subtle"
                          color="fg.secondary"
                          onClick={handleCancelarEdicao}
                        >
                          Cancelar
                        </Button>
                      )}
                      <Button
                        type="button"
                        colorPalette="brand"
                        size="md"
                        rounded="xl"
                        flex="1"
                        fontWeight="semibold"
                        onClick={handleAdicionarItem}
                      >
                        <Icon icon={itemEditandoId ? 'lucide:check' : 'lucide:plus'} width={16} height={16} />
                        {itemEditandoId ? 'Salvar Alterações do Item' : 'Adicionar Item à Entrada'}
                      </Button>
                    </HStack>
                  </>
                )}
              </Stack>
            </Box>
          </GridItem>

          {/* Coluna Direita: Lista de Itens da Entrada */}
          <GridItem colSpan={{ base: 1, lg: 7 }}>
            <Box
              bg="bg.surface"
              borderWidth="1px"
              borderColor="border.subtle"
              rounded="2xl"
              overflow="hidden"
              shadow="xs"
            >
              <Flex
                px={5}
                py={4}
                borderBottomWidth="1px"
                borderColor="border.subtle"
                justify="space-between"
                align="center"
                gap={3}
              >
                <HStack gap={2.5}>
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: 'brand.50', _dark: 'brand.900/35' }}
                    color={{ base: 'brand.600', _dark: 'brand.400' }}
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:list-checks" width={15} height={15} />
                  </Flex>
                  <Box>
                    <Heading as="h2" fontSize="sm" fontWeight="bold" color="fg.primary">
                      Itens da Entrada
                    </Heading>
                    <Text fontSize="xs" color="fg.muted">
                      {itens.length === 0
                        ? 'Nenhum item adicionado ainda'
                        : `${itens.length} ${itens.length === 1 ? 'item pronto' : 'itens prontos'} para lançamento`}
                    </Text>
                  </Box>
                </HStack>

                {itens.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    rounded="lg"
                    color="fg.muted"
                    _hover={{ color: 'red.500', bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' } }}
                    onClick={() => {
                      setItens([]);
                      setItemEditandoId(null);
                    }}
                  >
                    <Icon icon="lucide:trash-2" width={14} height={14} />
                    Limpar lista
                  </Button>
                )}
              </Flex>

              {itens.length === 0 ? (
                <Flex direction="column" align="center" justify="center" py={14} px={6} textAlign="center">
                  <Flex
                    w={14}
                    h={14}
                    rounded="2xl"
                    bg="bg.subtle"
                    color="fg.muted"
                    align="center"
                    justify="center"
                    mb={3}
                  >
                    <Icon icon="lucide:package-open" width={28} height={28} />
                  </Flex>
                  <Text fontSize="sm" fontWeight="semibold" color="fg.primary" mb={1}>
                    Lista de entrada vazia
                  </Text>
                  <Text fontSize="xs" color="fg.muted" maxW="sm">
                    Selecione o almoxarifado de destino, busque os materiais à esquerda e utilize a conversão de embalagem quando necessário.
                  </Text>
                </Flex>
              ) : (
                <>
                  <Box overflowX="auto">
                    <Table.Root size="sm">
                      <Table.Header bg="bg.subtle">
                        <Table.Row borderBottomWidth="1px" borderColor="border.subtle">
                          <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                            Material / Lote
                          </Table.ColumnHeader>
                          <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textTransform="none">
                            Embalagem
                          </Table.ColumnHeader>
                          <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" textTransform="none">
                            Qtd. Estoque
                          </Table.ColumnHeader>
                          <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" textTransform="none">
                            V. Unit.
                          </Table.ColumnHeader>
                          <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="right" textTransform="none">
                            V. Total
                          </Table.ColumnHeader>
                          <Table.ColumnHeader px={3} py={3} w="76px" />
                        </Table.Row>
                      </Table.Header>
                      <Table.Body>
                        {itens.map((item) => {
                          const emEdicao = itemEditandoId === item.id_temp;
                          return (
                          <Table.Row
                            key={item.id_temp}
                            borderBottomWidth="1px"
                            borderColor="border.subtle"
                            bg={emEdicao ? { base: 'brand.50/70', _dark: 'brand.900/25' } : undefined}
                            _hover={{ bg: emEdicao ? { base: 'brand.50', _dark: 'brand.900/35' } : 'bg.subtle' }}
                            cursor="pointer"
                            onClick={() => handleIniciarEdicao(item)}
                          >
                            <Table.Cell px={4} py={3}>
                              <HStack gap={2} flexWrap="wrap">
                                <Text fontSize="sm" fontWeight="semibold" color="fg.primary">
                                  {item.produto_nome}
                                </Text>
                                {emEdicao && (
                                  <Badge
                                    size="sm"
                                    rounded="full"
                                    px={2}
                                    bg={{ base: 'brand.100', _dark: 'brand.900/60' }}
                                    color={{ base: 'brand.700', _dark: 'brand.200' }}
                                    fontSize="10px"
                                    fontWeight="semibold"
                                  >
                                    Editando
                                  </Badge>
                                )}
                              </HStack>
                              {item.numero_lote_display && (
                                <Text fontSize="xs" color="fg.muted">
                                  Lote: {item.numero_lote_display}
                                  {item.data_validade_display
                                    ? ` • Val: ${new Date(`${item.data_validade_display}T00:00:00`).toLocaleDateString('pt-BR')}`
                                    : ''}
                                </Text>
                              )}
                            </Table.Cell>

                            <Table.Cell px={4} py={3}>
                              {item.unidade_entrada_sigla && item.quantidade_embalagem && item.fator_conversao_entrada ? (
                                <Box>
                                  <Badge
                                    size="sm"
                                    rounded="md"
                                    px={2}
                                    bg={{ base: 'emerald.50', _dark: 'rgba(6, 78, 59, 0.35)' }}
                                    color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                                    fontWeight="semibold"
                                  >
                                    {formatarQtd(item.quantidade_embalagem)} {item.unidade_entrada_sigla} × {formatarQtd(item.fator_conversao_entrada)}
                                  </Badge>
                                  {item.valor_embalagem && (
                                    <Text fontSize="11px" color="fg.muted" mt={0.5}>
                                      {formatarMoeda(item.valor_embalagem)}/{item.unidade_entrada_sigla}
                                    </Text>
                                  )}
                                </Box>
                              ) : (
                                <Text fontSize="xs" color="fg.muted">
                                  Direto (1:1)
                                </Text>
                              )}
                            </Table.Cell>

                            <Table.Cell px={4} py={3} textAlign="right">
                              <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                                {formatarQtd(item.quantidade)} {item.produto_unidade}
                              </Text>
                            </Table.Cell>

                            <Table.Cell px={4} py={3} textAlign="right">
                              <Text fontSize="xs" color="fg.secondary">
                                {formatarMoeda(item.valor_unitario)}
                              </Text>
                              <Text fontSize="10px" color="fg.muted">
                                por {item.produto_unidade}
                              </Text>
                            </Table.Cell>

                            <Table.Cell px={4} py={3} textAlign="right">
                              <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                                {formatarMoeda(item.valor_total)}
                              </Text>
                            </Table.Cell>

                            <Table.Cell px={3} py={3} textAlign="right" onClick={(e) => e.stopPropagation()}>
                              <HStack gap={1} justify="flex-end">
                                <IconButton
                                  type="button"
                                  aria-label="Editar item"
                                  title="Editar item"
                                  variant="ghost"
                                  size="xs"
                                  rounded="lg"
                                  color={emEdicao ? { base: 'brand.600', _dark: 'brand.400' } : 'fg.muted'}
                                  _hover={{ color: { base: 'brand.600', _dark: 'brand.400' }, bg: { base: 'brand.50', _dark: 'brand.900/35' } }}
                                  onClick={() => handleIniciarEdicao(item)}
                                >
                                  <Icon icon="lucide:pencil" width={14} height={14} />
                                </IconButton>
                                <IconButton
                                  type="button"
                                  aria-label="Remover item"
                                  title="Remover item"
                                  variant="ghost"
                                  size="xs"
                                  rounded="lg"
                                  color="fg.muted"
                                  _hover={{ color: 'red.500', bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.25)' } }}
                                  onClick={() => handleRemoverItem(item.id_temp)}
                                >
                                  <Icon icon="lucide:trash-2" width={15} height={15} />
                                </IconButton>
                              </HStack>
                            </Table.Cell>
                          </Table.Row>
                          );
                        })}
                      </Table.Body>
                    </Table.Root>
                  </Box>

                  {/* Rodapé Resumo + Ação Final */}
                  <Flex
                    direction={{ base: 'column', sm: 'row' }}
                    justify="space-between"
                    align={{ base: 'stretch', sm: 'center' }}
                    gap={4}
                    px={5}
                    py={4}
                    bg="bg.subtle"
                    borderTopWidth="1px"
                    borderColor="border.subtle"
                  >
                    <HStack gap={6} flexWrap="wrap">
                      <Box>
                        <Text fontSize="xs" color="fg.muted">
                          Total de Itens
                        </Text>
                        <Text fontSize="md" fontWeight="bold" color="fg.primary">
                          {itens.length}
                        </Text>
                      </Box>
                      <Box>
                        <Text fontSize="xs" color="fg.muted">
                          Valor Total da Entrada
                        </Text>
                        <Text fontSize="lg" fontWeight="bold" color={{ base: 'emerald.600', _dark: 'emerald.400' }}>
                          {formatarMoeda(totais.valorTotal)}
                        </Text>
                      </Box>
                    </HStack>

                    <Button
                      type="button"
                      colorPalette="brand"
                      size="md"
                      rounded="xl"
                      fontWeight="semibold"
                      loading={salvando}
                      onClick={handleAbrirConfirmacao}
                    >
                      <Icon icon="lucide:check-circle-2" width={17} height={17} />
                      Finalizar Entrada de Materiais
                    </Button>
                  </Flex>
                </>
              )}
            </Box>
          </GridItem>
        </Grid>

        {/* Modal de Confirmação */}
        <InfoModal
          isOpen={isConfirmModalOpen}
          onClose={() => !salvando && setIsConfirmModalOpen(false)}
          title="Confirmar Entrada de Materiais"
          onConfirm={executarFinalizarEntrada}
          confirmText={salvando ? 'Registrando...' : 'Confirmar Entrada'}
          cancelText="Cancelar"
          isLoading={salvando}
          confirmButtonColor="emerald"
        >
          <Stack gap={2.5} fontSize="sm" color="fg.secondary">
            <Text>
              Você está prestes a registrar a entrada de{' '}
              <Text as="strong" color="fg.primary">
                {itens.length} {itens.length === 1 ? 'item' : 'itens'}
              </Text>{' '}
              no almoxarifado{' '}
              <Text as="strong" color="fg.primary">
                {estoques.find((e) => String(e.id) === estoqueDestinoId)?.nome}
              </Text>
              , totalizando{' '}
              <Text as="strong" color="fg.primary">
                {formatarMoeda(totais.valorTotal)}
              </Text>
              .
            </Text>
            <Text fontSize="xs" color="fg.muted">
              Os saldos e custos médios serão atualizados automaticamente na unidade base de cada produto.
            </Text>
          </Stack>
        </InfoModal>

        {/* Espelho da Movimentação (Impressão) */}
        <EspelhoMovimentacaoModal
          isOpen={isEspelhoOpen}
          onClose={() => setIsEspelhoOpen(false)}
          dados={dadosParaEspelho}
        />

        {/* Modais de Cadastro Rápido */}
        <AlmoxarifadoFormModal
          isOpen={isEstoqueModalOpen}
          onClose={() => setIsEstoqueModalOpen(false)}
          onSuccess={() => {}}
          simpleMode
          zIndex={110}
          onCreated={(id) => {
            estoqueService.lists(0, 100, undefined, true).then((res) => {
              setEstoques(res.dados || []);
              setEstoqueDestinoId(String(id));
            });
          }}
        />

        <FornecedorFormModal
          isOpen={isFornecedorModalOpen}
          onClose={() => setIsFornecedorModalOpen(false)}
          onSuccess={() => {}}
          simpleMode
          zIndex={110}
          onCreated={(id) => {
            fornecedorService.lists(0, 200, undefined, undefined, true).then((res) => {
              setFornecedores(res.dados || []);
              setFornecedorId(String(id));
            });
          }}
        />

        {podeConsultarNotasFiscais && (
          <NotaFiscalFormModal
            open={isNotaFiscalModalOpen}
            onClose={() => setIsNotaFiscalModalOpen(false)}
            onSaved={() => {}}
            onCreated={(nota) => {
              setNotasFiscais((atuais) => [nota, ...atuais.filter((item) => item.id !== nota.id)]);
              setNotaFiscalId(String(nota.id));
              setNumeroNotaFiscal(nota.numero || '');
              if (nota.fornecedor_id) setFornecedorId(String(nota.fornecedor_id));
            }}
          />
        )}
      </Stack>
    </ProtectedRoute>
  );
}
