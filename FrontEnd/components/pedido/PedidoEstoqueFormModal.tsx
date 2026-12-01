'use client';

import { useState, useEffect, FormEvent, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  Box,
  Button,
  chakra,
  Flex,
  Grid,
  Heading,
  HStack,
  IconButton,
  Input,
  Stack,
  Text,
  Textarea,
  Select,
  Portal,
  createListCollection,
  RadioGroup,
} from '@chakra-ui/react';
import { pedidoEstoqueService } from '@/services/pedidoEstoqueService';
import { produtoService } from '@/services/produtoService';
import { setorService } from '@/services/setorService';
import { estoqueService } from '@/services/estoqueService';
import { internacaoService } from '@/services/internacaoService';
import { PedidoEstoque, PedidoEstoqueCreate } from '@/types/estoque/estoque';
import { Internacao } from '@/types/internacao/internacao';
import { BuscadorAutocomplete } from '@/components/BuscadorAutocomplete';
import { InfoModal } from '@/components/InfoModal';
import { Can } from '@/components/Can';
import { AlmoxarifadoFormModal } from '@/components/almoxarifado/AlmoxarifadoFormModal';
import { SetorFormModal } from '@/components/setor/SetorFormModal';
import { AxiosError } from 'axios';
import { ErrorResponse } from '@/types/core/error';
import { EspelhoPedidoEstoqueModal } from './EspelhoPedidoEstoqueModal';
import { Icon } from '@iconify/react';

interface PedidoEstoqueFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  inline?: boolean;
  entreEstoques?: boolean;
}

interface ItemLocal {
  id_temp: string;
  produto_id: number;
  produto_nome: string;
  produto_unidade: string;
  quantidade_solicitada: number;
  quantidade_exibicao?: number;
  equivalencia_texto?: string;
  valor_unitario: number;
  valor_total: number;
  tipo_dosagem_id?: number;
  dose_solicitada?: number;
  tipo_dosagem_nome?: string;
}

export function PedidoEstoqueFormModal({
  isOpen,
  onClose,
  onSuccess,
  inline = false,
  entreEstoques = false,
}: PedidoEstoqueFormModalProps) {
  const [observacao, setObservacao] = useState('');

  const [setorId, setSetorId] = useState<number | string>('');
  const [internacaoId, setInternacaoId] = useState<number | string>('');
  const [internacaoSelecionada, setInternacaoSelecionada] = useState<Internacao | null>(null);

  const [estoqueOrigemId, setEstoqueOrigemId] = useState<number | string>('');
  const [estoqueDestinoId, setEstoqueDestinoId] = useState<number | string>('');

  const [produtoId, setProdutoId] = useState<number | string>('');
  const [tipoProduto, setTipoProduto] = useState<'materiais' | 'medicamentos'>('materiais');
  const [unidadeRequisicao, setUnidadeRequisicao] = useState<'ARMAZENAMENTO' | 'DISPENSACAO'>('ARMAZENAMENTO');
  const [quantidade, setQuantidade] = useState<number | string>('');
  const [valorUnitario, setValorUnitario] = useState<number | string>('');
  const [doseSolicitada, setDoseSolicitada] = useState<number | string>('');
  const [tipoDosagemId, setTipoDosagemId] = useState<number | string>('');

  const [itens, setItens] = useState<ItemLocal[]>([]);
  const [estoques, setEstoques] = useState<any[]>([]);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [setores, setSetores] = useState<any[]>([]);
  const [internacoes, setInternacoes] = useState<Internacao[]>([]);

  const [loadingForm, setLoadingForm] = useState(false);
  const [loadingProdutos, setLoadingProdutos] = useState(false);
  const [erro, setErro] = useState('');
  const erroRef = useRef<HTMLDivElement>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isCloseConfirmModalOpen, setIsCloseConfirmModalOpen] = useState(false);
  const [isEspelhoOpen, setIsEspelhoOpen] = useState(false);
  const [pedidoCriado, setPedidoCriado] = useState<PedidoEstoque | null>(null);
  const [isEstoqueModalOpen, setIsEstoqueModalOpen] = useState(false);
  const [isSetorModalOpen, setIsSetorModalOpen] = useState(false);

  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0);
  };

  useEffect(() => {
    if (erro && erroRef.current) {
      erroRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [erro]);

  useEffect(() => {
    if (isOpen) {
      carregarListasApoio();
    } else {
      resetarFormulario();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelado = false;
    setProdutoId('');
    setProdutos([]);
    setLoadingProdutos(true);

    async function carregarProdutos() {
      const limite = 500;
      const estoqueId = estoqueOrigemId ? Number(estoqueOrigemId) : undefined;
      const listar = (skip: number) => produtoService.listarParaPedido(skip, limite, tipoProduto === 'medicamentos', estoqueId);
      try {
        const primeira = await listar(0);
        const dados = [...primeira.dados];
        for (let pagina = 1; pagina < primeira.total_paginas && !cancelado; pagina++) {
          const resposta = await listar(pagina * limite);
          dados.push(...resposta.dados);
        }
        if (!cancelado) setProdutos(dados);
      } catch {
        if (!cancelado) toast.error('Não foi possível carregar os produtos.');
      } finally {
        if (!cancelado) setLoadingProdutos(false);
      }
    }

    void carregarProdutos();
    return () => { cancelado = true; };
  }, [isOpen, estoqueOrigemId, tipoProduto]);

  useEffect(() => {
    if (produtoId) {
      const prod = produtos.find(p => p.id === Number(produtoId));
      if (prod) {
        if (entreEstoques && unidadeRequisicao === 'ARMAZENAMENTO') {
          setValorUnitario(prod.valor_unitario || 0);
        } else {
          const fator = Number(prod.fator_conversao) || 1;
          setValorUnitario(prod.valor_dispensacao || ((prod.valor_unitario || 0) / fator));
        }
      }
      setQuantidade('');
      setDoseSolicitada('');
      setTipoDosagemId('');
    } else {
      setValorUnitario('');
      setQuantidade('');
      setDoseSolicitada('');
      setTipoDosagemId('');
    }
  }, [produtoId, produtos, entreEstoques, unidadeRequisicao]);

  useEffect(() => {
    if (produtoId && doseSolicitada && tipoDosagemId) {
      const prod = produtos.find(p => p.id === Number(produtoId));
      if (prod && prod.dosagens) {
        const dosagem = prod.dosagens.find((d: any) => d.tipo_dosagem_id === Number(tipoDosagemId));
        if (dosagem && dosagem.fator_conversao > 0) {
          const qtdCalculada = Math.ceil(Number(doseSolicitada) / dosagem.fator_conversao);
          setQuantidade(qtdCalculada);
        }
      }
    }
  }, [doseSolicitada, tipoDosagemId, produtoId, produtos]);

  async function carregarListasApoio() {
    try {
      const [resSetores, resEstoques, resInternacoes] = await Promise.all([
        setorService.lists(0, 100, undefined, true),
        estoqueService.lists(0, 100, undefined, true),
        internacaoService.listar(0, 200, undefined, undefined, 'ATIVA'),
      ]);
      setSetores(resSetores.dados || []);
      setEstoques(resEstoques.dados || []);
      setInternacoes(resInternacoes.dados || []);
    } catch (error) {
      toast.error('Erro ao carregar listas de apoio.');
    }
  }

  const resetarFormulario = () => {
    setEstoqueOrigemId('');
    setSetorId('');
    setInternacaoId('');
    setInternacaoSelecionada(null);
    setObservacao('');
    setEstoqueDestinoId('');
    setProdutoId('');
    setTipoProduto('materiais');
    setQuantidade('');
    setValorUnitario('');
    setDoseSolicitada('');
    setTipoDosagemId('');
    setItens([]);
    setErro('');
    setIsConfirmModalOpen(false);
    setIsCloseConfirmModalOpen(false);
  };

  const handleCloseAttempt = () => {
    if (itens.length > 0) {
      setIsCloseConfirmModalOpen(true);
    } else {
      onClose();
    }
  };

  const handleAdicionarItem = () => {
    if (!produtoId || Number(quantidade) <= 0) {
      setErro('Preencha o produto e a quantidade corretamente.');
      return;
    }

    const produto = produtos.find(p => p.id === Number(produtoId));
    if (!produto) return;

    const dosagemSelecionada = produto.dosagens?.find((d: any) => d.tipo_dosagem_id === Number(tipoDosagemId));

    const fatorConversao = Number(produto.fator_conversao) || 1;
    const siglaArmazenamento = produto.unidade?.sigla || 'UN';
    const siglaDispensacao = produto.unidade_dispensacao?.sigla || siglaArmazenamento;
    const qtdDigitada = Number(quantidade);
    const usandoArmazenamento = entreEstoques && unidadeRequisicao === 'ARMAZENAMENTO';
    const qtdParaApi = usandoArmazenamento ? qtdDigitada * fatorConversao : qtdDigitada;
    const unidadeExibicao = usandoArmazenamento ? siglaArmazenamento : siglaDispensacao;
    const equivalenciaTexto =
      usandoArmazenamento && fatorConversao !== 1
        ? `${Number(qtdParaApi).toLocaleString('pt-BR', { maximumFractionDigits: 3 })} ${siglaDispensacao}`
        : undefined;

    setItens([...itens, {
      id_temp: Math.random().toString(36).substring(2, 9),
      produto_id: produto.id,
      produto_nome: produto.nome,
      produto_unidade: unidadeExibicao,
      quantidade_solicitada: qtdParaApi,
      quantidade_exibicao: qtdDigitada,
      equivalencia_texto: equivalenciaTexto,
      valor_unitario: Number(valorUnitario || 0),
      valor_total: Number(valorUnitario || 0) * qtdDigitada,
      tipo_dosagem_id: tipoDosagemId ? Number(tipoDosagemId) : undefined,
      dose_solicitada: doseSolicitada ? Number(doseSolicitada) : undefined,
      tipo_dosagem_nome: dosagemSelecionada?.tipo_dosagem?.nome,
    }]);

    setProdutoId('');
    setQuantidade('');
    setDoseSolicitada('');
    setTipoDosagemId('');
    setErro('');
  };

  const handleRemoverItem = (id_temp: string) => {
    setItens(itens.filter(i => i.id_temp !== id_temp));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (itens.length === 0) { setErro('Adicione pelo menos um item.'); return; }
    if (!estoqueOrigemId) {
      setErro(entreEstoques ? 'O campo Estoque Atendedor é obrigatório.' : 'O campo Almoxarifado de Origem é obrigatório.');
      return;
    }
    if (entreEstoques) {
      if (!estoqueDestinoId) {
        setErro('O campo Estoque Solicitante é obrigatório.');
        return;
      }
      if (String(estoqueOrigemId) === String(estoqueDestinoId)) {
        setErro('O Estoque Solicitante e o Estoque Atendedor devem ser diferentes.');
        return;
      }
    } else if (!setorId) {
      setErro('O campo Setor Solicitante é obrigatório.');
      return;
    }
    setIsConfirmModalOpen(true);
  };

  const executarSalvar = async () => {
    setLoadingForm(true);
    try {
      const payload: PedidoEstoqueCreate = {
        setor_id: entreEstoques ? undefined : (setorId ? Number(setorId) : undefined),
        internacao_id: internacaoId ? Number(internacaoId) : undefined,
        estoque_origem_id: estoqueOrigemId ? Number(estoqueOrigemId) : undefined,
        estoque_destino_id: entreEstoques && estoqueDestinoId ? Number(estoqueDestinoId) : undefined,
        observacao,
        itens: itens.map(i => ({
          produto_id: i.produto_id,
          quantidade_solicitada: i.quantidade_solicitada,
          tipo_dosagem_id: i.tipo_dosagem_id,
          dose_solicitada: i.dose_solicitada,
        })),
      };

      const res = await pedidoEstoqueService.create(payload);
      toast.success('Pedido registrado com sucesso!');
      setPedidoCriado(res);
      setIsConfirmModalOpen(false);
      setIsEspelhoOpen(true);
      onSuccess();
    } catch (error) {
      const axiosError = error as AxiosError<ErrorResponse>;
      setErro(axiosError.response?.data?.detail || 'Erro ao salvar o pedido.');
      setIsConfirmModalOpen(false);
    } finally {
      setLoadingForm(false);
    }
  };

  const handleSelectInternacao = (id: string) => {
    const inter = internacoes.find(i => String(i.id) === id);
    if (inter) {
      setInternacaoId(inter.id);
      setInternacaoSelecionada(inter);
    }
  };

  const produtoSelecionado = produtos.find(p => p.id === Number(produtoId));
  const possuiDosagens = produtoSelecionado && produtoSelecionado.dosagens && produtoSelecionado.dosagens.length > 0;

  if (!isOpen) return null;

  return (
    <Flex
      position={inline ? 'relative' : 'fixed'}
      inset={inline ? undefined : 0}
      zIndex={inline ? undefined : 60}
      h={inline ? 'calc(100vh - 5.5rem)' : undefined}
      minH={inline ? 0 : undefined}
      align={inline ? 'stretch' : 'center'}
      justify={inline ? 'flex-start' : 'center'}
      bg={inline ? 'transparent' : 'rgba(15, 23, 42, 0.6)'}
      backdropFilter={inline ? undefined : 'blur(4px)'}
      p={inline ? 0 : { base: 2, sm: 4 }}
    >
      <Flex
        direction="column"
        bg="bg.surface"
        rounded="2xl"
        shadow={inline ? 'xs' : '2xl'}
        w="full"
        maxW={inline ? 'full' : '5xl'}
        flex={inline ? 1 : undefined}
        minH={inline ? 0 : undefined}
        overflow="hidden"
        maxH={inline ? 'full' : { base: '95vh', sm: '90vh' }}
        borderWidth="1px"
        borderColor="border.subtle"
      >
        {/* CABEÇALHO */}
        <Flex
          px={6}
          py={4}
          borderBottomWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="space-between"
          align="center"
          flexShrink={0}
        >
          <HStack gap={3}>
            <Flex
              w={11}
              h={11}
              rounded="xl"
              bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
              align="center"
              justify="center"
              color={{ base: 'blue.600', _dark: 'blue.400' }}
              flexShrink={0}
            >
              <Icon icon="lucide:package-plus" width={20} height={20} />
            </Flex>
            <Box>
              <Heading as={inline ? 'h1' : 'h2'} fontSize={inline ? 'xl' : 'lg'} fontWeight="bold" color="fg.primary">
                {entreEstoques
                  ? 'Requisição entre Estoques'
                  : inline
                    ? 'Requisições / Pedidos de Materiais'
                    : 'Novo Pedido de Materiais'}
              </Heading>
              <Text fontSize="xs" color="fg.muted">
                {entreEstoques
                  ? 'Solicitação de transferência de insumos ou medicamentos entre almoxarifados/estoques'
                  : 'Solicitação de insumos ou medicamentos ao almoxarifado'}
              </Text>
            </Box>
          </HStack>
          {!inline && (
            <IconButton
              type="button"
              aria-label="Fechar"
              variant="ghost"
              size="sm"
              rounded="xl"
              color="fg.muted"
              _hover={{ color: 'red.500', bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' } }}
              onClick={handleCloseAttempt}
            >
              <Icon icon="lucide:x" width={20} height={20} />
            </IconButton>
          )}
        </Flex>

        {/* CORPO */}
        <Flex direction={{ base: 'column', md: 'row' }} flex="1" overflow="hidden">
          <Box
            w={{ base: 'full', md: '41.666667%' }}
            p={{ base: 4, sm: 6 }}
            borderBottomWidth={{ base: '1px', md: '0' }}
            borderRightWidth={{ base: '0', md: '1px' }}
            borderColor="border.subtle"
            overflowY="auto"
          >
            <Stack gap={5}>
              <Box ref={erroRef}>
                {erro && (
                  <HStack
                    p={3.5}
                    bg={{ base: '#fff1f2', _dark: 'rgba(136, 19, 55, 0.2)' }}
                    color={{ base: '#e11d48', _dark: '#fb7185' }}
                    borderWidth="1px"
                    borderColor={{ base: '#fecdd3', _dark: 'rgba(159, 18, 57, 0.5)' }}
                    rounded="xl"
                    fontSize="xs"
                    fontWeight="semibold"
                    gap={2}
                  >
                    <Box flexShrink={0}>
                      <Icon icon="lucide:alert-circle" width={16} height={16} />
                    </Box>
                    <Text>{erro}</Text>
                  </HStack>
                )}
              </Box>

              {/* SEÇÃO: DADOS DO PEDIDO */}
              <Stack
                p={5}
                rounded="2xl"
                bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.3)' }}
                borderWidth="1px"
                borderColor="border.subtle"
                gap={4}
              >
                <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:clipboard-list" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      Dados do Pedido
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      {entreEstoques ? 'Estoque atendedor, estoque solicitante e vínculo' : 'Origem, setor solicitante e vínculo'}
                    </Text>
                  </Box>
                </HStack>

                <Box>
                  <Flex align="center" justify="space-between" mb={1.5}>
                    <Text as="label" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                      {entreEstoques ? 'Estoque Atendedor' : 'Almoxarifado de Origem'} <Box as="span" color="red.500">*</Box>
                    </Text>
                    <Can permission="estoque:criar">
                      <chakra.button
                        type="button"
                        onClick={() => setIsEstoqueModalOpen(true)}
                        display="inline-flex"
                        alignItems="center"
                        gap={1}
                        fontSize="xs"
                        fontWeight="semibold"
                        color={{ base: 'blue.600', _dark: 'blue.400' }}
                        _hover={{ color: 'blue.700' }}
                        cursor="pointer"
                      >
                        <Icon icon="lucide:plus" width={14} height={14} /> Novo
                      </chakra.button>
                    </Can>
                  </Flex>
                  <Box position="relative">
                    <Flex position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color="fg.muted">
                      <Icon icon="lucide:warehouse" width={16} height={16} />
                    </Flex>
                    {(() => {
                      const _col1 = createListCollection({ items: [{ value: '', label: String(entreEstoques ? 'Selecione o estoque atendedor...' : 'Selecione a origem...') }, ...estoques.map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                      return (
                        <Select.Root collection={_col1} value={[String((estoqueOrigemId) ?? '')]} onValueChange={(details) => setEstoqueOrigemId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger pl={10} pr={8} h="42px" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                              <Select.ValueText placeholder={String(entreEstoques ? 'Selecione o estoque atendedor...' : 'Selecione a origem...')} truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col1.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      );
                    })()}
                  </Box>
                </Box>

                {entreEstoques ? (
                  <Box>
                    <Flex align="center" justify="space-between" mb={1.5}>
                      <Text as="label" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                        Estoque Solicitante <Box as="span" color="red.500">*</Box>
                      </Text>
                      <Can permission="estoque:criar">
                        <chakra.button
                          type="button"
                          onClick={() => setIsEstoqueModalOpen(true)}
                          display="inline-flex"
                          alignItems="center"
                          gap={1}
                          fontSize="xs"
                          fontWeight="semibold"
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
                          _hover={{ color: 'blue.700' }}
                          cursor="pointer"
                        >
                          <Icon icon="lucide:plus" width={14} height={14} /> Novo
                        </chakra.button>
                      </Can>
                    </Flex>
                    <Box position="relative">
                      <Flex position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color="fg.muted">
                        <Icon icon="lucide:arrow-right-left" width={16} height={16} />
                      </Flex>
                      {(() => {
                        const _col2 = createListCollection({ items: [{ value: '', label: "Selecione o estoque solicitante..." }, ...estoques
                            .filter(e => String(e.id) !== String(estoqueOrigemId)).map((e) => ({ value: String(e.id), label: String(e.nome) }))] });
                        return (
                          <Select.Root collection={_col2} value={[String((estoqueDestinoId) ?? '')]} onValueChange={(details) => setEstoqueDestinoId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger pl={10} pr={8} h="42px" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                <Select.ValueText placeholder="Selecione o estoque solicitante..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {_col2.items.map((item) => (
                                    <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                      <Select.ItemText>{item.label}</Select.ItemText>
                                      <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                    </Select.Item>
                                  ))}
                                </Select.Content>
                              </Select.Positioner>
                            </Portal>
                          </Select.Root>
                        );
                      })()}
                    </Box>
                  </Box>
                ) : (
                  <Box>
                    <Flex align="center" justify="space-between" mb={1.5}>
                      <Text as="label" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                        Setor Solicitante <Box as="span" color="red.500">*</Box>
                      </Text>
                      <Can permission="setor:criar">
                        <chakra.button
                          type="button"
                          onClick={() => setIsSetorModalOpen(true)}
                          display="inline-flex"
                          alignItems="center"
                          gap={1}
                          fontSize="xs"
                          fontWeight="semibold"
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
                          _hover={{ color: 'blue.700' }}
                          cursor="pointer"
                        >
                          <Icon icon="lucide:plus" width={14} height={14} /> Novo
                        </chakra.button>
                      </Can>
                    </Flex>
                    <Box position="relative">
                      <Flex position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color="fg.muted">
                        <Icon icon="lucide:building-2" width={16} height={16} />
                      </Flex>
                      {(() => {
                        const _col3 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...setores.map((s) => ({ value: String(s.id), label: String(s.nome) }))] });
                        return (
                          <Select.Root collection={_col3} value={[String((setorId) ?? '')]} onValueChange={(details) => setSetorId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger pl={10} pr={8} h="42px" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                                <Select.ValueText placeholder="Selecione..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {_col3.items.map((item) => (
                                    <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                      <Select.ItemText>{item.label}</Select.ItemText>
                                      <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                    </Select.Item>
                                  ))}
                                </Select.Content>
                              </Select.Positioner>
                            </Portal>
                          </Select.Root>
                        );
                      })()}
                    </Box>
                  </Box>
                )}

                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Vincular Internação (Paciente)
                  </Text>
                  <BuscadorAutocomplete
                    items={internacoes}
                    placeholder="Buscar internação ativa..."
                    onSelect={handleSelectInternacao}
                    renderItem={(item) => `${item.paciente?.nome} - Leito: ${item.leito?.numero}`}
                  />
                  {internacaoSelecionada && (
                    <Flex
                      mt={2}
                      p={2.5}
                      bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                      rounded="xl"
                      borderWidth="1px"
                      borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                      justify="space-between"
                      align="center"
                    >
                      <HStack gap={1.5} fontSize="xs" fontWeight="semibold" color={{ base: 'blue.700', _dark: 'blue.300' }}>
                        <Box flexShrink={0}>
                          <Icon icon="lucide:user-check" width={16} height={16} />
                        </Box>
                        <Text>{internacaoSelecionada.paciente?.nome}</Text>
                      </HStack>
                      <IconButton
                        type="button"
                        aria-label="Remover vínculo"
                        variant="ghost"
                        size="2xs"
                        rounded="lg"
                        color="red.500"
                        _hover={{ bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.3)' } }}
                        onClick={() => { setInternacaoId(''); setInternacaoSelecionada(null); }}
                      >
                        <Icon icon="lucide:x" width={14} height={14} />
                      </IconButton>
                    </Flex>
                  )}
                </Box>

                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    Observação
                  </Text>
                  <Box position="relative">
                    <Flex position="absolute" left={3.5} top={3} pointerEvents="none" zIndex={1} color="fg.muted">
                      <Icon icon="lucide:file-text" width={16} height={16} />
                    </Flex>
                    <Textarea
                      value={observacao}
                      onChange={(e) => setObservacao(e.target.value)}
                      pl={10}
                      pr={3.5}
                      py={2.5}
                      fontSize="sm"
                      rounded="xl"
                      borderColor="border.subtle"
                      bg="bg.surface"
                      color="fg.primary"
                      rows={2}
                      placeholder="Observações opcionais..."
                    />
                  </Box>
                </Box>
              </Stack>

              {/* SEÇÃO: ADICIONAR ITEM */}
              <Stack
                p={5}
                rounded="2xl"
                bg={{ base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.3)' }}
                borderWidth="1px"
                borderColor="border.subtle"
                gap={4}
              >
                <HStack gap={2.5} pb={2} borderBottomWidth="1px" borderColor="border.subtle">
                  <Flex
                    w={7}
                    h={7}
                    rounded="lg"
                    bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                    color={{ base: 'blue.600', _dark: 'blue.400' }}
                    align="center"
                    justify="center"
                  >
                    <Icon icon="lucide:package" width={16} height={16} />
                  </Flex>
                  <Box>
                    <Heading as="h3" fontSize="xs" fontWeight="bold" color="fg.primary">
                      Adicionar Item
                    </Heading>
                    <Text fontSize="11px" color="fg.muted">
                      Selecione o produto e informe a quantidade
                    </Text>
                  </Box>
                </HStack>

                <chakra.fieldset display="flex" flexWrap="wrap" gap={4} fontSize="sm" color="fg.secondary" border="none" p={0} m={0}>
                  <chakra.legend mb={1.5} fontSize="xs" fontWeight="semibold">
                    Tipo de produto
                  </chakra.legend>
                  <chakra.label display="flex" alignItems="center" gap={2} cursor="pointer">
                    <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={tipoProduto === 'materiais' ? String('on') : ''} onValueChange={() => setTipoProduto('materiais')} name="tipo-produto-pedido"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                    Materiais
                  </chakra.label>
                  <chakra.label display="flex" alignItems="center" gap={2} cursor="pointer">
                    <RadioGroup.Root colorPalette="brand" size="sm" display="inline-flex" value={tipoProduto === 'medicamentos' ? String('on') : ''} onValueChange={() => setTipoProduto('medicamentos')} name="tipo-produto-pedido"><RadioGroup.Item value={String('on')} cursor="pointer" as="span"><RadioGroup.ItemHiddenInput /><RadioGroup.ItemIndicator /></RadioGroup.Item></RadioGroup.Root>
                    Medicamentos
                  </chakra.label>
                </chakra.fieldset>

                <Box>
                  <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                    {tipoProduto === 'medicamentos' ? 'Medicamento' : 'Produto / Material'} <Box as="span" color="red.500">*</Box>
                  </Text>
                  {!produtoId ? (
                    <BuscadorAutocomplete
                      key={tipoProduto}
                      items={produtos}
                      placeholder={loadingProdutos ? 'Carregando itens...' : 'Buscar produto pelo nome...'}
                      onSelect={(id) => setProdutoId(id)}
                      renderItem={(p) => `${p.nome} (${p.unidade?.sigla || 'UN'})`}
                    />
                  ) : (
                    <Flex
                      p={3}
                      bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                      borderWidth="1px"
                      borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                      rounded="xl"
                      align="center"
                      justify="space-between"
                    >
                      <HStack gap={3} overflow="hidden">
                        <Flex
                          p={2}
                          bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.4)' }}
                          rounded="lg"
                          color={{ base: 'blue.600', _dark: 'blue.400' }}
                          flexShrink={0}
                        >
                          <Icon icon="lucide:package" width={16} height={16} />
                        </Flex>
                        <Box minW={0}>
                          <Text fontSize="xs" fontWeight="bold" color="fg.primary" truncate>
                            {produtos.find(p => p.id === Number(produtoId))?.nome}
                          </Text>
                          <HStack fontSize="11px" fontWeight="semibold" color={{ base: 'blue.600', _dark: 'blue.400' }} gap={1}>
                            <Icon icon="lucide:tag" width={12} height={12} />
                            <Text>
                              {produtos.find(p => p.id === Number(produtoId))?.unidade_dispensacao?.sigla ||
                                produtos.find(p => p.id === Number(produtoId))?.unidade?.sigla}
                            </Text>
                          </HStack>
                        </Box>
                      </HStack>
                      <IconButton
                        type="button"
                        aria-label="Trocar Produto"
                        title="Trocar Produto"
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

                {entreEstoques && produtoSelecionado && (
                  <Box>
                    <Flex align="center" justify="space-between" mb={1.5}>
                      <Text as="label" fontSize="xs" fontWeight="semibold" color="fg.secondary">
                        Tipo de Unidade
                      </Text>
                      {Number(produtoSelecionado.fator_conversao) > 1 && (
                        <Text fontSize="11px" color="fg.muted">
                          1 {produtoSelecionado.unidade?.sigla || 'UN'} ={' '}
                          {Number(produtoSelecionado.fator_conversao).toLocaleString('pt-BR', { maximumFractionDigits: 3 })}{' '}
                          {produtoSelecionado.unidade_dispensacao?.sigla || produtoSelecionado.unidade?.sigla || 'UN'}
                        </Text>
                      )}
                    </Flex>
                    {(() => {
                      const _col4 = createListCollection({ items: [{ value: "ARMAZENAMENTO", label: `Unidade de Armazenamento (${produtoSelecionado.unidade?.sigla || 'UN'})` }, { value: "DISPENSACAO", label: `Unidade de Dispensação (${produtoSelecionado.unidade_dispensacao?.sigla || produtoSelecionado.unidade?.sigla || 'UN'})` }] });
                      return (
                        <Select.Root collection={_col4} value={String((unidadeRequisicao) ?? '') !== '' ? [String(unidadeRequisicao)] : []} onValueChange={(details) => {
                          setUnidadeRequisicao((details.value[0] ?? '') as 'ARMAZENAMENTO' | 'DISPENSACAO');
                          setQuantidade('');
                        }} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                          <Select.HiddenSelect />
                          <Select.Control>
                            <Select.Trigger h="42px" fontSize="sm" rounded="xl" borderColor="border.subtle" bg="bg.surface" color="fg.primary">
                              <Select.ValueText placeholder='Selecione...' truncate />
                            </Select.Trigger>
                            <Select.IndicatorGroup>
                              <Select.Indicator />
                            </Select.IndicatorGroup>
                          </Select.Control>
                          <Portal>
                            <Select.Positioner zIndex={2000}>
                              <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                {_col4.items.map((item) => (
                                  <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                    <Select.ItemText>{item.label}</Select.ItemText>
                                    <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                  </Select.Item>
                                ))}
                              </Select.Content>
                            </Select.Positioner>
                          </Portal>
                        </Select.Root>
                      );
                    })()}
                  </Box>
                )}

                {possuiDosagens && (
                  <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Dose Solicitada
                      </Text>
                      <Box position="relative">
                        <Flex position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color="blue.500">
                          <Icon icon="lucide:flask-conical" width={16} height={16} />
                        </Flex>
                        <Input
                          type="number"
                          size="sm"
                          h="42px"
                          value={doseSolicitada}
                          onChange={(e) => setDoseSolicitada(e.target.value)}
                          pl={10}
                          pr={3.5}
                          fontSize="sm"
                          rounded="xl"
                          borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                          bg={{ base: 'rgba(239, 246, 255, 0.5)', _dark: 'rgba(30, 58, 138, 0.1)' }}
                          color="fg.primary"
                          placeholder="Ex: 1000"
                        />
                      </Box>
                    </Box>
                    <Box>
                      <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                        Unidade da Dosagem <Box as="span" color="red.500">*</Box>
                      </Text>
                      {(() => {
                        const _col5 = createListCollection({ items: [{ value: '', label: "Selecione..." }, ...produtoSelecionado.dosagens.map((d: any) => ({ value: String(d.tipo_dosagem_id), label: `${d.tipo_dosagem?.nome}(Fator: ${d.fator_conversao})` }))] });
                        return (
                          <Select.Root collection={_col5} value={[String((tipoDosagemId) ?? '')]} onValueChange={(details) => setTipoDosagemId((details.value[0] ?? ''))} size="sm" positioning={{ sameWidth: false, placement: 'bottom-start', gutter: 4 }}>
                            <Select.HiddenSelect />
                            <Select.Control>
                              <Select.Trigger h="42px" fontSize="sm" rounded="xl" borderColor={{ base: 'blue.200', _dark: 'blue.800' }} bg={{ base: 'rgba(239, 246, 255, 0.5)', _dark: 'rgba(30, 58, 138, 0.1)' }} color="fg.primary">
                                <Select.ValueText placeholder="Selecione..." truncate />
                              </Select.Trigger>
                              <Select.IndicatorGroup>
                                <Select.Indicator />
                              </Select.IndicatorGroup>
                            </Select.Control>
                            <Portal>
                              <Select.Positioner zIndex={2000}>
                                <Select.Content bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="xl" shadow="lg" p={1.5} minW="var(--reference-width)" maxW="min(440px, calc(100vw - 24px))" maxH="260px" overflowY="auto" className="custom-scrollbar">
                                  {_col5.items.map((item) => (
                                    <Select.Item key={item.value} item={item} rounded="lg" px={2.5} py={2} fontSize="sm" cursor="pointer" _highlighted={{ bg: { base: 'brand.50', _dark: 'brand.900/45' }, color: { base: 'brand.700', _dark: 'brand.200' } }}>
                                      <Select.ItemText>{item.label}</Select.ItemText>
                                      <Select.ItemIndicator color={{ base: 'brand.600', _dark: 'brand.400' }} />
                                    </Select.Item>
                                  ))}
                                </Select.Content>
                              </Select.Positioner>
                            </Portal>
                          </Select.Root>
                        );
                      })()}
                    </Box>
                  </Grid>
                )}

                <Grid templateColumns="repeat(2, 1fr)" gap={3}>
                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Quantidade Física <Box as="span" color="red.500">*</Box>
                      {possuiDosagens && doseSolicitada && (
                        <Box as="span" color={{ base: 'blue.600', _dark: 'blue.400' }} ml={1} fontSize="11px">
                          (Calculada)
                        </Box>
                      )}
                    </Text>
                    <Box position="relative">
                      <Flex position="absolute" left={3.5} top="50%" transform="translateY(-50%)" pointerEvents="none" zIndex={1} color="fg.muted">
                        <Icon icon="lucide:hash" width={16} height={16} />
                      </Flex>
                      <Input
                        type="number"
                        size="sm"
                        h="42px"
                        value={quantidade}
                        onChange={(e) => setQuantidade(e.target.value)}
                        pl={10}
                        pr={3.5}
                        fontSize="sm"
                        rounded="xl"
                        borderColor="border.subtle"
                        bg={possuiDosagens && doseSolicitada ? 'bg.subtle' : 'bg.surface'}
                        color="fg.primary"
                        placeholder="0.00"
                      />
                    </Box>
                  </Box>
                  <Box>
                    <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                      Preço Unitário
                    </Text>
                    <Flex
                      align="center"
                      w="full"
                      h="42px"
                      px={3.5}
                      borderWidth="1px"
                      borderColor="border.subtle"
                      rounded="xl"
                      fontSize="sm"
                      bg="bg.subtle"
                      color="fg.secondary"
                      fontWeight="semibold"
                    >
                      {formatarMoeda(Number(valorUnitario || 0))}
                    </Flex>
                  </Box>
                </Grid>

                <Button
                  type="button"
                  onClick={handleAdicionarItem}
                  w="full"
                  size="sm"
                  h="40px"
                  bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.2)' }}
                  color={{ base: 'blue.600', _dark: 'blue.400' }}
                  borderWidth="1px"
                  borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                  rounded="xl"
                  fontSize="xs"
                  fontWeight="semibold"
                  _hover={{ bg: 'blue.600', color: 'white', borderColor: 'blue.600' }}
                >
                  <Icon icon="lucide:package-plus" width={16} height={16} />
                  Adicionar Item
                </Button>
              </Stack>
            </Stack>
          </Box>

          {/* COLUNA DIREITA: LISTA DE ITENS */}
          <Flex
            direction="column"
            w={{ base: 'full', md: '58.333333%' }}
            p={{ base: 4, sm: 6 }}
            bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.4)' }}
            overflow="hidden"
            minH={{ base: '300px', md: 0 }}
          >
            <Flex justify="space-between" align="center" mb={4} pb={3} borderBottomWidth="1px" borderColor="border.subtle">
              <HStack gap={2}>
                <Box color={{ base: 'blue.600', _dark: 'blue.400' }}>
                  <Icon icon="lucide:list-checks" width={20} height={20} />
                </Box>
                <Heading as="h3" fontSize="sm" fontWeight="bold" color="fg.primary">
                  Itens do Pedido
                </Heading>
              </HStack>
              <Flex
                as="span"
                display="inline-flex"
                align="center"
                gap={1.5}
                px={2.5}
                py={0.5}
                rounded="full"
                fontSize="xs"
                fontWeight="semibold"
                bg={{ base: 'blue.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                color={{ base: 'blue.600', _dark: 'blue.400' }}
              >
                <Box as="span" w={1.5} h={1.5} rounded="full" bg={{ base: 'blue.600', _dark: 'blue.400' }} />
                {itens.length} {itens.length === 1 ? 'item' : 'itens'}
              </Flex>
            </Flex>

            <Box flex="1" overflowY="auto" bg="bg.surface" borderWidth="1px" borderColor="border.subtle" rounded="2xl" shadow="xs">
              {itens.length === 0 ? (
                <Flex direction="column" align="center" justify="center" h="full" color="fg.muted" p={8} textAlign="center">
                  <Flex w={14} h={14} rounded="2xl" bg="bg.subtle" align="center" justify="center" mb={3} color="fg.muted">
                    <Icon icon="lucide:box" width={28} height={28} />
                  </Flex>
                  <Text fontSize="sm" fontWeight="semibold" color="fg.secondary">
                    Nenhum item adicionado
                  </Text>
                  <Text fontSize="xs" color="fg.muted" mt={0.5}>
                    Utilize o formulário ao lado para incluir produtos no pedido.
                  </Text>
                </Flex>
              ) : (
                <Box as="ul" listStyleType="none" m={0} p={0}>
                  {itens.map((item, idx) => (
                    <Flex
                      as="li"
                      key={item.id_temp}
                      p={{ base: 3.5, sm: 4 }}
                      justify="space-between"
                      align="center"
                      borderTopWidth={idx === 0 ? '0' : '1px'}
                      borderColor="border.subtle"
                      _hover={{ bg: { base: 'bg.canvas', _dark: 'rgba(30, 41, 59, 0.4)' } }}
                      transition="background 0.15s"
                    >
                      <Box flex="1" minW={0} pr={3}>
                        <Flex fontWeight="semibold" color="fg.primary" fontSize="sm" align="center" gap={2}>
                          <Text truncate>{item.produto_nome}</Text>
                          {item.dose_solicitada && item.tipo_dosagem_nome && (
                            <Box
                              as="span"
                              display={{ base: 'none', sm: 'inline-block' }}
                              bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.4)' }}
                              color={{ base: 'blue.700', _dark: 'blue.300' }}
                              borderWidth="1px"
                              borderColor={{ base: 'blue.200', _dark: 'blue.800' }}
                              px={2}
                              py={0.5}
                              rounded="md"
                              fontSize="11px"
                              fontWeight="semibold"
                              flexShrink={0}
                            >
                              Dose: {Number(item.dose_solicitada).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} {item.tipo_dosagem_nome}
                            </Box>
                          )}
                        </Flex>
                        <Text fontSize="xs" color="fg.muted" mt={0.5}>
                          Solicitado:{' '}
                          <Box as="strong" color="fg.secondary">
                            {Number(item.quantidade_exibicao ?? item.quantidade_solicitada).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} {item.produto_unidade}
                          </Box>
                          {item.equivalencia_texto && (
                            <Box as="span" color="fg.muted" ml={1}>
                              (= {item.equivalencia_texto})
                            </Box>
                          )}
                          {item.dose_solicitada && item.tipo_dosagem_nome && (
                            <Box
                              as="span"
                              display={{ base: 'inline-block', sm: 'none' }}
                              bg={{ base: 'blue.50', _dark: 'rgba(30, 58, 138, 0.4)' }}
                              color={{ base: 'blue.700', _dark: 'blue.300' }}
                              px={1.5}
                              py={0.5}
                              rounded="sm"
                              fontSize="11px"
                              fontWeight="semibold"
                              ml={2}
                            >
                              Dose: {Number(item.dose_solicitada).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} {item.tipo_dosagem_nome}
                            </Box>
                          )}
                        </Text>
                      </Box>
                      <HStack gap={3}>
                        <Text fontSize="sm" fontWeight="bold" color="fg.primary">
                          {formatarMoeda(item.valor_total)}
                        </Text>
                        <IconButton
                          type="button"
                          aria-label="Remover item"
                          title="Remover item"
                          variant="ghost"
                          size="sm"
                          rounded="xl"
                          color="fg.muted"
                          _hover={{ color: 'red.600', bg: { base: 'red.50', _dark: 'rgba(127, 29, 29, 0.2)' } }}
                          onClick={() => handleRemoverItem(item.id_temp)}
                        >
                          <Icon icon="lucide:trash-2" width={16} height={16} />
                        </IconButton>
                      </HStack>
                    </Flex>
                  ))}
                </Box>
              )}
            </Box>
          </Flex>
        </Flex>

        {/* RODAPÉ */}
        <Flex
          px={6}
          py={4}
          borderTopWidth="1px"
          borderColor="border.subtle"
          bg={{ base: 'bg.canvas', _dark: 'rgba(2, 6, 23, 0.8)' }}
          justify="flex-end"
          gap={3}
          flexShrink={0}
        >
          <Button
            type="button"
            variant="ghost"
            size="sm"
            rounded="xl"
            px={4}
            fontSize="xs"
            fontWeight="semibold"
            color="fg.secondary"
            _hover={{ bg: { base: 'gray.200', _dark: 'gray.800' } }}
            onClick={inline ? resetarFormulario : handleCloseAttempt}
          >
            {inline ? 'Limpar Formulário' : 'Cancelar'}
          </Button>
          <Button
            type="button"
            size="sm"
            rounded="xl"
            px={5}
            fontSize="xs"
            fontWeight="semibold"
            bg="blue.600"
            color="white"
            _hover={{ bg: 'blue.700' }}
            disabled={loadingForm || itens.length === 0}
            onClick={handleSubmit}
          >
            {loadingForm ? (
              'Salvando...'
            ) : (
              <>
                <Icon icon="lucide:check" width={16} height={16} />
                Criar Pedido
              </>
            )}
          </Button>
        </Flex>
      </Flex>

      <InfoModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        title="Confirmar Pedido de Materiais"
        onConfirm={executarSalvar}
        isLoading={loadingForm}
        confirmText="Sim, Criar Pedido"
        cancelText="Voltar"
      >
        <Text>
          Tem certeza que deseja criar este pedido com <strong>{itens.length} {itens.length === 1 ? 'item' : 'itens'}</strong>?
        </Text>
        {internacaoSelecionada && (
          <Text fontSize="xs" color="fg.muted" mt={2}>
            Paciente vinculado: <strong>{internacaoSelecionada.paciente?.nome}</strong>
          </Text>
        )}
        <Text fontSize="xs" color={{ base: 'blue.600', _dark: 'blue.400' }} mt={2} fontWeight="semibold">
          Este pedido precisará ser atendido pelo almoxarifado de origem para atualizar os saldos.
        </Text>
      </InfoModal>

      <InfoModal
        isOpen={isCloseConfirmModalOpen}
        onClose={() => setIsCloseConfirmModalOpen(false)}
        title="Sair sem Salvar?"
        confirmText="Sim, Sair e Descartar"
        cancelText="Continuar Editando"
        confirmButtonColor="red"
        onConfirm={() => {
          setIsCloseConfirmModalOpen(false);
          onClose();
        }}
      >
        <Stack gap={3}>
          <Text color="fg.secondary">
            Você possui <strong>{itens.length} item(ns)</strong> na lista do pedido.
          </Text>
          <Text fontSize="sm" fontWeight="medium" color="fg.muted">
            Se você sair agora, todos os dados preenchidos serão perdidos. Tem certeza que deseja fechar o formulário?
          </Text>
        </Stack>
      </InfoModal>

      <EspelhoPedidoEstoqueModal
        isOpen={isEspelhoOpen}
        onClose={() => {
          setIsEspelhoOpen(false);
          if (inline) {
            resetarFormulario();
          } else {
            onClose();
          }
        }}
        pedido={pedidoCriado}
      />

      <AlmoxarifadoFormModal
        isOpen={isEstoqueModalOpen}
        onClose={() => setIsEstoqueModalOpen(false)}
        onSuccess={() => {}}
        simpleMode
        zIndex={110}
        onCreated={(id) => {
          estoqueService.lists(0, 100, undefined, true).then((res) => {
            setEstoques(res.dados || []);
            setEstoqueOrigemId(String(id));
          });
        }}
      />

      <SetorFormModal
        isOpen={isSetorModalOpen}
        onClose={() => setIsSetorModalOpen(false)}
        onSuccess={() => {}}
        simpleMode
        zIndex={110}
        onCreated={(id) => {
          setorService.lists(0, 100, undefined, true).then((res) => {
            setSetores(res.dados || []);
            setSetorId(String(id));
          });
        }}
      />
    </Flex>
  );
}
