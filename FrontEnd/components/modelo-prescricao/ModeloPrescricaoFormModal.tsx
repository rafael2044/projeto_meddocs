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

    const tabs = [
        { id: 'MEDICACAO', label: 'Medicação', icon: <Icon icon="healthicons:medicines" width={16} height={16} /> },
        { id: 'DIETA', label: 'Dieta', icon: <Icon icon="lucide:utensils" width={16} height={16} /> },
        { id: 'SORO', label: 'Soro', icon: <Icon icon="mdi:iv-bag" width={16} height={16} /> },
        { id: 'PROCEDIMENTO', label: 'Procedimento', icon: <Icon icon="lucide:activity" width={16} height={16} /> },
        { id: 'EXAME', label: 'Exame', icon: <Icon icon="lucide:flask-conical" width={16} height={16} /> },
        { id: 'MONITORIZACAO', label: 'Monitorização', icon: <Icon icon="lucide:heart-pulse" width={16} height={16} /> },
        { id: 'INALACAO', label: 'Inalação', icon: <Icon icon="fa6-solid:mask-ventilator" width={16} height={16} /> },
        { id: 'INTER_CONSULTA', label: 'Inter-Consulta', icon: <Icon icon="streamline:online-medical-service-monitor-remix" width={16} height={16} /> },
        { id: 'HEMOTERAPIA', label: 'Hemoterapia', icon: <Icon icon="healthicons:blood-bag" width={16} height={16} /> },
    ];

    const inputStyles = {
        w: 'full',
        pl: 10,
        pr: 3.5,
        py: 2.5,
        fontSize: 'sm',
        rounded: 'xl',
        borderWidth: '1px',
        borderColor: 'border.subtle',
        bg: 'bg.surface',
        color: 'fg.primary',
        _focus: { borderColor: 'brand.500' },
    } as const;

    return (
        <>
            <Flex
                position="fixed"
                inset={0}
                zIndex={60}
                align="center"
                justify="center"
                bg="rgba(15, 23, 42, 0.6)"
                backdropFilter="blur(4px)"
                p={{ base: 2, sm: 4 }}
            >
                <Flex
                    bg="bg.surface"
                    rounded="2xl"
                    shadow="2xl"
                    w="full"
                    maxW="95vw"
                    h="95vh"
                    direction="column"
                    overflow="hidden"
                    borderWidth="1px"
                    borderColor="border.subtle"
                >
                    {/* Header */}
                    <Flex
                        px={6}
                        py={4}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        bg={{ base: 'slate.50', _dark: 'rgba(2, 6, 23, 0.8)' }}
                        justify="space-between"
                        align="center"
                        gap={4}
                        flexShrink={0}
                    >
                        <HStack gap={3} minW={0}>
                            <Flex
                                w={11}
                                h={11}
                                rounded="xl"
                                bg={{ base: 'brand.100', _dark: 'rgba(30, 58, 138, 0.3)' }}
                                align="center"
                                justify="center"
                                color={{ base: 'brand.600', _dark: 'brand.400' }}
                                flexShrink={0}
                            >
                                <Icon icon="material-symbols-light:prescriptions" width={24} height={24} />
                            </Flex>
                            <Box minW={0}>
                                <Heading as="h2" fontSize="lg" fontWeight="bold" color="fg.primary">
                                    {modeloParaEditar ? 'Editar Modelo' : 'Novo Modelo de Prescrição'}
                                </Heading>
                                <Text fontSize="xs" color="fg.muted">
                                    Monte o template com itens do catálogo
                                </Text>
                            </Box>
                        </HStack>

                        <Box display={{ base: 'none', md: 'block' }} flex={1} maxW="md">
                            <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                                Nome do Modelo <Text as="span" color="rose.500">*</Text>
                            </Text>
                            <Box position="relative">
                                <Box
                                    position="absolute"
                                    left={3.5}
                                    top="50%"
                                    transform="translateY(-50%)"
                                    pointerEvents="none"
                                    color="fg.muted"
                                    zIndex={1}
                                    display="inline-flex"
                                >
                                    <Icon icon="lucide:file-text" width={16} height={16} />
                                </Box>
                                <Input
                                    type="text"
                                    value={nome}
                                    onChange={(e) => setNome(e.target.value)}
                                    placeholder="Ex: Prescrição Padrão Pós-Operatório"
                                    maxLength={150}
                                    {...inputStyles}
                                />
                            </Box>
                        </Box>

                        <IconButton
                            type="button"
                            aria-label="Fechar"
                            variant="ghost"
                            size="sm"
                            onClick={onClose}
                            color="fg.muted"
                            rounded="xl"
                            flexShrink={0}
                            _hover={{
                                color: 'rose.500',
                                bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' },
                            }}
                        >
                            <Icon icon="lucide:x" width={20} height={20} />
                        </IconButton>
                    </Flex>

                    {/* Nome (mobile) */}
                    <Box
                        display={{ base: 'block', md: 'none' }}
                        px={4}
                        py={3}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        flexShrink={0}
                    >
                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                            Nome do Modelo <Text as="span" color="rose.500">*</Text>
                        </Text>
                        <Box position="relative">
                            <Box
                                position="absolute"
                                left={3.5}
                                top="50%"
                                transform="translateY(-50%)"
                                pointerEvents="none"
                                color="fg.muted"
                                zIndex={1}
                                display="inline-flex"
                            >
                                <Icon icon="lucide:file-text" width={16} height={16} />
                            </Box>
                            <Input
                                type="text"
                                value={nome}
                                onChange={(e) => setNome(e.target.value)}
                                placeholder="Ex: Prescrição Padrão Pós-Operatório"
                                maxLength={150}
                                {...inputStyles}
                            />
                        </Box>
                    </Box>

                    {/* Tabs */}
                    <Box
                        bg={{ base: 'rgba(248, 250, 252, 0.7)', _dark: 'rgba(2, 6, 23, 0.5)' }}
                        borderBottomWidth="1px"
                        borderColor="border.subtle"
                        overflowX="auto"
                        flexShrink={0}
                    >
                        <Flex p={2} gap={2} minW="max-content">
                            {tabs.map((tab) => {
                                const isActive = activeTab === tab.id;
                                return (
                                    <chakra.button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setActiveTab(tab.id as TabType)}
                                        display="flex"
                                        alignItems="center"
                                        gap={2}
                                        px={4}
                                        py={2}
                                        rounded="xl"
                                        fontSize="xs"
                                        fontWeight="semibold"
                                        transition="all 0.15s"
                                        cursor="pointer"
                                        bg={isActive ? 'brand.600' : 'bg.surface'}
                                        color={isActive ? 'white' : 'fg.secondary'}
                                        borderWidth={isActive ? '0px' : '1px'}
                                        borderColor="border.subtle"
                                        shadow={isActive ? 'sm' : 'none'}
                                        _hover={
                                            isActive
                                                ? undefined
                                                : { bg: { base: 'slate.100', _dark: 'slate.700' } }
                                        }
                                    >
                                        {tab.icon}
                                        {tab.label}
                                    </chakra.button>
                                );
                            })}
                        </Flex>
                    </Box>

                    {/* Content */}
                    <Flex
                        flex={1}
                        overflow="hidden"
                        bg={{ base: 'rgba(248, 250, 252, 0.5)', _dark: 'rgba(2, 6, 23, 0.4)' }}
                    >
                        {/* Left Panel - Source Items */}
                        <Flex
                            w="350px"
                            direction="column"
                            borderRightWidth="1px"
                            borderColor="border.subtle"
                            bg="bg.surface"
                            flexShrink={0}
                        >
                            <Box p={4} borderBottomWidth="1px" borderColor="border.subtle">
                                <Box position="relative">
                                    <Box
                                        position="absolute"
                                        left={3.5}
                                        top="50%"
                                        transform="translateY(-50%)"
                                        pointerEvents="none"
                                        color="fg.muted"
                                        zIndex={1}
                                        display="inline-flex"
                                    >
                                        <Icon icon="lucide:search" width={16} height={16} />
                                    </Box>
                                    <Input
                                        type="text"
                                        value={buscaFonte}
                                        onChange={(e) => setBuscaFonte(e.target.value)}
                                        placeholder={`Buscar ${activeTab.toLowerCase()}...`}
                                        w="full"
                                        pl={10}
                                        pr={3.5}
                                        py={2}
                                        fontSize="sm"
                                        rounded="xl"
                                        borderColor="border.subtle"
                                        bg={{ base: 'rgba(248, 250, 252, 0.5)', _dark: 'rgba(2, 6, 23, 0.5)' }}
                                        color="fg.primary"
                                        _focus={{ bg: 'bg.surface', borderColor: 'brand.500' }}
                                    />
                                </Box>
                            </Box>

                            <Box flex={1} overflowY="auto" p={2}>
                                {loadingFonte ? (
                                    <VStack align="center" justify="center" h="full" gap={2} color="fg.muted">
                                        <Spinner size="md" color="brand.600" />
                                        <Text fontSize="xs" fontWeight="semibold">Carregando...</Text>
                                    </VStack>
                                ) : itensFonte.length === 0 ? (
                                    <VStack align="center" justify="center" h="full" color="fg.muted" textAlign="center" p={4} gap={2}>
                                        <Flex
                                            w={12}
                                            h={12}
                                            rounded="2xl"
                                            bg="bg.subtle"
                                            align="center"
                                            justify="center"
                                        >
                                            <Icon icon="lucide:search" width={24} height={24} />
                                        </Flex>
                                        <Text fontSize="xs" fontWeight="semibold">Nenhum item encontrado</Text>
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
                                                p={3}
                                                rounded="xl"
                                                borderWidth="1px"
                                                borderColor="transparent"
                                                transition="all 0.15s"
                                                cursor="pointer"
                                                _hover={{
                                                    bg: { base: 'brand.50', _dark: 'rgba(30, 58, 138, 0.2)' },
                                                    borderColor: { base: 'brand.200', _dark: 'brand.800' },
                                                }}
                                            >
                                                <Flex align="center" justify="space-between" gap={2}>
                                                    <Text fontSize="xs" fontWeight="semibold" color="fg.primary" truncate>
                                                        {item.nome}
                                                    </Text>
                                                    <Box color="brand.500" flexShrink={0} display="inline-flex">
                                                        <Icon icon="lucide:plus" width={16} height={16} />
                                                    </Box>
                                                </Flex>
                                            </chakra.button>
                                        ))}
                                    </Stack>
                                )}
                            </Box>

                            <Box
                                px={4}
                                py={3}
                                borderTopWidth="1px"
                                borderColor="border.subtle"
                                bg={{ base: 'rgba(248, 250, 252, 0.6)', _dark: 'rgba(2, 6, 23, 0.4)' }}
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
                            <Box flex={1} overflow="auto" p={4}>
                                <Box
                                    bg="bg.surface"
                                    rounded="2xl"
                                    borderWidth="1px"
                                    borderColor="border.subtle"
                                    shadow="xs"
                                    overflow="hidden"
                                    minW="800px"
                                >
                                    <Table.Root size="sm">
                                        <Table.Header>
                                            <Table.Row
                                                bg={{ base: 'rgba(248, 250, 252, 0.95)', _dark: 'rgba(2, 6, 23, 0.9)' }}
                                                borderBottomWidth="1px"
                                                borderColor="border.subtle"
                                            >
                                                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" w={10}>
                                                    #
                                                </Table.ColumnHeader>
                                                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                                                    Descrição
                                                </Table.ColumnHeader>
                                                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" w={32}>
                                                    Dosagem
                                                </Table.ColumnHeader>
                                                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" w={32}>
                                                    Frequência
                                                </Table.ColumnHeader>
                                                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted">
                                                    Observações
                                                </Table.ColumnHeader>
                                                <Table.ColumnHeader px={4} py={3} fontSize="xs" fontWeight="semibold" color="fg.muted" textAlign="center" w={16}>
                                                    Ação
                                                </Table.ColumnHeader>
                                            </Table.Row>
                                        </Table.Header>
                                        <Table.Body>
                                            {itens.length === 0 ? (
                                                <Table.Row>
                                                    <Table.Cell colSpan={6} px={4} py={20} textAlign="center">
                                                        <VStack align="center" justify="center" color="fg.muted" gap={1}>
                                                            <Flex
                                                                w={14}
                                                                h={14}
                                                                rounded="2xl"
                                                                bg="bg.subtle"
                                                                align="center"
                                                                justify="center"
                                                                mb={2}
                                                            >
                                                                <Icon icon="lucide:file-text" width={28} height={28} />
                                                            </Flex>
                                                            <Text fontSize="sm" fontWeight="semibold" color="fg.secondary">
                                                                O modelo está vazio
                                                            </Text>
                                                            <Text fontSize="xs">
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
                                                            borderColor="border.subtle"
                                                            cursor="pointer"
                                                            transition="background 0.15s"
                                                            _hover={{
                                                                bg: { base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(30, 41, 59, 0.4)' },
                                                            }}
                                                        >
                                                            <Table.Cell px={4} py={3} textAlign="center" fontSize="xs" fontWeight="semibold" color="fg.muted">
                                                                {index + 1}
                                                            </Table.Cell>
                                                            <Table.Cell px={4} py={3}>
                                                                <Text fontSize="xs" fontWeight="semibold" color="fg.primary" textTransform="uppercase">
                                                                    {item.item_nome}
                                                                </Text>
                                                            </Table.Cell>
                                                            <Table.Cell px={4} py={3}>
                                                                <Text fontSize="xs" fontWeight="medium" color="fg.secondary" textTransform="uppercase">
                                                                    {dose}
                                                                </Text>
                                                            </Table.Cell>
                                                            <Table.Cell px={4} py={3}>
                                                                <Text fontSize="xs" fontWeight="medium" color="fg.secondary" textTransform="uppercase">
                                                                    {freq} {via && dose ? `- ${via}` : via}
                                                                </Text>
                                                            </Table.Cell>
                                                            <Table.Cell px={4} py={3}>
                                                                <Text fontSize="xs" fontWeight="medium" color="fg.secondary" textTransform="uppercase" lineClamp={1}>
                                                                    {obs}
                                                                </Text>
                                                            </Table.Cell>
                                                            <Table.Cell px={4} py={3} textAlign="center" onClick={(e) => e.stopPropagation()}>
                                                                <IconButton
                                                                    type="button"
                                                                    aria-label="Remover item"
                                                                    title="Remover item"
                                                                    variant="ghost"
                                                                    size="xs"
                                                                    onClick={() => handleRemoverItem(index)}
                                                                    color="fg.muted"
                                                                    rounded="xl"
                                                                    _hover={{
                                                                        color: 'rose.600',
                                                                        bg: { base: 'rose.50', _dark: 'rgba(136, 19, 55, 0.2)' },
                                                                    }}
                                                                >
                                                                    <Icon icon="lucide:trash-2" width={16} height={16} />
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

                            {/* Footer */}
                            <Box
                                px={6}
                                py={4}
                                bg={{ base: 'rgba(248, 250, 252, 0.8)', _dark: 'rgba(2, 6, 23, 0.8)' }}
                                borderTopWidth="1px"
                                borderColor="border.subtle"
                                flexShrink={0}
                            >
                                <Flex direction={{ base: 'column', sm: 'row' }} gap={4} align={{ sm: 'flex-end' }}>
                                    <Box flex={1}>
                                        <Text as="label" display="block" fontSize="xs" fontWeight="semibold" color="fg.secondary" mb={1.5}>
                                            Observações Gerais do Modelo
                                        </Text>
                                        <Textarea
                                            rows={2}
                                            value={orientacoesGerais}
                                            onChange={(e) => setOrientacoesGerais(e.target.value)}
                                            w="full"
                                            px={3.5}
                                            py={2.5}
                                            fontSize="sm"
                                            rounded="xl"
                                            borderColor="border.subtle"
                                            bg="bg.surface"
                                            color="fg.primary"
                                            resize="none"
                                            _focus={{ borderColor: 'brand.500' }}
                                            placeholder="Orientações padrão para este modelo..."
                                        />
                                    </Box>
                                    <HStack justify="flex-end" gap={3} flexShrink={0}>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            onClick={onClose}
                                            px={4}
                                            py={2.5}
                                            h="auto"
                                            color="fg.secondary"
                                            rounded="xl"
                                            fontWeight="semibold"
                                            fontSize="xs"
                                            _hover={{ bg: 'bg.muted' }}
                                        >
                                            Cancelar
                                        </Button>
                                        <Button
                                            type="button"
                                            onClick={handleSalvar}
                                            disabled={loading || !nome.trim() || itens.length === 0}
                                            px={5}
                                            py={2.5}
                                            h="auto"
                                            bg="brand.600"
                                            color="white"
                                            fontWeight="semibold"
                                            fontSize="xs"
                                            rounded="xl"
                                            shadow="sm"
                                            _hover={{ bg: 'brand.700' }}
                                        >
                                            {loading ? (
                                                <Spinner size="xs" color="white" />
                                            ) : (
                                                <Icon icon="lucide:save" width={16} height={16} />
                                            )}
                                            {modeloParaEditar ? 'Atualizar' : 'Criar'} Modelo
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
