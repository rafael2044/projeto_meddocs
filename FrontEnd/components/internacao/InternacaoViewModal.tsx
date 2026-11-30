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
                    <Badge colorPalette="blue" variant="subtle" px={3} py={1} fontSize="xs" rounded="full" fontWeight="bold" textTransform="uppercase" letterSpacing="wider">
                        Internação Ativa
                    </Badge>
                );
            case StatusInternacao.ALTA:
                return (
                    <Badge colorPalette="emerald" variant="subtle" px={3} py={1} fontSize="xs" rounded="full" fontWeight="bold" textTransform="uppercase" letterSpacing="wider">
                        Alta Concedida
                    </Badge>
                );
            case StatusInternacao.OBITO:
                return (
                    <Badge colorPalette="slate" variant="subtle" px={3} py={1} fontSize="xs" rounded="full" fontWeight="bold" textTransform="uppercase" letterSpacing="wider">
                        Óbito
                    </Badge>
                );
            default:
                return (
                    <Badge colorPalette="slate" variant="subtle" px={3} py={1} fontSize="xs" rounded="full" fontWeight="bold" textTransform="uppercase" letterSpacing="wider">
                        {status}
                    </Badge>
                );
        }
    };

    return (
        <Flex
            position="fixed"
            inset={0}
            zIndex={90}
            align="center"
            justify="center"
            bg="rgba(15, 23, 42, 0.6)"
            backdropFilter="blur(4px)"
            p={4}
        >
            <Flex
                bg="bg.surface"
                rounded="2xl"
                shadow="xl"
                w="full"
                maxW="4xl"
                maxH="90vh"
                direction="column"
                overflow="hidden"
            >
                {/* Cabeçalho */}
                <Flex
                    px={6}
                    py={4}
                    borderBottomWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                    justify="space-between"
                    align="center"
                    flexShrink={0}
                >
                    <Heading as="h2" fontSize="xl" fontWeight="bold" color="fg.primary" display="flex" alignItems="center" gap={2}>
                        <Box color="blue.600" display="inline-flex">
                            <Icon icon="lucide:activity" width={20} height={20} />
                        </Box>
                        Detalhes da Internação
                    </Heading>
                    <IconButton
                        type="button"
                        onClick={onClose}
                        aria-label="Fechar"
                        variant="ghost"
                        size="sm"
                        color="fg.muted"
                        _hover={{ color: 'red.500', bg: { base: 'red.50', _dark: 'red.950/30' } }}
                        rounded="lg"
                    >
                        <Icon icon="lucide:x" width={20} height={20} />
                    </IconButton>
                </Flex>

                {/* Corpo do Modal */}
                <Box p={{ base: 6, sm: 8 }} overflowY="auto" bg="bg.surface" flex={1}>
                    <Stack gap={8}>
                        {/* Header Rápido */}
                        <Flex
                            direction={{ base: 'column', sm: 'row' }}
                            justify="space-between"
                            align={{ base: 'flex-start', sm: 'center' }}
                            gap={4}
                            pb={6}
                            borderBottomWidth="1px"
                            borderColor="border.subtle"
                        >
                            <Flex align="center" gap={4}>
                                <Flex
                                    w={16}
                                    h={16}
                                    bg={{ base: 'blue.50', _dark: 'blue.900/30' }}
                                    color="blue.600"
                                    rounded="xl"
                                    align="center"
                                    justify="center"
                                    flexShrink={0}
                                    borderWidth="1px"
                                    borderColor={{ base: 'blue.100', _dark: 'blue.800' }}
                                >
                                    <Icon icon="lucide:user" width={32} height={32} />
                                </Flex>
                                <Box>
                                    <Heading
                                        as="h3"
                                        fontSize="2xl"
                                        fontWeight="bold"
                                        color="fg.primary"
                                        textTransform="uppercase"
                                        lineHeight="tight"
                                        lineClamp={1}
                                        title={internacao.paciente?.nome}
                                    >
                                        {internacao.paciente?.nome}
                                    </Heading>
                                    <Flex flexWrap="wrap" align="center" gap={3} fontSize="sm" fontWeight="medium" color="fg.muted" mt={1}>
                                        <Text as="span">
                                            Num. Ficha: <Text as="strong" color="fg.secondary">{internacao.num_ficha || internacao.id}</Text>
                                        </Text>
                                        <Text as="span" display={{ base: 'none', sm: 'inline' }}>•</Text>
                                        <Text as="span">
                                            Prontuário: <Text as="strong" color="fg.secondary">{internacao.paciente?.numero_prontuario}</Text>
                                        </Text>
                                        <Text as="span" display={{ base: 'none', sm: 'inline' }}>•</Text>
                                        <Text as="span">
                                            CPF: <Text as="strong" color="fg.secondary">{maskCPF(internacao.paciente?.cpf || '')}</Text>
                                        </Text>
                                    </Flex>
                                </Box>
                            </Flex>
                            <HStack gap={2} flexWrap="wrap">
                                {internacao.paciente?.possui_alergias && (
                                    <Badge
                                        colorPalette="red"
                                        variant="solid"
                                        px={3}
                                        py={1}
                                        fontSize="xs"
                                        rounded="full"
                                        fontWeight="bold"
                                        textTransform="uppercase"
                                        letterSpacing="wider"
                                        display="inline-flex"
                                        alignItems="center"
                                        gap={1.5}
                                        title={(internacao.paciente.alergias_ativas || []).map((a) => a.descricao).join(', ')}
                                    >
                                        <Icon icon="lucide:shield-alert" width={13} height={13} />
                                        Alérgico ({internacao.paciente.alergias_ativas?.length || 1})
                                    </Badge>
                                )}
                                {renderBadgeStatus(internacao.status)}
                            </HStack>
                        </Flex>

                        <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap={6}>
                            {/* Bloco 1: Dados da Internação */}
                            <Stack gap={4} bg="bg.subtle" p={5} rounded="xl" borderWidth="1px" borderColor="border.subtle">
                                <Heading
                                    as="h4"
                                    fontSize="xs"
                                    fontWeight="bold"
                                    color="fg.muted"
                                    textTransform="uppercase"
                                    letterSpacing="wider"
                                    display="flex"
                                    alignItems="center"
                                    gap={1.5}
                                >
                                    <Icon icon="lucide:calendar" width={16} height={16} />
                                    Período
                                </Heading>
                                <Grid templateColumns="repeat(2, 1fr)" gap={5}>
                                    <Box>
                                        <Text fontSize="xs" color="fg.muted" mb={0.5}>Data da Internação</Text>
                                        <Text fontWeight="medium" color="fg.primary">{formatarDataHora(internacao.data_internacao)}</Text>
                                    </Box>
                                    <Box>
                                        <Text fontSize="xs" color="fg.muted" mb={0.5}>Tempo Total</Text>
                                        <Text fontWeight="medium" color={{ base: 'blue.600', _dark: 'blue.400' }}>
                                            {internacao.quant_dias} dia(s)
                                        </Text>
                                    </Box>
                                    {internacao.data_alta && (
                                        <GridItem colSpan={2} pt={3} borderTopWidth="1px" borderColor="border.subtle">
                                            <Text fontSize="xs" color="fg.muted" mb={0.5}>Data da Alta / Óbito</Text>
                                            <Text fontWeight="medium" color="fg.primary">{formatarDataHora(internacao.data_alta)}</Text>
                                        </GridItem>
                                    )}
                                </Grid>
                            </Stack>

                            {/* Bloco 2: Localização Atual */}
                            <Stack gap={4} bg="bg.subtle" p={5} rounded="xl" borderWidth="1px" borderColor="border.subtle">
                                <Heading
                                    as="h4"
                                    fontSize="xs"
                                    fontWeight="bold"
                                    color="fg.muted"
                                    textTransform="uppercase"
                                    letterSpacing="wider"
                                    display="flex"
                                    alignItems="center"
                                    gap={1.5}
                                >
                                    <Icon icon="lucide:map-pin" width={16} height={16} />
                                    Localização Atual
                                </Heading>
                                <Stack gap={4}>
                                    <Box>
                                        <Text fontSize="xs" color="fg.muted" mb={0.5}>Enfermaria / Setor</Text>
                                        <Text fontWeight="medium" color="fg.primary" textTransform="uppercase">{internacao.setor?.nome || '-'}</Text>
                                    </Box>
                                    <Box>
                                        <HStack fontSize="xs" color="fg.muted" mb={0.5} gap={1}>
                                            <Icon icon="lucide:bed-double" width={12} height={12} />
                                            <Text as="span">Leito</Text>
                                        </HStack>
                                        <Text fontWeight="medium" color="fg.primary">Nº {internacao.leito?.numero || '-'}</Text>
                                    </Box>
                                </Stack>
                            </Stack>
                        </Grid>

                        {/* Dados da admissão */}
                        <Stack as="section" gap={3} rounded="xl" borderWidth="1px" borderColor="border.subtle" p={4}>
                            <Flex justify="space-between" align="center" gap={2} flexWrap="wrap">
                                <Heading as="h4" fontSize="sm" fontWeight="bold" color="fg.primary">
                                    Dados da admissão
                                </Heading>
                                {internacao.laudo_aih_id && (
                                    <Button
                                        type="button"
                                        size="xs"
                                        colorPalette="blue"
                                        variant="subtle"
                                        rounded="lg"
                                        gap={1.5}
                                        onClick={() => setIsAihOpen(true)}
                                    >
                                        <Icon icon="lucide:file-text" width={14} height={14} />
                                        Visualizar / Imprimir Laudo AIH
                                    </Button>
                                )}
                            </Flex>
                            <chakra.dl
                                display="grid"
                                gap={3}
                                fontSize="sm"
                                gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }}
                                m={0}
                            >
                                {[
                                    ['Laudo AIH', internacao.laudo_aih_id ? `Registrado (#${internacao.laudo_aih_id})` : 'Pendente'],
                                    ['Procedimento', internacao.procedimento?.nome],
                                    ['Procedência', internacao.procedencia?.nome],
                                    ['Diagnóstico principal (CID)', internacao.cid_principal && `${internacao.cid_principal.codigo} - ${internacao.cid_principal.descricao}`],
                                    ['Caráter da internação', internacao.carater?.nome],
                                    ['Setor de origem', internacao.setor_origem],
                                    ['Estabelecimento solicitante', internacao.estabelecimento_solicitante],
                                    ['Motivo da internação', internacao.motivo_internacao],
                                    ['Médico da internação', internacao.medico?.nome],
                                    ['Clínica de atendimento', internacao.clinica?.nome],
                                    ['Especialidade', internacao.especialidade?.nome],
                                ].map(([rotulo, valor]) => (
                                    <Box key={rotulo}>
                                        <chakra.dt fontWeight="semibold" color="fg.muted">{rotulo}</chakra.dt>
                                        <chakra.dd m={0} whiteSpace="pre-wrap" wordBreak="break-word">{valor || '—'}</chakra.dd>
                                    </Box>
                                ))}
                            </chakra.dl>
                        </Stack>

                        {/* Histórico de Saúde Persistente */}
                        {internacao.paciente_id && (
                            <Stack as="section" gap={3} rounded="xl" borderWidth="1px" borderColor="border.subtle" p={4}>
                                <Flex align="center" gap={2}>
                                    <Box color="blue.600" display="inline-flex">
                                        <Icon icon="lucide:heart-pulse" width={16} height={16} />
                                    </Box>
                                    <Heading as="h4" fontSize="sm" fontWeight="bold" color="fg.primary">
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
                            <Stack as="section" gap={3} rounded="xl" borderWidth="1px" borderColor="border.subtle" p={4}>
                                <Heading as="h4" fontSize="sm" fontWeight="bold" color="fg.primary">
                                    Acompanhante
                                </Heading>
                                <chakra.dl
                                    display="grid"
                                    gap={3}
                                    fontSize="sm"
                                    gridTemplateColumns={{ base: '1fr', sm: 'repeat(2, 1fr)' }}
                                    m={0}
                                >
                                    <Box><chakra.dt fontWeight="semibold" color="fg.muted">Nome</chakra.dt><chakra.dd m={0}>{internacao.acompanhante.nome}</chakra.dd></Box>
                                    <Box><chakra.dt fontWeight="semibold" color="fg.muted">CPF</chakra.dt><chakra.dd m={0}>{maskCPF(internacao.acompanhante.cpf)}</chakra.dd></Box>
                                    <Box><chakra.dt fontWeight="semibold" color="fg.muted">Vínculo</chakra.dt><chakra.dd m={0}>{internacao.acompanhante.vinculo.nome}</chakra.dd></Box>
                                    <Box><chakra.dt fontWeight="semibold" color="fg.muted">Telefone</chakra.dt><chakra.dd m={0}>{internacao.acompanhante.telefone}</chakra.dd></Box>
                                </chakra.dl>
                            </Stack>
                        )}

                        {(internacao.status === StatusInternacao.ALTA || internacao.status === StatusInternacao.OBITO) && (
                            <Box
                                bg={{ base: 'emerald.50', _dark: 'emerald.950/20' }}
                                p={5}
                                rounded="xl"
                                borderWidth="1px"
                                borderColor={{ base: 'emerald.100', _dark: 'emerald.800' }}
                            >
                                <Heading
                                    as="h4"
                                    fontSize="xs"
                                    fontWeight="bold"
                                    color={{ base: 'emerald.600', _dark: 'emerald.400' }}
                                    textTransform="uppercase"
                                    letterSpacing="wider"
                                    display="flex"
                                    alignItems="center"
                                    gap={1.5}
                                    mb={4}
                                >
                                    <Icon icon="lucide:file-text" width={16} height={16} />
                                    Resumo Clínico de Desfecho
                                </Heading>
                                <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap={6}>
                                    <Box>
                                        <Text fontSize="xs" color="fg.muted" mb={1}>Diagnóstico Final</Text>
                                        <Text fontWeight="medium" color="fg.primary" textTransform="uppercase" whiteSpace="pre-wrap">
                                            {internacao.diagnostico_alta || '-'}
                                        </Text>
                                    </Box>
                                    <Box>
                                        <Text fontSize="xs" color="fg.muted" mb={1}>Condição na Saída</Text>
                                        <Text fontWeight="medium" color="fg.primary" textTransform="uppercase">
                                            {internacao.condicao_alta || '-'}
                                        </Text>
                                    </Box>
                                    <GridItem colSpan={{ base: 1, md: 2 }}>
                                        <Text fontSize="xs" color="fg.muted" mb={1}>Resumo da Evolução</Text>
                                        <Text
                                            fontSize="sm"
                                            color="fg.secondary"
                                            p={3}
                                            bg="bg.surface"
                                            rounded="lg"
                                            borderWidth="1px"
                                            borderColor="border.subtle"
                                            whiteSpace="pre-wrap"
                                        >
                                            {internacao.resumo_alta || '-'}
                                        </Text>
                                    </GridItem>
                                    <GridItem colSpan={{ base: 1, md: 2 }}>
                                        <Text fontSize="xs" color="fg.muted" mb={1}>Orientações de Alta</Text>
                                        <Text
                                            fontSize="sm"
                                            color="fg.secondary"
                                            p={3}
                                            bg="bg.surface"
                                            rounded="lg"
                                            borderWidth="1px"
                                            borderColor="border.subtle"
                                            whiteSpace="pre-wrap"
                                        >
                                            {internacao.orientacoes_alta || '-'}
                                        </Text>
                                    </GridItem>
                                </Grid>
                            </Box>
                        )}

                        {/* HISTÓRICO DE TRANSFERÊNCIAS (Timeline) */}
                        <Box pt={4} borderTopWidth="1px" borderColor="border.subtle">
                            <Heading as="h3" fontSize="lg" fontWeight="bold" color="fg.primary" display="flex" alignItems="center" gap={2} mb={6}>
                                <Box color="indigo.500" display="inline-flex">
                                    <Icon icon="lucide:arrow-right-left" width={20} height={20} />
                                </Box>
                                Histórico de Movimentações
                            </Heading>

                            {(!internacao.transferencias || internacao.transferencias.length === 0) ? (
                                <Text fontSize="sm" color="fg.muted" fontStyle="italic" p={4} bg="bg.subtle" rounded="lg" textAlign="center">
                                    O paciente permanece no leito de admissão original. Nenhuma transferência registrada.
                                </Text>
                            ) : (
                                <Stack position="relative" borderLeftWidth="2px" borderColor="border.subtle" ml={4} gap={8} pb={4}>
                                    {internacao.transferencias.map((transf: any, index: number) => (
                                        <Box key={transf.id || index} position="relative" pl={6}>
                                            {/* Bolinha da timeline */}
                                            <Box
                                                position="absolute"
                                                left="-9px"
                                                top={1}
                                                w={4}
                                                h={4}
                                                rounded="full"
                                                bg="bg.surface"
                                                borderWidth="2px"
                                                borderColor="indigo.500"
                                            />

                                            <Box bg="bg.subtle" rounded="xl" p={4} borderWidth="1px" borderColor="border.subtle">
                                                <Flex direction={{ base: 'column', sm: 'row' }} justify="space-between" align="flex-start" mb={2} gap={2}>
                                                    <HStack fontSize="sm" fontWeight="bold" color="fg.primary" gap={1.5}>
                                                        <Box color="fg.muted" display="inline-flex">
                                                            <Icon icon="lucide:clock" width={14} height={14} />
                                                        </Box>
                                                        <Text as="span">{formatarDataHora(transf.data_transferencia)}</Text>
                                                    </HStack>
                                                </Flex>

                                                <Flex align="center" gap={3} fontSize="sm" mt={3}>
                                                    <Box flex={1} p={2.5} bg="bg.surface" rounded="lg" borderWidth="1px" borderColor="border.subtle" textAlign="center">
                                                        <Text fontSize="0.625rem" textTransform="uppercase" color="fg.muted" fontWeight="bold" mb={1}>
                                                            Origem
                                                        </Text>
                                                        <Text fontWeight="semibold" color="fg.secondary" lineHeight="tight" textTransform="uppercase">
                                                            {transf.setor_origem?.nome || 'Setor Desconhecido'}
                                                        </Text>
                                                        <Text fontSize="xs" color="fg.muted" mt={0.5}>
                                                            Leito {transf.leito_origem?.numero || '-'}
                                                        </Text>
                                                    </Box>

                                                    <Box color="fg.muted" flexShrink={0}>
                                                        <Icon icon="lucide:arrow-right-left" width={20} height={20} />
                                                    </Box>

                                                    <Box
                                                        flex={1}
                                                        p={2.5}
                                                        bg={{ base: 'indigo.50', _dark: 'indigo.950/30' }}
                                                        rounded="lg"
                                                        borderWidth="1px"
                                                        borderColor={{ base: 'indigo.100', _dark: 'indigo.800' }}
                                                        textAlign="center"
                                                    >
                                                        <Text fontSize="0.625rem" textTransform="uppercase" color="indigo.400" fontWeight="bold" mb={1}>
                                                            Destino
                                                        </Text>
                                                        <Text fontWeight="semibold" color={{ base: 'indigo.700', _dark: 'indigo.300' }} lineHeight="tight" textTransform="uppercase">
                                                            {transf.setor_destino?.nome || 'Setor Desconhecido'}
                                                        </Text>
                                                        <Text fontSize="xs" color="indigo.500" mt={0.5}>
                                                            Leito {transf.leito_destino?.numero || '-'}
                                                        </Text>
                                                    </Box>
                                                </Flex>
                                            </Box>
                                        </Box>
                                    ))}

                                    {/* Registro Inicial (Admissão) no final da timeline */}
                                    <Box position="relative" pl={6}>
                                        <Box
                                            position="absolute"
                                            left="-9px"
                                            top={1}
                                            w={4}
                                            h={4}
                                            rounded="full"
                                            bg="bg.muted"
                                            borderWidth="2px"
                                            borderColor="border.strong"
                                        />
                                        <HStack fontSize="sm" fontWeight="medium" color="fg.muted" gap={1.5}>
                                            <Icon icon="lucide:clock" width={14} height={14} />
                                            <Text as="span">{formatarDataHora(internacao.data_internacao)} - Admissão Inicial</Text>
                                        </HStack>
                                    </Box>
                                </Stack>
                            )}
                        </Box>
                    </Stack>
                </Box>

                {/* Rodapé */}
                <Flex
                    px={6}
                    py={4}
                    borderTopWidth="1px"
                    borderColor="border.subtle"
                    bg="bg.subtle"
                    justify="flex-end"
                    align="center"
                    flexShrink={0}
                >
                    <Button
                        type="button"
                        onClick={onClose}
                        variant="outline"
                        bg="bg.surface"
                        borderColor="border.strong"
                        color="fg.secondary"
                        px={6}
                        py={2.5}
                        h="auto"
                        fontWeight="bold"
                        rounded="lg"
                        fontSize="sm"
                        shadow="sm"
                        _hover={{ bg: 'bg.subtle' }}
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
