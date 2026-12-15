'use client';

import { useState, useEffect } from 'react';
import {
    Box,
    Button,
    Flex,
    Heading,
    HStack,
    IconButton,
    Input,
    Spinner,
    Stack,
    Table,
    Text,
    Textarea,
    VStack,
    chakra,
} from '@chakra-ui/react';
import { Icon } from '@iconify/react';
import toast from 'react-hot-toast';
import { modeloPrescricaoService } from '@/services/modeloPrescricaoService';
import { ModeloPrescricaoListItem } from '@/types/internacao/modeloPrescricao';
import { PrescricaoItemFormModal } from '@/components/prescricao/PrescricaoItemFormModal';
import { dietaService } from '@/services/dietaService';
import { produtoService } from '@/services/produtoService';
import { procedimentoService } from '@/services/procedimentoService';
import { exameService } from '@/services/exameService';
import { inaladorService } from '@/services/inaladorService';
import { especialidadeService } from '@/services/especialidadeService';
import { monitorizacaoService } from '@/services/monitorizacaoService';
import { hemocomponenteService } from '@/services/hemocomponenteService';
import { Pagination } from '@/components/Pagination';

interface ModeloPrescricaoFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    modeloParaEditar?: ModeloPrescricaoListItem | null;
}

type TabType = 'MEDICACAO' | 'DIETA' | 'SORO' | 'PROCEDIMENTO' | 'EXAME' | 'MONITORIZACAO' | 'INALACAO' | 'INTER_CONSULTA' | 'HEMOTERAPIA';

interface ItemFonte {
    id: number;
    nome: string;
    tipo: TabType;
    dosagens?: any[];
    vias_administracao?: any[];
    is_antimicrobiano?: boolean;
    is_psicotropico?: boolean;
}

export function ModeloPrescricaoFormModal({ isOpen, onClose, onSuccess, modeloParaEditar }: ModeloPrescricaoFormModalProps) {
    const [nome, setNome] = useState('');
    const [orientacoesGerais, setOrientacoesGerais] = useState('');
    const [itens, setItens] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    // Estados para busca de itens
    const [activeTab, setActiveTab] = useState<TabType>('MEDICACAO');
    const [itensFonte, setItensFonte] = useState<ItemFonte[]>([]);
    const [loadingFonte, setLoadingFonte] = useState(false);
    const [buscaFonte, setBuscaFonte] = useState('');
    const [pagina, setPagina] = useState(1);
    const [totalPaginas, setTotalPaginas] = useState(1);
    const [totalRegistros, setTotalRegistros] = useState(0);
    const limit = 15;

    // Estados do Modal de Detalhes
    const [isItemFormOpen, setIsItemFormOpen] = useState(false);
    const [selectedItemFonte, setSelectedItemFonte] = useState<ItemFonte | null>(null);
    const [editingIndex, setEditingIndex] = useState<number | null>(null);

    useEffect(() => {
        if (isOpen) {
            if (modeloParaEditar) {
                carregarModeloParaEdicao();
            } else {
                resetForm();
            }
        }
    }, [isOpen, modeloParaEditar]);

    useEffect(() => {
        setPagina(1);
    }, [activeTab, buscaFonte]);

    useEffect(() => {
        if (isOpen) {
            carregarFonte();
        }
    }, [isOpen, activeTab, buscaFonte, pagina]);

    async function carregarModeloParaEdicao() {
        if (!modeloParaEditar) return;
        try {
            setLoading(true);
            const modelo = await modeloPrescricaoService.buscarPorId(modeloParaEditar.id);
            setNome(modelo.nome);
            setOrientacoesGerais(modelo.orientacoes_gerais || '');
            setItens(modelo.itens.map(it => ({
                ...it,
                fonte_id: it.produto_id || it.exame_id || it.procedimento_id || it.monitorizacao_id || it.inalador_id || it.especialidade_id || it.hemocomponente_id
            })));
        } catch (error) {
            console.error('Erro ao carregar modelo:', error);
            toast.error('Erro ao carregar modelo para edição.');
        } finally {
            setLoading(false);
        }
    }

    function resetForm() {
        setNome('');
        setOrientacoesGerais('');
        setItens([]);
    }

    async function carregarFonte() {
        try {
            setLoadingFonte(true);
            let res: any;
            const skip = (pagina - 1) * limit;

            switch (activeTab) {
                case 'MEDICACAO':
                    res = await produtoService.lists(skip, limit, buscaFonte, undefined, undefined, true, true);
                    setItensFonte(res.dados.filter((i: any) => i.status_cadastro !== 'PENDENTE' && i.gerenciado_por !== 'NUTRICAO').map((i: any) => ({
                        id: i.id,
                        nome: i.nome,
                        tipo: 'MEDICACAO',
                        dosagens: i.dosagens,
                        vias_administracao: i.vias_administracao,
                        is_antimicrobiano: i.is_antimicrobiano,
                        is_psicotropico: i.is_psicotropico
                    })));
                    break;
                case 'DIETA':
                    res = await dietaService.listarTipos(skip, limit, buscaFonte);
                    setItensFonte(res.dados.map((tipo: { id: number; nome: string }) => ({ ...tipo, tipo: 'DIETA' })));
                    break;
                case 'SORO':
                    res = await produtoService.lists(skip, limit, buscaFonte, undefined, undefined, true, true);
                    setItensFonte(res.dados.filter((i: any) => i.status_cadastro !== 'PENDENTE' && i.gerenciado_por !== 'NUTRICAO').map((i: any) => ({
                        id: i.id,
                        nome: i.nome,
                        tipo: 'SORO',
                        dosagens: i.dosagens,
                        vias_administracao: i.vias_administracao,
                        is_antimicrobiano: i.is_antimicrobiano,
                        is_psicotropico: i.is_psicotropico
                    })));
                    break;
                case 'PROCEDIMENTO':
                    res = await procedimentoService.listar(skip, limit, buscaFonte, undefined, true);
                    setItensFonte(res.dados.map((i: any) => ({ id: i.id, nome: i.nome, tipo: 'PROCEDIMENTO' })));
                    break;
                case 'EXAME':
                    res = await exameService.listar(skip, limit, buscaFonte, true);
                    setItensFonte(res.dados.map((i: any) => ({ id: i.id, nome: i.nome, tipo: 'EXAME' })));
                    break;
                case 'MONITORIZACAO':
                    res = await monitorizacaoService.listar(skip, limit, buscaFonte, true);
                    setItensFonte(res.dados.map((i: any) => ({ id: i.id, nome: i.nome, tipo: 'MONITORIZACAO' })));
                    break;
                case 'INALACAO':
                    res = await inaladorService.listar(skip, limit, buscaFonte, true);
                    setItensFonte(res.dados.map((i: any) => ({ id: i.id, nome: i.nome, tipo: 'INALACAO' })));
                    break;
                case 'INTER_CONSULTA':
                    res = await especialidadeService.listar(skip, limit, buscaFonte, true);
                    setItensFonte(res.dados.map((i: any) => ({ id: i.id, nome: i.nome, tipo: 'INTER_CONSULTA' })));
                    break;
                case 'HEMOTERAPIA':
                    res = await hemocomponenteService.listar(skip, limit, { descricao: buscaFonte, ativo: true });
                    setItensFonte(res.dados.map((i: any) => ({ id: i.id, nome: i.descricao, tipo: 'HEMOTERAPIA' })));
                    break;
            }
            if (res) {
                setTotalPaginas(res.total_paginas || 1);
                setTotalRegistros(res.total || 0);
            }
        } catch (error) {
            console.error('Erro ao carregar fonte:', error);
        } finally {
            setLoadingFonte(false);
        }
    }

    const handleAbrirDetalhes = (item: ItemFonte) => {
        setSelectedItemFonte(item);
        setEditingIndex(null);
        setIsItemFormOpen(true);
    };

    const handleEditarItem = (index: number) => {
        const item = itens[index];
        if (item.item_tipo === 'DIETA_ENTERAL' || (item.item_tipo === 'DIETA' && !item.detalhes_json?.tipo_dieta_id)) {
            toast.error('Substitua este item antigo por um tipo de dieta do catálogo.');
            return;
        }
        setEditingIndex(index);
        setSelectedItemFonte({
            id: item.detalhes_json?.tipo_dieta_id || item.fonte_id || item.produto_id || item.exame_id || item.procedimento_id || item.monitorizacao_id || item.inalador_id || item.especialidade_id || item.hemocomponente_id || 0,
            nome: item.item_nome,
            tipo: item.item_tipo,
            dosagens: item.dosagens_originais || [],
            vias_administracao: item.vias_administracao || [],
            is_antimicrobiano: item.detalhes_json?.is_antimicrobiano,
            is_psicotropico: item.detalhes_json?.is_psicotropico
        });
        setIsItemFormOpen(true);
    };

    const handleConfirmarDetalhes = (detalhes: any) => {
        const itemAnterior = editingIndex !== null ? itens[editingIndex] : {};

        const itemComVinculos: any = {
            ...itemAnterior,
            ...detalhes,
            item_nome: selectedItemFonte?.nome || detalhes.item_nome || detalhes.medicamento_nome || itemAnterior.item_nome,
            item_tipo: selectedItemFonte?.tipo || detalhes.item_tipo || detalhes.itemTipo || itemAnterior.item_tipo,
            detalhes_json: selectedItemFonte?.tipo === 'DIETA' ? detalhes.detalhes_json : {
                ...(detalhes.detalhes_json || detalhes),
                is_antimicrobiano: selectedItemFonte?.is_antimicrobiano || detalhes.is_antimicrobiano || itemAnterior.is_antimicrobiano,
                is_psicotropico: selectedItemFonte?.is_psicotropico || detalhes.is_psicotropico || itemAnterior.is_psicotropico
            },
            dosagens_originais: selectedItemFonte?.dosagens || itemAnterior.dosagens_originais,
            vias_administracao: selectedItemFonte?.vias_administracao || itemAnterior.vias_administracao,
            fonte_id: selectedItemFonte?.id || itemAnterior.fonte_id
        };

        if (selectedItemFonte && selectedItemFonte.id > 0) {
            const id = selectedItemFonte.id;
            switch (selectedItemFonte.tipo) {
                case 'MEDICACAO':
                case 'SORO':
                    itemComVinculos.produto_id = id;
                    break;
                case 'EXAME':
                    itemComVinculos.exame_id = id;
                    break;
                case 'PROCEDIMENTO':
                    itemComVinculos.procedimento_id = id;
                    break;
                case 'MONITORIZACAO':
                    itemComVinculos.monitorizacao_id = id;
                    break;
                case 'INALACAO':
                    itemComVinculos.inalador_id = id;
                    break;
                case 'INTER_CONSULTA':
                    itemComVinculos.especialidade_id = id;
                    break;
                case 'HEMOTERAPIA':
                    itemComVinculos.hemocomponente_id = id;
                    break;
            }
        }

        if (editingIndex !== null) {
            const novosItens = [...itens];
            novosItens[editingIndex] = itemComVinculos;
            setItens(novosItens);
            setEditingIndex(null);
        } else {
            setItens([...itens, itemComVinculos]);
        }
        setIsItemFormOpen(false);
        setSelectedItemFonte(null);
    };

    const handleRemoverItem = (index: number) => {
        setItens(itens.filter((_, i) => i !== index));
    };

    const handleSalvar = async () => {
        if (!nome.trim()) {
            toast.error('Informe um nome para o modelo.');
            return;
        }

        if (itens.length === 0) {
            toast.error('Adicione pelo menos um item ao modelo.');
            return;
        }

        try {
            setLoading(true);

            const itensFormatados = itens.map(it => ({
                item_tipo: it.item_tipo,
                produto_id: it.produto_id || null,
                exame_id: it.exame_id || null,
                procedimento_id: it.procedimento_id || null,
                monitorizacao_id: it.monitorizacao_id || null,
                especialidade_id: it.especialidade_id || null,
                inalador_id: it.inalador_id || null,
                hemocomponente_id: it.hemocomponente_id || null,
                item_nome: it.item_nome || '',
                detalhes_json: it.detalhes_json || null,
            }));

            const dados = {
                nome: nome.trim(),
                orientacoes_gerais: orientacoesGerais || undefined,
                itens: itensFormatados,
            };

            if (modeloParaEditar) {
                await modeloPrescricaoService.atualizarGlobal(modeloParaEditar.id, dados);
                toast.success('Modelo atualizado com sucesso!');
            } else {
                await modeloPrescricaoService.criarGlobal(dados);
                toast.success('Modelo criado com sucesso!');
            }

            onSuccess();
            onClose();
        } catch (error) {
            console.error('Erro ao salvar modelo:', error);
            toast.error('Erro ao salvar modelo de prescrição.');
        } finally {
            setLoading(false);
        }
    };

    const getDetalhes = (item: any) => {
        if (!item.detalhes_json) return {};
        if (typeof item.detalhes_json === 'string') {
            try {
                return JSON.parse(item.detalhes_json);
            } catch (e) {
                return {};
            }
        }
        return item.detalhes_json;
    };

    const formatItemInfo = (it: any) => {
        const d = getDetalhes(it);

        let dose = d.dose || (d.dose_quantidade ? `${d.dose_quantidade} ${d.dose_unidade || ''}`.trim() : '');
        if (!dose && d.quantidade) dose = `${d.quantidade} UN ${d.volume ? `(${d.volume}mL)` : ''}`.trim();
        if (!dose && d.quantidade_exame) dose = `QTDE: ${d.quantidade_exame}`;
        if (dose === 'N/A') dose = '';

        let via = d.via || d.via_original || '';
        if (via === 'N/A') via = '';

        let freq = d.frequencia || d.frequencia_original || '';
        if (freq === 'N/A' || freq === 'ACM') freq = '';

        let obs = d.orientacao || d.orientacao_original || '';

        return { dose, via, freq, obs };
    };

    if (!isOpen) return null;

    const swissBorder = 'border.subtle';
    const swissBorderStrong = 'border.strong';
    const swissSurface = 'bg.surface';
    const swissSubtle = 'bg.subtle';
    const swissFgPrimary = 'fg.primary';
    const swissFgSecondary = 'fg.secondary';
    const swissFgMuted = 'fg.muted';
    const swissAccent = { base: 'brand.600', _dark: 'brand.400' };
    const swissInk = { base: 'brand.600', _dark: 'brand.500' };
    const swissInkHover = { base: 'brand.700', _dark: 'brand.400' };

    const tabs: { id: TabType; code: string; label: string }[] = [
        { id: 'MEDICACAO', code: '01', label: 'MEDICAÇÃO' },
        { id: 'DIETA', code: '02', label: 'DIETA' },
        { id: 'SORO', code: '03', label: 'SORO' },
        { id: 'PROCEDIMENTO', code: '04', label: 'PROCEDIMENTO' },
        { id: 'EXAME', code: '05', label: 'EXAME' },
        { id: 'MONITORIZACAO', code: '06', label: 'MONITORIZAÇÃO' },
        { id: 'INALACAO', code: '07', label: 'INALAÇÃO' },
        { id: 'INTER_CONSULTA', code: '08', label: 'INTER-CONSULTA' },
        { id: 'HEMOTERAPIA', code: '09', label: 'HEMOTERAPIA' },
    ];

    const inputStyles = {
        w: 'full',
        h: '38px',
        px: 3,
        fontSize: 'sm',
        rounded: 'sm',
        borderWidth: '1px',
        borderColor: swissBorder,
        bg: swissSurface,
        color: swissFgPrimary,
        _placeholder: { color: swissFgMuted },
        _focus: { borderColor: swissBorderStrong, boxShadow: 'none' },
    } as const;

    return (
        <>
            <Flex
                position="fixed"
                inset={0}
                zIndex={60}
                align="center"
                justify="center"
                bg="blackAlpha.600"
                backdropFilter="blur(2px)"
                p={{ base: 2, sm: 4 }}
            >
                <Flex
                    bg={swissSurface}
                    borderWidth="1px"
                    borderColor={swissBorder}
                    borderTopWidth="2.5px"
                    borderTopColor={swissAccent}
                    rounded="md"
                    shadow="xl"
                    w="full"
                    maxW="95vw"
                    h="95vh"
                    direction="column"
                    overflow="hidden"
                    style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
                >
                    {/* Cabeçalho Editorial */}
                    <Flex
                        px={6}
                        py={4}
                        borderBottomWidth="1px"
                        borderColor={swissBorder}
                        justify="space-between"
                        align="center"
                        gap={6}
                        flexShrink={0}
                    >
                        <Box minW={0}>
                            <Text
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                letterSpacing="0.18em"
                                textTransform="uppercase"
                                color={swissAccent}
                                mb={1}
                            >
                                PRESCRIÇÃO CLÍNICA • MEDDOCS
                            </Text>
                            <Heading
                                as="h2"
                                fontSize="xl"
                                fontWeight="700"
                                letterSpacing="-0.025em"
                                lineHeight="1.15"
                                color={swissFgPrimary}
                                style={{ fontFamily: 'var(--font-libre-bodoni), Georgia, serif' }}
                            >
                                {modeloParaEditar ? 'Editar Modelo de Prescrição' : 'Novo Modelo de Prescrição'}
                            </Heading>
                            <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                                Monte o template combinando itens do catálogo assistencial
                            </Text>
                        </Box>

                        <Box display={{ base: 'none', md: 'block' }} flex={1} maxW="md">
                            <chakra.label
                                display="block"
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                letterSpacing="0.1em"
                                textTransform="uppercase"
                                color={swissFgMuted}
                                mb={1.5}
                            >
                                Nome do Modelo <Box as="span" color={swissAccent}>*</Box>
                            </chakra.label>
                            <Input
                                type="text"
                                value={nome}
                                onChange={(e) => setNome(e.target.value)}
                                placeholder="Ex: Prescrição Padrão Pós-Operatório"
                                maxLength={150}
                                {...inputStyles}
                            />
                        </Box>

                        <IconButton
                            type="button"
                            aria-label="Fechar"
                            variant="ghost"
                            size="xs"
                            h="30px"
                            w="30px"
                            onClick={onClose}
                            color={swissFgMuted}
                            rounded="sm"
                            flexShrink={0}
                            cursor="pointer"
                            _hover={{ bg: swissSubtle, color: swissFgPrimary }}
                        >
                            <Icon icon="lucide:x" width={16} height={16} />
                        </IconButton>
                    </Flex>

                    {/* Nome (mobile) */}
                    <Box
                        display={{ base: 'block', md: 'none' }}
                        px={4}
                        py={3}
                        borderBottomWidth="1px"
                        borderColor={swissBorder}
                        bg={swissSurface}
                        flexShrink={0}
                    >
                        <chakra.label
                            display="block"
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.1em"
                            textTransform="uppercase"
                            color={swissFgMuted}
                            mb={1.5}
                        >
                            Nome do Modelo <Box as="span" color={swissAccent}>*</Box>
                        </chakra.label>
                        <Input
                            type="text"
                            value={nome}
                            onChange={(e) => setNome(e.target.value)}
                            placeholder="Ex: Prescrição Padrão Pós-Operatório"
                            maxLength={150}
                            {...inputStyles}
                        />
                    </Box>

                    {/* Abas Editoriais */}
                    <Box
                        bg={swissSubtle}
                        borderBottomWidth="1px"
                        borderColor={swissBorder}
                        overflowX="auto"
                        flexShrink={0}
                    >
                        <HStack px={6} gap={5} minW="max-content">
                            {tabs.map((tab) => {
                                const isActive = activeTab === tab.id;
                                return (
                                    <chakra.button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setActiveTab(tab.id)}
                                        py={2.5}
                                        fontSize="11px"
                                        fontFamily="mono"
                                        fontWeight="700"
                                        letterSpacing="0.08em"
                                        whiteSpace="nowrap"
                                        color={isActive ? swissAccent : swissFgMuted}
                                        borderBottomWidth="2px"
                                        borderColor={isActive ? swissAccent : 'transparent'}
                                        mb="-1px"
                                        bg="transparent"
                                        cursor="pointer"
                                        transition="color 0.15s ease"
                                        _hover={{ color: isActive ? swissAccent : swissFgPrimary }}
                                    >
                                        {tab.code} / {tab.label}
                                    </chakra.button>
                                );
                            })}
                        </HStack>
                    </Box>

                    {/* Content */}
                    <Flex
                        flex={1}
                        minH={0}
                        overflow="hidden"
                        bg={swissSubtle}
                    >
                        {/* Left Panel - Source Items */}
                        <Flex
                            w="350px"
                            direction="column"
                            borderRightWidth="1px"
                            borderColor={swissBorder}
                            bg={swissSurface}
                            flexShrink={0}
                        >
                            <Box p={3.5} borderBottomWidth="1px" borderColor={swissBorder}>
                                <Box position="relative">
                                    <Box
                                        position="absolute"
                                        left={3}
                                        top="50%"
                                        transform="translateY(-50%)"
                                        pointerEvents="none"
                                        color={swissFgMuted}
                                        zIndex={1}
                                        display="inline-flex"
                                    >
                                        <Icon icon="lucide:search" width={15} height={15} />
                                    </Box>
                                    <Input
                                        type="text"
                                        value={buscaFonte}
                                        onChange={(e) => setBuscaFonte(e.target.value)}
                                        placeholder={`Buscar ${activeTab.toLowerCase()}...`}
                                        w="full"
                                        h="36px"
                                        pl={9}
                                        pr={3}
                                        fontSize="xs"
                                        rounded="sm"
                                        borderColor={swissBorder}
                                        bg={swissSubtle}
                                        color={swissFgPrimary}
                                        _placeholder={{ color: swissFgMuted }}
                                        _focus={{ bg: swissSurface, borderColor: swissBorderStrong, boxShadow: 'none' }}
                                    />
                                </Box>
                            </Box>

                            <Box flex={1} minH={0} overflowY="auto" p={2}>
                                {loadingFonte ? (
                                    <VStack align="center" justify="center" h="full" gap={2} color={swissFgMuted}>
                                        <Spinner size="sm" color={swissAccent} />
                                        <Text fontSize="11px" fontFamily="mono" textTransform="uppercase" letterSpacing="0.08em">
                                            Carregando...
                                        </Text>
                                    </VStack>
                                ) : itensFonte.length === 0 ? (
                                    <VStack align="center" justify="center" h="full" color={swissFgMuted} textAlign="center" p={4} gap={2}>
                                        <Flex
                                            w={10}
                                            h={10}
                                            rounded="sm"
                                            bg={swissSubtle}
                                            borderWidth="1px"
                                            borderColor={swissBorder}
                                            align="center"
                                            justify="center"
                                        >
                                            <Icon icon="lucide:search" width={18} height={18} />
                                        </Flex>
                                        <Text fontSize="xs" fontWeight="600" color={swissFgSecondary}>
                                            Nenhum item encontrado
                                        </Text>
                                    </VStack>
                                ) : (
                                    <Stack gap={1}>
                                        {itensFonte.map((item, idx) => (
                                            <chakra.button
                                                key={`${item.id}-${idx}`}
                                                type="button"
                                                onClick={() => handleAbrirDetalhes(item)}
                                                w="full"
                                                textAlign="left"
                                                px={3}
                                                py={2.5}
                                                rounded="sm"
                                                bg="transparent"
                                                borderWidth="1px"
                                                borderColor="transparent"
                                                transition="all 0.15s"
                                                cursor="pointer"
                                                _hover={{
                                                    bg: { base: 'brand.50', _dark: 'brand.900/35' },
                                                    borderColor: { base: 'brand.200', _dark: 'brand.800' },
                                                }}
                                            >
                                                <Flex align="center" justify="space-between" gap={2}>
                                                    <Text fontSize="xs" fontWeight="600" color={swissFgPrimary} truncate>
                                                        {item.nome}
                                                    </Text>
                                                    <Box color={swissAccent} flexShrink={0} display="inline-flex">
                                                        <Icon icon="lucide:plus" width={15} height={15} />
                                                    </Box>
                                                </Flex>
                                            </chakra.button>
                                        ))}
                                    </Stack>
                                )}
                            </Box>

                            <Box
                                px={3.5}
                                py={2.5}
                                borderTopWidth="1px"
                                borderColor={swissBorder}
                                bg={swissSubtle}
                                flexShrink={0}
                            >
                                <Pagination
                                    paginaAtual={pagina}
                                    totalPaginas={totalPaginas}
                                    totalRegistros={totalRegistros}
                                    onPageChange={setPagina}
                                />
                            </Box>
                        </Flex>

                        {/* Right Panel - Added Items */}
                        <Flex flex={1} direction="column" overflow="hidden" minW={0}>
                            <Box flex={1} minH={0} overflow="auto" p={4}>
                                <Box
                                    bg={swissSurface}
                                    rounded="sm"
                                    borderWidth="1px"
                                    borderColor={swissBorder}
                                    overflow="hidden"
                                    minW="800px"
                                >
                                    <Table.Root size="sm">
                                        <Table.Header>
                                            <Table.Row
                                                bg={swissSubtle}
                                                borderBottomWidth="1px"
                                                borderColor={swissBorder}
                                            >
                                                <Table.ColumnHeader
                                                    px={4}
                                                    py={2.5}
                                                    fontSize="10px"
                                                    fontFamily="mono"
                                                    fontWeight="700"
                                                    letterSpacing="0.1em"
                                                    textTransform="uppercase"
                                                    color={swissFgMuted}
                                                    textAlign="center"
                                                    w={10}
                                                >
                                                    #
                                                </Table.ColumnHeader>
                                                <Table.ColumnHeader
                                                    px={4}
                                                    py={2.5}
                                                    fontSize="10px"
                                                    fontFamily="mono"
                                                    fontWeight="700"
                                                    letterSpacing="0.1em"
                                                    textTransform="uppercase"
                                                    color={swissFgMuted}
                                                >
                                                    Descrição
                                                </Table.ColumnHeader>
                                                <Table.ColumnHeader
                                                    px={4}
                                                    py={2.5}
                                                    fontSize="10px"
                                                    fontFamily="mono"
                                                    fontWeight="700"
                                                    letterSpacing="0.1em"
                                                    textTransform="uppercase"
                                                    color={swissFgMuted}
                                                    w={32}
                                                >
                                                    Dosagem
                                                </Table.ColumnHeader>
                                                <Table.ColumnHeader
                                                    px={4}
                                                    py={2.5}
                                                    fontSize="10px"
                                                    fontFamily="mono"
                                                    fontWeight="700"
                                                    letterSpacing="0.1em"
                                                    textTransform="uppercase"
                                                    color={swissFgMuted}
                                                    w={32}
                                                >
                                                    Frequência
                                                </Table.ColumnHeader>
                                                <Table.ColumnHeader
                                                    px={4}
                                                    py={2.5}
                                                    fontSize="10px"
                                                    fontFamily="mono"
                                                    fontWeight="700"
                                                    letterSpacing="0.1em"
                                                    textTransform="uppercase"
                                                    color={swissFgMuted}
                                                >
                                                    Observações
                                                </Table.ColumnHeader>
                                                <Table.ColumnHeader
                                                    px={4}
                                                    py={2.5}
                                                    fontSize="10px"
                                                    fontFamily="mono"
                                                    fontWeight="700"
                                                    letterSpacing="0.1em"
                                                    textTransform="uppercase"
                                                    color={swissFgMuted}
                                                    textAlign="center"
                                                    w={16}
                                                >
                                                    Ação
                                                </Table.ColumnHeader>
                                            </Table.Row>
                                        </Table.Header>
                                        <Table.Body>
                                            {itens.length === 0 ? (
                                                <Table.Row>
                                                    <Table.Cell colSpan={6} px={4} py={16} textAlign="center">
                                                        <VStack align="center" justify="center" color={swissFgMuted} gap={1.5}>
                                                            <Flex
                                                                w={11}
                                                                h={11}
                                                                rounded="sm"
                                                                bg={swissSubtle}
                                                                borderWidth="1px"
                                                                borderColor={swissBorder}
                                                                align="center"
                                                                justify="center"
                                                                mb={1}
                                                            >
                                                                <Icon icon="lucide:file-text" width={20} height={20} />
                                                            </Flex>
                                                            <Text fontSize="sm" fontWeight="600" color={swissFgPrimary}>
                                                                O modelo está vazio
                                                            </Text>
                                                            <Text fontSize="xs" color={swissFgMuted}>
                                                                Selecione itens na lista à esquerda para adicionar
                                                            </Text>
                                                        </VStack>
                                                    </Table.Cell>
                                                </Table.Row>
                                            ) : (
                                                itens.map((item, index) => {
                                                    const { dose, via, freq, obs } = formatItemInfo(item);
                                                    return (
                                                        <Table.Row
                                                            key={index}
                                                            onClick={() => handleEditarItem(index)}
                                                            borderBottomWidth="1px"
                                                            borderColor={swissBorder}
                                                            cursor="pointer"
                                                            transition="background 0.15s"
                                                            _hover={{ bg: swissSubtle }}
                                                        >
                                                            <Table.Cell
                                                                px={4}
                                                                py={2.5}
                                                                textAlign="center"
                                                                fontSize="xs"
                                                                fontFamily="mono"
                                                                fontVariantNumeric="tabular-nums"
                                                                fontWeight="600"
                                                                color={swissFgMuted}
                                                            >
                                                                {String(index + 1).padStart(2, '0')}
                                                            </Table.Cell>
                                                            <Table.Cell px={4} py={2.5}>
                                                                <Text fontSize="xs" fontWeight="600" color={swissFgPrimary} textTransform="uppercase">
                                                                    {item.item_nome}
                                                                </Text>
                                                            </Table.Cell>
                                                            <Table.Cell px={4} py={2.5}>
                                                                <Text fontSize="xs" fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgSecondary} textTransform="uppercase">
                                                                    {dose}
                                                                </Text>
                                                            </Table.Cell>
                                                            <Table.Cell px={4} py={2.5}>
                                                                <Text fontSize="xs" fontWeight="500" color={swissFgSecondary} textTransform="uppercase">
                                                                    {freq} {via && dose ? `- ${via}` : via}
                                                                </Text>
                                                            </Table.Cell>
                                                            <Table.Cell px={4} py={2.5}>
                                                                <Text fontSize="xs" color={swissFgSecondary} textTransform="uppercase" lineClamp={1}>
                                                                    {obs}
                                                                </Text>
                                                            </Table.Cell>
                                                            <Table.Cell px={4} py={2.5} textAlign="center" onClick={(e) => e.stopPropagation()}>
                                                                <IconButton
                                                                    type="button"
                                                                    aria-label="Remover item"
                                                                    title="Remover item"
                                                                    variant="ghost"
                                                                    size="xs"
                                                                    h="28px"
                                                                    w="28px"
                                                                    onClick={() => handleRemoverItem(index)}
                                                                    color={swissFgMuted}
                                                                    rounded="sm"
                                                                    cursor="pointer"
                                                                    _hover={{
                                                                        color: { base: 'rose.600', _dark: 'rose.400' },
                                                                        bg: { base: 'rose.50', _dark: 'rgba(244, 63, 94, 0.14)' },
                                                                    }}
                                                                >
                                                                    <Icon icon="lucide:trash-2" width={15} height={15} />
                                                                </IconButton>
                                                            </Table.Cell>
                                                        </Table.Row>
                                                    );
                                                })
                                            )}
                                        </Table.Body>
                                    </Table.Root>
                                </Box>
                            </Box>

                            {/* Rodapé Editorial */}
                            <Box
                                px={6}
                                py={3.5}
                                bg={swissSubtle}
                                borderTopWidth="1px"
                                borderColor={swissBorder}
                                flexShrink={0}
                            >
                                <Flex direction={{ base: 'column', sm: 'row' }} gap={4} align={{ sm: 'flex-end' }}>
                                    <Box flex={1}>
                                        <chakra.label
                                            display="block"
                                            fontSize="10px"
                                            fontFamily="mono"
                                            fontWeight="700"
                                            letterSpacing="0.1em"
                                            textTransform="uppercase"
                                            color={swissFgMuted}
                                            mb={1.5}
                                        >
                                            Observações Gerais do Modelo
                                        </chakra.label>
                                        <Textarea
                                            rows={2}
                                            value={orientacoesGerais}
                                            onChange={(e) => setOrientacoesGerais(e.target.value)}
                                            w="full"
                                            px={3}
                                            py={2}
                                            fontSize="sm"
                                            rounded="sm"
                                            borderColor={swissBorder}
                                            bg={swissSurface}
                                            color={swissFgPrimary}
                                            resize="none"
                                            _placeholder={{ color: swissFgMuted }}
                                            _focus={{ borderColor: swissBorderStrong, boxShadow: 'none' }}
                                            placeholder="Orientações padrão para este modelo..."
                                        />
                                    </Box>
                                    <HStack justify="flex-end" gap={2} flexShrink={0}>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={onClose}
                                            h="36px"
                                            px={4}
                                            rounded="sm"
                                            bg={swissSurface}
                                            borderColor={swissBorder}
                                            color={swissFgSecondary}
                                            fontWeight="600"
                                            fontSize="xs"
                                            cursor="pointer"
                                            _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                                        >
                                            Cancelar
                                        </Button>
                                        <Button
                                            type="button"
                                            onClick={handleSalvar}
                                            disabled={loading || !nome.trim() || itens.length === 0}
                                            h="36px"
                                            px={5}
                                            bg={swissInk}
                                            _hover={{ bg: swissInkHover }}
                                            _disabled={{ opacity: 0.5, cursor: 'not-allowed' }}
                                            color="white"
                                            fontWeight="600"
                                            letterSpacing="0.02em"
                                            fontSize="xs"
                                            rounded="sm"
                                            gap={1.5}
                                            cursor="pointer"
                                        >
                                            {loading ? (
                                                <Spinner size="xs" color="white" />
                                            ) : (
                                                <Icon icon="lucide:check" width={14} height={14} />
                                            )}
                                            {modeloParaEditar ? 'Atualizar modelo' : 'Criar modelo'}
                                        </Button>
                                    </HStack>
                                </Flex>
                            </Box>
                        </Flex>
                    </Flex>
                </Flex>
            </Flex>

            {isItemFormOpen && selectedItemFonte && (
                <PrescricaoItemFormModal
                    isOpen={isItemFormOpen}
                    onClose={() => {
                        setIsItemFormOpen(false);
                        setEditingIndex(null);
                        setSelectedItemFonte(null);
                    }}
                    onConfirm={handleConfirmarDetalhes}
                    itemNome={selectedItemFonte.nome}
                    itemTipo={selectedItemFonte.tipo}
                    tipoDietaId={selectedItemFonte.tipo === 'DIETA' ? selectedItemFonte.id : undefined}
                    dosagens={selectedItemFonte.dosagens}
                    viasAdministracao={selectedItemFonte.vias_administracao}
                    is_antimicrobiano={selectedItemFonte.is_antimicrobiano}
                    is_psicotropico={selectedItemFonte.is_psicotropico}
                    initialData={editingIndex !== null ? itens[editingIndex] : null}
                />
            )}
        </>
    );
}
