'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Internacao, StatusInternacao } from '@/types/internacao/internacao';
import { maskCPF } from '@/utils/masks';
import { Icon } from '@iconify/react';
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
    Stack,
    Text,
    chakra,
} from '@chakra-ui/react';

const LaudoAihViewModal = dynamic(() =>
    import('@/components/atendimento/LaudoAihViewModal').then((m) => m.LaudoAihViewModal),
);
const HistoricoSaudeCards = dynamic(() =>
    import('@/components/atendimento/historico-saude/HistoricoSaudeCards').then((m) => m.HistoricoSaudeCards),
);

interface InternacaoViewModalProps {
    isOpen: boolean;
    onClose: () => void;
    internacao: Internacao | null;
}

export function InternacaoViewModal({ isOpen, onClose, internacao }: InternacaoViewModalProps) {
    const [isAihOpen, setIsAihOpen] = useState(false);

    if (!isOpen || !internacao) return null;

    const formatarDataHora = (dataHoraStr?: string) => {
        if (!dataHoraStr) return '-';
        return new Date(dataHoraStr).toLocaleString('pt-BR');
    };

    const renderBadgeStatus = (status: StatusInternacao) => {
        switch (status) {
            case StatusInternacao.ATIVA:
                return (
                    <Badge
                        colorPalette="brand"
                        variant="subtle"
                        px={2.5}
                        py={1}
                        fontSize="10px"
                        fontFamily="mono"
                        rounded="sm"
                        fontWeight="700"
                        textTransform="uppercase"
                        letterSpacing="0.08em"
                    >
                        Internação Ativa
                    </Badge>
                );
            case StatusInternacao.ALTA:
                return (
                    <Badge
                        colorPalette="emerald"
                        variant="subtle"
                        px={2.5}
                        py={1}
                        fontSize="10px"
                        fontFamily="mono"
                        rounded="sm"
                        fontWeight="700"
                        textTransform="uppercase"
                        letterSpacing="0.08em"
                    >
                        Alta Concedida
                    </Badge>
                );
            case StatusInternacao.OBITO:
                return (
                    <Badge
                        colorPalette="slate"
                        variant="subtle"
                        px={2.5}
                        py={1}
                        fontSize="10px"
                        fontFamily="mono"
                        rounded="sm"
                        fontWeight="700"
                        textTransform="uppercase"
                        letterSpacing="0.08em"
                    >
                        Óbito
                    </Badge>
                );
            default:
                return (
                    <Badge
                        colorPalette="slate"
                        variant="subtle"
                        px={2.5}
                        py={1}
                        fontSize="10px"
                        fontFamily="mono"
                        rounded="sm"
                        fontWeight="700"
                        textTransform="uppercase"
                        letterSpacing="0.08em"
                    >
                        {status}
                    </Badge>
                );
        }
    };

    const swissBorder = 'border.subtle';
    const swissBorderStrong = 'border.strong';
    const swissSurface = 'bg.surface';
    const swissSubtle = 'bg.subtle';
    const swissFgPrimary = 'fg.primary';
    const swissFgSecondary = 'fg.secondary';
    const swissFgMuted = 'fg.muted';
    const swissAccent = { base: 'brand.600', _dark: 'brand.400' };

    return (
        <Flex
            position="fixed"
            inset={0}
            zIndex={90}
            align="center"
            justify="center"
            bg="blackAlpha.600"
            backdropFilter="blur(2px)"
            p={4}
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
                maxW="4xl"
                maxH="90vh"
                direction="column"
                overflow="hidden"
                style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}
            >
                {/* Cabeçalho Editorial */}
                <Flex
                    px={6}
                    py={4.5}
                    borderBottomWidth="1px"
                    borderColor={swissBorder}
                    bg={swissSurface}
                    justify="space-between"
                    align="flex-start"
                    gap={4}
                    flexShrink={0}
                >
                    <Box>
                        <Text
                            fontSize="10px"
                            fontFamily="mono"
                            fontWeight="700"
                            letterSpacing="0.18em"
                            textTransform="uppercase"
                            color={swissAccent}
                            mb={1}
                        >
                            PRONTUÁRIO DE INTERNAÇÃO • MEDDOCS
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
                            Detalhes da Internação
                        </Heading>
                        <Text fontSize="xs" color={swissFgMuted} mt={0.5}>
                            Resumo cadastral, alocação em leito, dados de admissão e movimentações
                        </Text>
                    </Box>
                    <IconButton
                        type="button"
                        onClick={onClose}
                        aria-label="Fechar"
                        variant="ghost"
                        size="xs"
                        h="30px"
                        w="30px"
                        rounded="sm"
                        color={swissFgMuted}
                        cursor="pointer"
                        _hover={{ bg: swissSubtle, color: swissFgPrimary }}
                    >
                        <Icon icon="lucide:x" width={16} height={16} />
                    </IconButton>
                </Flex>

                {/* Corpo do Modal */}
                <Box flex={1} overflowY="auto" p={6} bg={swissSurface} className="custom-scrollbar">
                    <Stack gap={6}>
                        {/* Header Rápido do Paciente */}
                        <Flex
                            direction={{ base: 'column', sm: 'row' }}
                            justify="space-between"
                            align={{ base: 'flex-start', sm: 'center' }}
                            gap={4}
                            p={4}
                            rounded="sm"
                            bg={swissSubtle}
                            borderWidth="1px"
                            borderColor={swissBorder}
                        >
                            <Box minW={0}>
                                <Text
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    letterSpacing="0.12em"
                                    textTransform="uppercase"
                                    color={swissFgMuted}
                                    mb={0.5}
                                >
                                    PACIENTE
                                </Text>
                                <Heading
                                    as="h3"
                                    fontSize="lg"
                                    fontWeight="700"
                                    color={swissFgPrimary}
                                    textTransform="uppercase"
                                    lineHeight="tight"
                                    lineClamp={1}
                                    title={internacao.paciente?.nome}
                                >
                                    {internacao.paciente?.nome}
                                </Heading>
                                <Flex
                                    flexWrap="wrap"
                                    align="center"
                                    gap={2.5}
                                    fontSize="11px"
                                    fontFamily="mono"
                                    fontVariantNumeric="tabular-nums"
                                    color={swissFgMuted}
                                    mt={1.5}
                                >
                                    <Text as="span">
                                        FICHA:{' '}
                                        <Text as="strong" color={swissFgPrimary}>
                                            {internacao.num_ficha || internacao.id}
                                        </Text>
                                    </Text>
                                    <Text as="span" display={{ base: 'none', sm: 'inline' }}>•</Text>
                                    <Text as="span">
                                        PRONTUÁRIO:{' '}
                                        <Text as="strong" color={swissFgPrimary}>
                                            {internacao.paciente?.numero_prontuario || '—'}
                                        </Text>
                                    </Text>
                                    <Text as="span" display={{ base: 'none', sm: 'inline' }}>•</Text>
                                    <Text as="span">
                                        CPF:{' '}
                                        <Text as="strong" color={swissFgPrimary}>
                                            {maskCPF(internacao.paciente?.cpf || '')}
                                        </Text>
                                    </Text>
                                </Flex>
                            </Box>
                            <HStack gap={2} flexWrap="wrap" flexShrink={0}>
                                {internacao.paciente?.possui_alergias && (
                                    <Badge
                                        colorPalette="rose"
                                        variant="solid"
                                        px={2.5}
                                        py={1}
                                        fontSize="10px"
                                        fontFamily="mono"
                                        rounded="sm"
                                        fontWeight="700"
                                        textTransform="uppercase"
                                        letterSpacing="0.08em"
                                        display="inline-flex"
                                        alignItems="center"
                                        gap={1.5}
                                        title={(internacao.paciente.alergias_ativas || []).map((a) => a.descricao).join(', ')}
                                    >
                                        <Icon icon="lucide:shield-alert" width={12} height={12} />
                                        Alérgico ({internacao.paciente.alergias_ativas?.length || 1})
                                    </Badge>
                                )}
                                {renderBadgeStatus(internacao.status)}
                            </HStack>
                        </Flex>

                        <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap={4}>
                            {/* Bloco 1: Dados da Internação */}
                            <Stack gap={3.5} bg={swissSubtle} p={4} rounded="sm" borderWidth="1px" borderColor={swissBorder}>
                                <Heading
                                    as="h4"
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    color={swissAccent}
                                    textTransform="uppercase"
                                    letterSpacing="0.14em"
                                    display="flex"
                                    alignItems="center"
                                    gap={1.5}
                                >
                                    <Icon icon="lucide:calendar" width={13} height={13} />
                                    Período
                                </Heading>
                                <Grid templateColumns="repeat(2, 1fr)" gap={4}>
                                    <Box>
                                        <Text
                                            fontSize="10px"
                                            fontFamily="mono"
                                            fontWeight="700"
                                            letterSpacing="0.1em"
                                            textTransform="uppercase"
                                            color={swissFgMuted}
                                            mb={1}
                                        >
                                            Data da Internação
                                        </Text>
                                        <Text
                                            fontSize="sm"
                                            fontFamily="mono"
                                            fontVariantNumeric="tabular-nums"
                                            fontWeight="600"
                                            color={swissFgPrimary}
                                        >
                                            {formatarDataHora(internacao.data_internacao)}
                                        </Text>
                                    </Box>
                                    <Box>
                                        <Text
                                            fontSize="10px"
                                            fontFamily="mono"
                                            fontWeight="700"
                                            letterSpacing="0.1em"
                                            textTransform="uppercase"
                                            color={swissFgMuted}
                                            mb={1}
                                        >
                                            Tempo Total
                                        </Text>
                                        <Text
                                            fontSize="sm"
                                            fontFamily="mono"
                                            fontVariantNumeric="tabular-nums"
                                            fontWeight="700"
                                            color={swissAccent}
                                        >
                                            {internacao.quant_dias} dia(s)
                                        </Text>
                                    </Box>
                                    {internacao.data_alta && (
                                        <GridItem colSpan={2} pt={3} borderTopWidth="1px" borderColor={swissBorder}>
                                            <Text
                                                fontSize="10px"
                                                fontFamily="mono"
                                                fontWeight="700"
                                                letterSpacing="0.1em"
                                                textTransform="uppercase"
                                                color={swissFgMuted}
                                                mb={1}
                                            >
                                                Data da Alta / Óbito
                                            </Text>
                                            <Text
                                                fontSize="sm"
                                                fontFamily="mono"
                                                fontVariantNumeric="tabular-nums"
                                                fontWeight="600"
                                                color={swissFgPrimary}
                                            >
                                                {formatarDataHora(internacao.data_alta)}
                                            </Text>
                                        </GridItem>
                                    )}
                                </Grid>
                            </Stack>

                            {/* Bloco 2: Localização Atual */}
                            <Stack gap={3.5} bg={swissSubtle} p={4} rounded="sm" borderWidth="1px" borderColor={swissBorder}>
                                <Heading
                                    as="h4"
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    color={swissAccent}
                                    textTransform="uppercase"
                                    letterSpacing="0.14em"
                                    display="flex"
                                    alignItems="center"
                                    gap={1.5}
                                >
                                    <Icon icon="lucide:map-pin" width={13} height={13} />
                                    Localização Atual
                                </Heading>
                                <Grid templateColumns="repeat(2, 1fr)" gap={4}>
                                    <Box>
                                        <Text
                                            fontSize="10px"
                                            fontFamily="mono"
                                            fontWeight="700"
                                            letterSpacing="0.1em"
                                            textTransform="uppercase"
                                            color={swissFgMuted}
                                            mb={1}
                                        >
                                            Enfermaria / Setor
                                        </Text>
                                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} textTransform="uppercase">
                                            {internacao.setor?.nome || '-'}
                                        </Text>
                                    </Box>
                                    <Box>
                                        <Text
                                            fontSize="10px"
                                            fontFamily="mono"
                                            fontWeight="700"
                                            letterSpacing="0.1em"
                                            textTransform="uppercase"
                                            color={swissFgMuted}
                                            mb={1}
                                        >
                                            Leito
                                        </Text>
                                        <Text
                                            fontSize="sm"
                                            fontFamily="mono"
                                            fontVariantNumeric="tabular-nums"
                                            fontWeight="600"
                                            color={swissFgPrimary}
                                        >
                                            Nº {internacao.leito?.numero || '-'}
                                        </Text>
                                    </Box>
                                </Grid>
                            </Stack>
                        </Grid>

                        {/* Dados da admissão */}
                        <Stack as="section" gap={3.5} rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} p={4}>
                            <Flex justify="space-between" align="center" gap={2} flexWrap="wrap" pb={2.5} borderBottomWidth="1px" borderColor={swissBorder}>
                                <Heading
                                    as="h4"
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    letterSpacing="0.14em"
                                    textTransform="uppercase"
                                    color={swissAccent}
                                >
                                    Dados da Admissão
                                </Heading>
                                {internacao.laudo_aih_id && (
                                    <Button
                                        type="button"
                                        size="xs"
                                        h="28px"
                                        px={3}
                                        variant="outline"
                                        borderColor={swissBorder}
                                        bg={swissSubtle}
                                        color={swissAccent}
                                        rounded="sm"
                                        fontSize="11px"
                                        fontWeight="600"
                                        gap={1.5}
                                        cursor="pointer"
                                        _hover={{ borderColor: swissBorderStrong }}
                                        onClick={() => setIsAihOpen(true)}
                                    >
                                        <Icon icon="lucide:file-text" width={13} height={13} />
                                        Visualizar / Imprimir Laudo AIH
                                    </Button>
                                )}
                            </Flex>
                            <chakra.dl
                                display="grid"
                                gap={3.5}
                                fontSize="sm"
                                gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }}
                                m={0}
                            >
                                {[
                                    ['Laudo AIH', internacao.laudo_aih_id ? `Registrado (#${internacao.laudo_aih_id})` : 'Pendente', true],
                                    ['Procedimento', internacao.procedimento?.nome, false],
                                    ['Procedência', internacao.procedencia?.nome, false],
                                    ['Diagnóstico principal (CID)', internacao.cid_principal && `${internacao.cid_principal.codigo} - ${internacao.cid_principal.descricao}`, true],
                                    ['Caráter da internação', internacao.carater?.nome, false],
                                    ['Setor de origem', internacao.setor_origem, false],
                                    ['Estabelecimento solicitante', internacao.estabelecimento_solicitante, false],
                                    ['Motivo da internação', internacao.motivo_internacao, false],
                                    ['Médico da internação', internacao.medico?.nome, false],
                                    ['Clínica de atendimento', internacao.clinica?.nome, false],
                                    ['Especialidade', internacao.especialidade?.nome, false],
                                ].map(([rotulo, valor, isMono]) => (
                                    <Box key={String(rotulo)}>
                                        <chakra.dt
                                            fontSize="10px"
                                            fontFamily="mono"
                                            fontWeight="700"
                                            letterSpacing="0.1em"
                                            textTransform="uppercase"
                                            color={swissFgMuted}
                                            mb={0.5}
                                        >
                                            {rotulo as string}
                                        </chakra.dt>
                                        <chakra.dd
                                            m={0}
                                            fontSize="sm"
                                            color={swissFgPrimary}
                                            fontFamily={isMono ? 'mono' : undefined}
                                            fontVariantNumeric={isMono ? 'tabular-nums' : undefined}
                                            whiteSpace="pre-wrap"
                                            wordBreak="break-word"
                                        >
                                            {(valor as string) || '—'}
                                        </chakra.dd>
                                    </Box>
                                ))}
                            </chakra.dl>
                        </Stack>

                        {/* Histórico de Saúde Persistente */}
                        {internacao.paciente_id && (
                            <Stack as="section" gap={3.5} rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSurface} p={4}>
                                <Flex align="center" gap={1.5} pb={2.5} borderBottomWidth="1px" borderColor={swissBorder}>
                                    <Box color={swissAccent} display="inline-flex">
                                        <Icon icon="lucide:heart-pulse" width={13} height={13} />
                                    </Box>
                                    <Heading
                                        as="h4"
                                        fontSize="10px"
                                        fontFamily="mono"
                                        fontWeight="700"
                                        letterSpacing="0.14em"
                                        textTransform="uppercase"
                                        color={swissAccent}
                                    >
                                        Histórico de Saúde do Paciente
                                    </Heading>
                                </Flex>
                                <HistoricoSaudeCards
                                    pacienteId={internacao.paciente_id}
                                    paciente={internacao.paciente}
                                    readOnly
                                />
                            </Stack>
                        )}

                        {internacao.acompanhante && (
                            <Stack as="section" gap={3.5} rounded="sm" borderWidth="1px" borderColor={swissBorder} bg={swissSubtle} p={4}>
                                <Heading
                                    as="h4"
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    letterSpacing="0.14em"
                                    textTransform="uppercase"
                                    color={swissAccent}
                                >
                                    Acompanhante
                                </Heading>
                                <chakra.dl
                                    display="grid"
                                    gap={3.5}
                                    fontSize="sm"
                                    gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }}
                                    m={0}
                                >
                                    <Box>
                                        <chakra.dt fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} mb={0.5}>Nome</chakra.dt>
                                        <chakra.dd m={0} color={swissFgPrimary}>{internacao.acompanhante.nome}</chakra.dd>
                                    </Box>
                                    <Box>
                                        <chakra.dt fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} mb={0.5}>CPF</chakra.dt>
                                        <chakra.dd m={0} fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgPrimary}>{maskCPF(internacao.acompanhante.cpf)}</chakra.dd>
                                    </Box>
                                    <Box>
                                        <chakra.dt fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} mb={0.5}>Vínculo</chakra.dt>
                                        <chakra.dd m={0} color={swissFgPrimary}>{internacao.acompanhante.vinculo.nome}</chakra.dd>
                                    </Box>
                                    <Box>
                                        <chakra.dt fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} mb={0.5}>Telefone</chakra.dt>
                                        <chakra.dd m={0} fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgPrimary}>{internacao.acompanhante.telefone}</chakra.dd>
                                    </Box>
                                </chakra.dl>
                            </Stack>
                        )}

                        {(internacao.status === StatusInternacao.ALTA || internacao.status === StatusInternacao.OBITO) && (
                            <Box
                                bg={{ base: 'emerald.50', _dark: 'rgba(16, 185, 129, 0.12)' }}
                                p={4}
                                rounded="sm"
                                borderWidth="1px"
                                borderColor={{ base: 'emerald.200', _dark: 'rgba(16, 185, 129, 0.3)' }}
                                borderLeftWidth="3px"
                                borderLeftColor={{ base: 'emerald.600', _dark: 'emerald.400' }}
                            >
                                <Heading
                                    as="h4"
                                    fontSize="10px"
                                    fontFamily="mono"
                                    fontWeight="700"
                                    color={{ base: 'emerald.700', _dark: 'emerald.300' }}
                                    textTransform="uppercase"
                                    letterSpacing="0.14em"
                                    display="flex"
                                    alignItems="center"
                                    gap={1.5}
                                    mb={3.5}
                                >
                                    <Icon icon="lucide:file-text" width={13} height={13} />
                                    Resumo Clínico de Desfecho
                                </Heading>
                                <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap={4}>
                                    <Box>
                                        <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} mb={1}>
                                            Diagnóstico Final
                                        </Text>
                                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} textTransform="uppercase" whiteSpace="pre-wrap">
                                            {internacao.diagnostico_alta || '-'}
                                        </Text>
                                    </Box>
                                    <Box>
                                        <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} mb={1}>
                                            Condição na Saída
                                        </Text>
                                        <Text fontSize="sm" fontWeight="600" color={swissFgPrimary} textTransform="uppercase">
                                            {internacao.condicao_alta || '-'}
                                        </Text>
                                    </Box>
                                    <GridItem colSpan={{ base: 1, md: 2 }}>
                                        <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} mb={1}>
                                            Resumo da Evolução
                                        </Text>
                                        <Text
                                            fontSize="sm"
                                            color={swissFgSecondary}
                                            p={3}
                                            bg={swissSurface}
                                            rounded="sm"
                                            borderWidth="1px"
                                            borderColor={swissBorder}
                                            whiteSpace="pre-wrap"
                                        >
                                            {internacao.resumo_alta || '-'}
                                        </Text>
                                    </GridItem>
                                    <GridItem colSpan={{ base: 1, md: 2 }}>
                                        <Text fontSize="10px" fontFamily="mono" fontWeight="700" letterSpacing="0.1em" textTransform="uppercase" color={swissFgMuted} mb={1}>
                                            Orientações de Alta
                                        </Text>
                                        <Text
                                            fontSize="sm"
                                            color={swissFgSecondary}
                                            p={3}
                                            bg={swissSurface}
                                            rounded="sm"
                                            borderWidth="1px"
                                            borderColor={swissBorder}
                                            whiteSpace="pre-wrap"
                                        >
                                            {internacao.orientacoes_alta || '-'}
                                        </Text>
                                    </GridItem>
                                </Grid>
                            </Box>
                        )}

                        {/* HISTÓRICO DE TRANSFERÊNCIAS (Timeline) */}
                        <Box pt={4} borderTopWidth="1px" borderColor={swissBorder}>
                            <Heading
                                as="h3"
                                fontSize="10px"
                                fontFamily="mono"
                                fontWeight="700"
                                letterSpacing="0.14em"
                                textTransform="uppercase"
                                color={swissAccent}
                                display="flex"
                                alignItems="center"
                                gap={1.5}
                                mb={4}
                            >
                                <Icon icon="lucide:arrow-right-left" width={13} height={13} />
                                Histórico de Movimentações
                            </Heading>

                            {(!internacao.transferencias || internacao.transferencias.length === 0) ? (
                                <Text
                                    fontSize="xs"
                                    color={swissFgMuted}
                                    p={4}
                                    bg={swissSubtle}
                                    borderWidth="1px"
                                    borderColor={swissBorder}
                                    rounded="sm"
                                    textAlign="center"
                                >
                                    O paciente permanece no leito de admissão original. Nenhuma transferência registrada.
                                </Text>
                            ) : (
                                <Stack position="relative" borderLeftWidth="2px" borderColor={swissBorder} ml={3} gap={5} pb={2}>
                                    {internacao.transferencias.map((transf: any, index: number) => (
                                        <Box key={transf.id || index} position="relative" pl={5}>
                                            {/* Marcador da timeline */}
                                            <Box
                                                position="absolute"
                                                left="-7px"
                                                top={1.5}
                                                w={3}
                                                h={3}
                                                rounded="full"
                                                bg={swissSurface}
                                                borderWidth="2px"
                                                borderColor={swissAccent}
                                            />

                                            <Box bg={swissSubtle} rounded="sm" p={3.5} borderWidth="1px" borderColor={swissBorder}>
                                                <HStack
                                                    fontSize="11px"
                                                    fontFamily="mono"
                                                    fontVariantNumeric="tabular-nums"
                                                    fontWeight="700"
                                                    color={swissFgPrimary}
                                                    gap={1.5}
                                                    mb={3}
                                                >
                                                    <Box color={swissFgMuted} display="inline-flex">
                                                        <Icon icon="lucide:clock" width={12} height={12} />
                                                    </Box>
                                                    <Text as="span">{formatarDataHora(transf.data_transferencia)}</Text>
                                                </HStack>

                                                <Flex align="center" gap={3} fontSize="sm">
                                                    <Box flex={1} p={2.5} bg={swissSurface} rounded="sm" borderWidth="1px" borderColor={swissBorder} textAlign="center">
                                                        <Text fontSize="10px" fontFamily="mono" textTransform="uppercase" letterSpacing="0.1em" color={swissFgMuted} fontWeight="700" mb={1}>
                                                            Origem
                                                        </Text>
                                                        <Text fontSize="xs" fontWeight="600" color={swissFgSecondary} lineHeight="tight" textTransform="uppercase">
                                                            {transf.setor_origem?.nome || 'Setor Desconhecido'}
                                                        </Text>
                                                        <Text fontSize="11px" fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissFgMuted} mt={0.5}>
                                                            Leito {transf.leito_origem?.numero || '-'}
                                                        </Text>
                                                    </Box>

                                                    <Box color={swissFgMuted} flexShrink={0}>
                                                        <Icon icon="lucide:arrow-right" width={16} height={16} />
                                                    </Box>

                                                    <Box
                                                        flex={1}
                                                        p={2.5}
                                                        bg={{ base: 'brand.50', _dark: 'brand.950/35' }}
                                                        rounded="sm"
                                                        borderWidth="1px"
                                                        borderColor={{ base: 'brand.200', _dark: 'brand.800' }}
                                                        textAlign="center"
                                                    >
                                                        <Text fontSize="10px" fontFamily="mono" textTransform="uppercase" letterSpacing="0.1em" color={swissAccent} fontWeight="700" mb={1}>
                                                            Destino
                                                        </Text>
                                                        <Text fontSize="xs" fontWeight="600" color={{ base: 'brand.700', _dark: 'brand.200' }} lineHeight="tight" textTransform="uppercase">
                                                            {transf.setor_destino?.nome || 'Setor Desconhecido'}
                                                        </Text>
                                                        <Text fontSize="11px" fontFamily="mono" fontVariantNumeric="tabular-nums" color={swissAccent} mt={0.5}>
                                                            Leito {transf.leito_destino?.numero || '-'}
                                                        </Text>
                                                    </Box>
                                                </Flex>
                                            </Box>
                                        </Box>
                                    ))}

                                    {/* Registro Inicial (Admissão) no final da timeline */}
                                    <Box position="relative" pl={5}>
                                        <Box
                                            position="absolute"
                                            left="-7px"
                                            top={1}
                                            w={3}
                                            h={3}
                                            rounded="full"
                                            bg={swissSubtle}
                                            borderWidth="2px"
                                            borderColor={swissBorderStrong}
                                        />
                                        <HStack
                                            fontSize="11px"
                                            fontFamily="mono"
                                            fontVariantNumeric="tabular-nums"
                                            fontWeight="600"
                                            color={swissFgMuted}
                                            gap={1.5}
                                        >
                                            <Icon icon="lucide:clock" width={12} height={12} />
                                            <Text as="span">{formatarDataHora(internacao.data_internacao)} • Admissão Inicial</Text>
                                        </HStack>
                                    </Box>
                                </Stack>
                            )}
                        </Box>
                    </Stack>
                </Box>

                {/* Rodapé Editorial */}
                <Flex
                    px={6}
                    py={3.5}
                    borderTopWidth="1px"
                    borderColor={swissBorder}
                    bg={swissSubtle}
                    justify="flex-end"
                    align="center"
                    flexShrink={0}
                >
                    <Button
                        type="button"
                        onClick={onClose}
                        variant="outline"
                        bg={swissSurface}
                        borderColor={swissBorder}
                        color={swissFgSecondary}
                        h="36px"
                        px={5}
                        fontWeight="600"
                        rounded="sm"
                        fontSize="xs"
                        cursor="pointer"
                        _hover={{ borderColor: swissBorderStrong, color: swissFgPrimary }}
                    >
                        Fechar Resumo
                    </Button>
                </Flex>
            </Flex>
            {isAihOpen && internacao.laudo_aih_id && (
                <LaudoAihViewModal
                    isOpen
                    laudo={internacao.laudo_aih}
                    laudoId={internacao.laudo_aih_id}
                    onClose={() => setIsAihOpen(false)}
                />
            )}
        </Flex>
    );
}
